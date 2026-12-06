import { createHmac, timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { serverLogger } from "@/lib/serverLogger";
import {
  acquirePaymentConfirmationLock,
  isPaymentEmailLogOnly,
  releasePaymentConfirmationLock,
  sendPaymentConfirmationEmailCore,
} from "@/lib/paymentConfirmationEmail";

type PlanType = "pro" | "business" | "enterprise";
type BillingType = "monthly" | "yearly";

const ZERO_DECIMAL_CURRENCIES = new Set([
  "BIF",
  "CLP",
  "DJF",
  "GNF",
  "JPY",
  "KMF",
  "KRW",
  "MGA",
  "PYG",
  "RWF",
  "UGX",
  "VND",
  "VUV",
  "XAF",
  "XOF",
  "XPF",
]);

interface PaddleWebhookEvent {
  event_id?: string;
  notification_id?: string;
  id?: string;
  event_type?: string;
  data?: Record<string, any>;
}

const MAX_SIGNATURE_AGE_SECONDS = 300;

function parsePaddleSignature(header: string): { ts: number; signatures: string[] } | null {
  const pieces = header.split(";").map((part) => part.trim());
  let ts: number | null = null;
  const signatures: string[] = [];

  for (const piece of pieces) {
    const [key, value] = piece.split("=");
    if (!key || !value) continue;
    if (key === "ts") {
      const num = Number(value);
      if (!Number.isFinite(num)) return null;
      ts = num;
      continue;
    }
    if (key === "h1") {
      signatures.push(value);
    }
  }

  if (!ts || signatures.length === 0) return null;
  return { ts, signatures };
}

function verifyPaddleSignature(rawBody: string, header: string, secret: string): boolean {
  const parsed = parsePaddleSignature(header);
  if (!parsed) return false;

  const now = Math.floor(Date.now() / 1000);
  if (Math.abs(now - parsed.ts) > MAX_SIGNATURE_AGE_SECONDS) {
    return false;
  }

  const signedPayload = `${parsed.ts}:${rawBody}`;
  const expected = createHmac("sha256", secret).update(signedPayload).digest("hex");
  const expectedBuffer = Buffer.from(expected, "utf8");

  return parsed.signatures.some((signature) => {
    const givenBuffer = Buffer.from(signature, "utf8");
    if (givenBuffer.length !== expectedBuffer.length) return false;
    return timingSafeEqual(expectedBuffer, givenBuffer);
  });
}

function normalizePlan(raw: unknown): PlanType {
  const plan = String(raw ?? "").toLowerCase();
  if (plan === "enterprise") return "enterprise";
  if (plan === "business") return "business";
  return "pro";
}

function normalizeBilling(raw: unknown): BillingType {
  return String(raw ?? "").toLowerCase() === "yearly" ? "yearly" : "monthly";
}

function normalizePaddleAmount(rawAmount: unknown, currencyCode: string): number | null {
  if (rawAmount === null || rawAmount === undefined) return null;
  const parsed = Number(rawAmount);
  if (!Number.isFinite(parsed) || parsed < 0) return null;

  const raw = String(rawAmount).trim();
  const hasMajorUnitPrecision = raw.includes(".");
  if (hasMajorUnitPrecision) {
    return parsed;
  }

  const isZeroDecimalCurrency = ZERO_DECIMAL_CURRENCIES.has(currencyCode.toUpperCase());
  if (isZeroDecimalCurrency) {
    return parsed;
  }

  return Number((parsed / 100).toFixed(2));
}

function parsePaidAmount(transaction: Record<string, any>, currencyCode: string): number {
  const candidates = [
    transaction?.details?.totals?.grand_total,
    transaction?.details?.totals?.total,
    transaction?.totals?.grand_total,
    transaction?.totals?.total,
  ];

  for (const value of candidates) {
    const num = normalizePaddleAmount(value, currencyCode);
    if (num !== null) {
      return num;
    }
  }
  return 0;
}

function extractEmail(transaction: Record<string, any>): string {
  const emailCandidates = [
    transaction?.custom_data?.email,
    transaction?.customer?.email,
    transaction?.customer_email,
  ];

  for (const value of emailCandidates) {
    const email = String(value ?? "").trim().toLowerCase();
    if (email.includes("@")) {
      return email;
    }
  }
  return "";
}

function buildNextBillDate(now: Date, billing: BillingType): string {
  const next = new Date(now);
  if (billing === "yearly") {
    next.setFullYear(next.getFullYear() + 1);
  } else {
    next.setMonth(next.getMonth() + 1);
  }
  return next.toISOString();
}

function extractSubscriptionPeriodEnd(transaction: Record<string, any>): string | null {
  const candidates = [
    transaction?.billing_period?.ends_at,
    transaction?.subscription?.next_billed_at,
    transaction?.next_billed_at,
  ];
  for (const value of candidates) {
    const parsed = new Date(String(value ?? ""));
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
  }
  return null;
}

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get("paddle-signature");
  const webhookSecret = process.env.PADDLE_WEBHOOK_SECRET;

  if (!webhookSecret) {
    await serverLogger.error(
      "Paddle webhook secret is missing",
      new Error("PADDLE_WEBHOOK_SECRET is not configured"),
      {},
      request
    );
    return NextResponse.json({ error: "Webhook secret not configured" }, { status: 500 });
  }

  if (!signature || !verifyPaddleSignature(rawBody, signature, webhookSecret)) {
    return NextResponse.json({ error: "Invalid Paddle signature" }, { status: 401 });
  }

  let payload: PaddleWebhookEvent;
  try {
    payload = JSON.parse(rawBody) as PaddleWebhookEvent;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const eventType = String(payload.event_type ?? "").toLowerCase();
  if (eventType !== "transaction.completed") {
    return NextResponse.json({ received: true, ignored: true });
  }

  const transaction = (payload.data ?? {}) as Record<string, any>;
  const transactionStatus = String(transaction?.status ?? "").toLowerCase();
  if (transactionStatus && transactionStatus !== "completed") {
    return NextResponse.json({ received: true, ignored: true, reason: "not_completed" });
  }

  const eventId = String(
    payload.event_id ?? payload.notification_id ?? payload.id ?? transaction?.id ?? ""
  ).trim();
  if (!eventId) {
    return NextResponse.json({ error: "Missing event identifier" }, { status: 400 });
  }

  const email = extractEmail(transaction);
  if (!email) {
    await serverLogger.error(
      "Paddle webhook missing email in transaction payload",
      new Error("Unable to resolve email for Paddle transaction"),
      { eventId, transactionId: transaction?.id },
      request
    );
    return NextResponse.json({ received: true, ignored: true, reason: "missing_email" });
  }

  const plan = normalizePlan(transaction?.custom_data?.planType);
  const billing = normalizeBilling(transaction?.custom_data?.billingType);
  const currency = String(transaction?.currency_code ?? "USD").toUpperCase();
  const amount = parsePaidAmount(transaction, currency);
  const paddleTransactionId = String(transaction?.id ?? "");
  const paddleCustomerId = String(transaction?.customer_id ?? "");
  const paddleSubscriptionId = String(
    transaction?.subscription_id ?? transaction?.subscription?.id ?? ""
  ).trim();

  const now = new Date();
  const nowIso = now.toISOString();
  const explicitPeriodEnd = extractSubscriptionPeriodEnd(transaction);
  const nextBillDate = explicitPeriodEnd ?? buildNextBillDate(now, billing);

  try {
    const { db } = await connectToDatabase();

    const existingEvent = await db.collection("paddleWebhookEvents").findOne({ eventId });
    if (existingEvent) {
      return NextResponse.json({ received: true, duplicate: true });
    }

    await db.collection("paddleWebhookEvents").insertOne({
      eventId,
      eventType,
      transactionId: paddleTransactionId || null,
      email,
      processedAt: nowIso,
    });

    await db.collection("customers").updateOne(
      { email },
      {
        $set: {
          email,
          package: plan,
          billingType: billing,
          isPaid: true,
          paymentStatus: "paid",
          amount,
          currency,
          paidAt: nowIso,
          activatedDate: nowIso,
          packageStartDate: nowIso,
          packageEndDate: nextBillDate,
          updatedAt: nowIso,
          subscriptionStatus: "active",
          cancelAtPeriodEnd: false,
          paymentProvider: "paddle",
          ...(paddleCustomerId ? { paddleCustomerId } : {}),
          ...(paddleTransactionId ? { paddleTransactionId } : {}),
          ...(paddleSubscriptionId ? { paddleSubscriptionId } : {}),
        },
        $setOnInsert: {
          createdAt: nowIso,
          status: "Deactive",
          hasSetPassword: false,
          isVerified: false,
        },
      },
      { upsert: true }
    );

    await db.collection("userPackages").updateOne(
      { email },
      {
        $set: {
          package: plan,
          billingType: billing,
          activatedDate: nowIso,
          lastQuotaResetDate: nowIso,
          nextBillDate,
          lastUpdated: nowIso,
          subscriptionCanceled: false,
          cancelAtPeriodEnd: false,
          ...(paddleSubscriptionId ? { paddleSubscriptionId } : {}),
          showQuotaResetNotification: true,
        },
        $setOnInsert: {
          numberOfClicks: 0,
          numberOfThreads: 0,
          numberOfLogins: 0,
          numberOfAICodeGenerations: 0,
          promptInputs: [],
          lastPromptAt: null,
          extraAICodeGenerations: 0,
        },
      },
      { upsert: true }
    );

    let paymentRecordForEmail: {
      package?: string;
      billingType?: string;
      amount?: number;
      paidAt: string | Date;
    } | null = null;

    if (paddleTransactionId) {
      const existingPayment = await db
        .collection("payments")
        .findOne({ paddleTransactionId });

      if (!existingPayment) {
        const paymentRecord = {
          email,
          amount,
          currency,
          paymentStatus: "paid",
          package: plan,
          billingType: billing,
          paidAt: nowIso,
          isAutoRenewal: true,
          paddleTransactionId,
          paddleCustomerId: paddleCustomerId || null,
          paddleSubscriptionId: paddleSubscriptionId || null,
          nextBillingDate: nextBillDate,
          provider: "paddle",
        };
        await db.collection("payments").insertOne(paymentRecord);
        paymentRecordForEmail = paymentRecord;
      } else {
        paymentRecordForEmail = existingPayment;
      }
    }

    if (paymentRecordForEmail && (process.env.RESEND_API_KEY || isPaymentEmailLogOnly())) {
      const lockId = `paddle_tx_${paddleTransactionId || eventId}`;
      let lockAcquired = false;

      try {
        lockAcquired = await acquirePaymentConfirmationLock(lockId);
        if (lockAcquired) {
          const sendResult = await sendPaymentConfirmationEmailCore({
            db,
            stripeCustomerId: null,
            fallbackEmail: email,
            paymentRecord: {
              package: paymentRecordForEmail.package || plan,
              billingType: paymentRecordForEmail.billingType || billing,
              amount:
                typeof paymentRecordForEmail.amount === "number"
                  ? paymentRecordForEmail.amount
                  : amount,
              paidAt: paymentRecordForEmail.paidAt || nowIso,
            },
          });

          if (!sendResult.success) {
            await releasePaymentConfirmationLock(lockId);
            await serverLogger.error(
              "Failed to send Paddle payment confirmation email",
              new Error(sendResult.error || "Send failed"),
              { eventId, email, paddleTransactionId },
              request
            );
          }
        }
      } catch (emailError) {
        if (lockAcquired) {
          try {
            await releasePaymentConfirmationLock(lockId);
          } catch {
            // ignore unlock errors
          }
        }
        await serverLogger.error(
          "Unexpected error while sending Paddle payment confirmation email",
          emailError instanceof Error ? emailError : new Error(String(emailError)),
          { eventId, email, paddleTransactionId },
          request
        );
      }
    }

    return NextResponse.json({ received: true, processed: true });
  } catch (error) {
    await serverLogger.error(
      "Failed processing Paddle webhook",
      error instanceof Error ? error : new Error(String(error)),
      { eventId, email, transactionId: paddleTransactionId },
      request
    );
    return NextResponse.json({ error: "Failed processing webhook" }, { status: 500 });
  }
}
