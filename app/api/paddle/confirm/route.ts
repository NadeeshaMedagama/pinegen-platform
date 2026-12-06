import { NextRequest, NextResponse } from "next/server";
import { serialize } from "cookie";
import { connectToDatabase } from "@/lib/mongodb";
import { randomHex } from "@/lib/cryptoUtils";
import {
  acquirePaymentConfirmationLock,
  isPaymentEmailLogOnly,
  releasePaymentConfirmationLock,
  sendPaymentConfirmationEmailCore,
} from "@/lib/paymentConfirmationEmail";
import {
  resolvePaymentSuccessRedirect,
  sanitizeAllowedReturnPath,
} from "@/lib/postLoginReturnUrl";

function buildAuthTokenCookieOptions(request: NextRequest) {
  const host = request.headers.get("host") || "";
  const protocol = request.headers.get("x-forwarded-proto") || "http";
  const isLocalhost =
    host.includes("localhost") || host.includes("127.0.0.1");

  const cookieOptions: {
    httpOnly: boolean;
    secure: boolean;
    sameSite: "lax";
    path: string;
    maxAge: number;
    domain?: string;
  } = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production" && protocol === "https",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  };

  if (process.env.NODE_ENV === "production" && !isLocalhost) {
    const hostname = host.split(":")[0];
    const parts = hostname.split(".");
    const rootDomain =
      parts.length >= 2
        ? `${parts[parts.length - 2]}.${parts[parts.length - 1]}`
        : hostname;
    cookieOptions.domain = `.${rootDomain}`;
  }

  return cookieOptions;
}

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

function normalizePlan(raw: unknown): PlanType {
  const plan = String(raw ?? "").toLowerCase();
  if (plan === "enterprise") return "enterprise";
  if (plan === "business") return "business";
  return "pro";
}

function normalizeBilling(raw: unknown): BillingType {
  return String(raw ?? "").toLowerCase() === "monthly" ? "monthly" : "yearly";
}

function extractEmail(transaction: Record<string, any>): string {
  const emailCandidates = [
    transaction?.custom_data?.email,
    transaction?.customer?.email,
    transaction?.customer_email,
  ];
  for (const value of emailCandidates) {
    const email = String(value ?? "").trim().toLowerCase();
    if (email.includes("@")) return email;
  }
  return "";
}

function normalizePaddleAmount(rawAmount: unknown, currencyCode: string): number | null {
  if (rawAmount === null || rawAmount === undefined) return null;
  const parsed = Number(rawAmount);
  if (!Number.isFinite(parsed) || parsed < 0) return null;

  const raw = String(rawAmount).trim();
  const hasMajorUnitPrecision = raw.includes(".");
  if (hasMajorUnitPrecision) return parsed;

  const isZeroDecimalCurrency = ZERO_DECIMAL_CURRENCIES.has(currencyCode.toUpperCase());
  if (isZeroDecimalCurrency) return parsed;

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
    const n = normalizePaddleAmount(value, currencyCode);
    if (n !== null) return n;
  }
  return 0;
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
  try {
    const { transactionId, returnPath: returnPathFromBody } =
      (await request.json()) as {
        transactionId?: string;
        returnPath?: string;
      };
    const txId = String(transactionId ?? "").trim();
    if (!txId) {
      return NextResponse.json({ error: "Missing transactionId." }, { status: 400 });
    }

    const apiKey = process.env.PADDLE_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Paddle API key is not configured on the server." },
        { status: 500 },
      );
    }

    const response = await fetch(`https://api.paddle.com/transactions/${txId}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
    });

    const paddleData = await response.json();
    if (!response.ok) {
      return NextResponse.json(
        {
          error:
            paddleData?.error?.detail ||
            paddleData?.message ||
            "Failed to fetch Paddle transaction.",
        },
        { status: response.status || 500 },
      );
    }

    const transaction = (paddleData?.data ?? paddleData ?? {}) as Record<string, any>;
    const status = String(transaction?.status ?? "").toLowerCase();
    if (status !== "completed") {
      return NextResponse.json(
        { error: "Payment is not completed yet. Please wait a moment and refresh." },
        { status: 409 },
      );
    }

    const email = extractEmail(transaction);
    if (!email) {
      return NextResponse.json(
        { error: "Could not determine customer email from Paddle transaction." },
        { status: 400 },
      );
    }

    const plan = normalizePlan(transaction?.custom_data?.planType);
    const billing = normalizeBilling(transaction?.custom_data?.billingType);
    const currency = String(transaction?.currency_code ?? "USD").toUpperCase();
    const amount = parsePaidAmount(transaction, currency);
    const paddleCustomerId = String(transaction?.customer_id ?? "");
    const paddleSubscriptionId = String(
      transaction?.subscription_id ?? transaction?.subscription?.id ?? ""
    ).trim();

    const now = new Date();
    const nowIso = now.toISOString();
    const explicitPeriodEnd = extractSubscriptionPeriodEnd(transaction);
    const nextBillDate = explicitPeriodEnd ?? buildNextBillDate(now, billing);

    const { db } = await connectToDatabase();
    const authToken = randomHex(32);

    await db.collection("customers").updateOne(
      { email },
      {
        $set: {
          email,
          token: authToken,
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
          ...(paddleSubscriptionId ? { paddleSubscriptionId } : {}),
          paddleTransactionId: txId,
        },
        $setOnInsert: {
          createdAt: nowIso,
          status: "Deactive",
          hasSetPassword: false,
          isVerified: false,
        },
      },
      { upsert: true },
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
      { upsert: true },
    );

    try {
      const { maybeAwardReferralUpgrade } = await import(
        "@/lib/referral/stripeReferralHook"
      );
      await maybeAwardReferralUpgrade(
        email,
        plan,
        amount,
        billing === "yearly" ? "annual" : "monthly",
        txId ? `paddle_tx_${txId}` : undefined,
      );
    } catch (referralErr) {
      console.error("[paddle/confirm] referral upgrade failed:", referralErr);
    }

    const existingPayment = await db.collection("payments").findOne({ paddleTransactionId: txId });
    let paymentRecordForEmail: {
      package?: string;
      billingType?: string;
      amount?: number;
      paidAt: string | Date;
    } | null = null;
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
        paddleTransactionId: txId,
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

    if (paymentRecordForEmail && (process.env.RESEND_API_KEY || isPaymentEmailLogOnly())) {
      const lockId = `paddle_tx_${txId}`;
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
          }
        }
      } catch {
        if (lockAcquired) {
          try {
            await releasePaymentConfirmationLock(lockId);
          } catch {
            // ignore unlock errors
          }
        }
      }
    }

    const redirect = `/payment/success?subscription=created&email=${encodeURIComponent(email)}&plan=${encodeURIComponent(plan)}&billing=${encodeURIComponent(billing)}&from=${encodeURIComponent("/pricing")}`;
    const jsonResponse = NextResponse.json({
      success: true,
      redirect: resolvePaymentSuccessRedirect(
        sanitizeAllowedReturnPath(returnPathFromBody) ??
          transaction?.custom_data?.returnPath,
      ),
      email,
      packageType: plan,
      billingType: billing,
      autoLogin: true,
    });
    jsonResponse.headers.set(
      "Set-Cookie",
      serialize("auth_token", authToken, buildAuthTokenCookieOptions(request)),
    );
    return jsonResponse;
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Unexpected error confirming Paddle transaction." },
      { status: 500 },
    );
  }
}
