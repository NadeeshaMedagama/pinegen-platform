import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { randomHex } from "@/lib/cryptoUtils";
import { parse } from "cookie";
import { serverLogger } from "@/lib/serverLogger";
import { getStripe } from "@/lib/stripe";
import { appendAuthCookie } from "@/lib/authSession";
import {
  acquirePaymentConfirmationLock,
  isPaymentEmailLogOnly,
  normalizeStripeCustomerId,
  releasePaymentConfirmationLock,
  sendPaymentConfirmationEmailCore,
} from "@/lib/paymentConfirmationEmail";
import { resolvePaymentSuccessRedirect } from "@/lib/postLoginReturnUrl";
import {
  buildActivationFailedUrlFromStripeSession,
  buildCheckoutFailedUrlFromStripeSession,
} from "@/lib/paymentRecoveryUrl";


async function runReferralUpgradeAfterPayment(
  email: string,
  packageName: string,
  request: NextRequest,
  amountUsd?: number,
  billingCycle?: "monthly" | "annual",
  eventId?: string,
): Promise<void> {
  try {
    const { maybeAwardReferralUpgrade } = await import(
      "@/lib/referral/stripeReferralHook"
    );
    await maybeAwardReferralUpgrade(
      email,
      packageName,
      amountUsd,
      billingCycle,
      eventId,
    );
  } catch (referralErr) {
    await serverLogger.error(
      "Referral upgrade reward failed (non-fatal)",
      referralErr instanceof Error ? referralErr : new Error(String(referralErr)),
      { email, package: packageName },
      request,
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { sessionId } = await request.json();

    if (!sessionId) {
      return NextResponse.json(
        { error: "Session ID is required" },
        { status: 400 }
      );
    }


    const stripe = getStripe();


    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ["invoice", "subscription", "customer"],
    });

    if (!session) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    const email = session.metadata?.email || session.customer_details?.email;

    if (!email) {
      return NextResponse.json(
        { error: "Email not found in session" },
        { status: 400 }
      );
    }


    const normalizedEmail = email.toLowerCase().trim();
    const isExtraGenerationsPurchase =
      session.metadata?.type === "extra-generations";
    const generationsPurchased = session.metadata?.generations
      ? Number.parseInt(session.metadata.generations, 10)
      : 0;
    if (String(session.payment_status ?? "").toLowerCase() !== "paid") {
      return NextResponse.json(
        {
          error: "Payment has not been completed.",
          redirect: buildCheckoutFailedUrlFromStripeSession(session, {
            omitPii: true,
          }),
        },
        { status: 409 },
      );
    }


    const { db } = await connectToDatabase();
    const cookieHeader = request.headers.get("cookie") || "";
    const cookies = parse(cookieHeader);
    const authToken = cookies.auth_token;
    if (!authToken) {
      return NextResponse.json(
        {
          error: "Authentication required.",
          redirect: buildActivationFailedUrlFromStripeSession(session, {
            omitPii: true,
          }),
        },
        { status: 401 },
      );
    }
    const authUser = await db
      .collection("customers")
      .findOne({ token: authToken }, { projection: { email: 1, sessionExpiresAt: 1 } });
    if (!authUser?.email) {
      return NextResponse.json(
        {
          error: "Authentication required.",
          redirect: buildActivationFailedUrlFromStripeSession(session, {
            omitPii: true,
          }),
        },
        { status: 401 },
      );
    }
    if (
      authUser.sessionExpiresAt &&
      new Date(authUser.sessionExpiresAt) < new Date()
    ) {
      return NextResponse.json(
        {
          error: "Session expired. Please log in again.",
          redirect: buildActivationFailedUrlFromStripeSession(session, {
            omitPii: true,
          }),
        },
        { status: 401 },
      );
    }
    const authenticatedEmail = String(authUser.email).toLowerCase().trim();
    if (authenticatedEmail !== normalizedEmail) {
      return NextResponse.json(
        {
          error: "Forbidden: session does not belong to authenticated user.",
          redirect: buildActivationFailedUrlFromStripeSession(session, {
            omitPii: true,
          }),
        },
        { status: 403 },
      );
    }

    const paymentRedirect = resolvePaymentSuccessRedirect(
      session.metadata?.returnPath,
    );

    const runBackupPaymentConfirmationEmail = async (isExtra = false, gens = 0) => {
      if (!process.env.RESEND_API_KEY && !isPaymentEmailLogOnly()) {
        return;
      }

      let lockId: string | null = null;
      let invoiceId: string | null = null;
      let lockAcquired = false;

      try {
        const invoiceRef = (session as any).invoice;
        const invoiceIdFromSession =
          typeof invoiceRef === "string"
            ? invoiceRef
            : invoiceRef && typeof invoiceRef === "object" && "id" in invoiceRef
              ? (invoiceRef as { id: string }).id
              : null;

        const subscriptionRef = (session as any).subscription;
        const latestInvoiceRef =
          subscriptionRef &&
            typeof subscriptionRef === "object" &&
            "latest_invoice" in subscriptionRef
            ? (subscriptionRef as any).latest_invoice
            : null;

        const invoiceIdFromSubscription =
          typeof latestInvoiceRef === "string"
            ? latestInvoiceRef
            : latestInvoiceRef &&
              typeof latestInvoiceRef === "object" &&
              "id" in latestInvoiceRef
              ? (latestInvoiceRef as { id: string }).id
              : null;

        invoiceId = invoiceIdFromSession || invoiceIdFromSubscription;
        lockId = invoiceId ? `inv_${invoiceId}` : `sess_${session.id}`;

        try {
          const acquired = await acquirePaymentConfirmationLock(lockId);
          if (!acquired) {
            return;
          }
          lockAcquired = true;
        } catch (lockErr) {
          await serverLogger.error(
            "Backup payment confirmation lock error (continuing without lock)",
            lockErr instanceof Error ? lockErr : new Error(String(lockErr)),
            { sessionId, invoiceId, lockId },
            request
          );
          lockAcquired = false;
        }

        await serverLogger.info(
          "Backup payment confirmation email attempt",
          {
            sessionId: session.id,
            invoiceId: invoiceId ?? null,
            lockId,
            lockAcquired,
            isExtra,
            gens,
          },
          request
        );

        const stripeCustomerId = normalizeStripeCustomerId(
          (session as any).customer
        );
        const metaPkg = session.metadata?.package || "pro";
        const metaBilling = session.metadata?.billing || "monthly";
        const amount = (session.amount_total || 0) / 100;

        const sendResult = await sendPaymentConfirmationEmailCore({
          db,
          stripeCustomerId,
          fallbackEmail: normalizedEmail,
          paymentRecord: {
            package: metaPkg,
            billingType: metaBilling,
            amount,
            paidAt: new Date().toISOString(),
            isExtraCredits: isExtra,
            generations: gens,
          },
        });

        if (!sendResult.success) {
          if (lockAcquired && lockId) {
            await releasePaymentConfirmationLock(lockId);
          }
          await serverLogger.error(
            "Backup payment confirmation email failed",
            new Error(sendResult.error || "unknown"),
            { sessionId, invoiceId, lockId, lockAcquired },
            request
          );
          return;
        }

        await serverLogger.info(
          "Backup payment confirmation email sent successfully",
          {
            sessionId,
            invoiceId,
            lockId,
            lockAcquired,
            sentTo: sendResult.sentTo,
          },
          request
        );
      } catch (err) {
        if (lockAcquired && lockId) {
          try {
            await releasePaymentConfirmationLock(lockId);
          } catch {
            // ignore
          }
        }
        console.error("ACTUAL EMAIL ERROR FOR DEBUGGING:", err);
        await serverLogger.error(
          "Backup payment confirmation email unexpected error",
          err instanceof Error ? err : new Error(String(err)),
          { 
            sessionId, 
            invoiceId, 
            lockId, 
            lockAcquired, 
            errorMessage: err instanceof Error ? err.message : String(err),
            errorStack: err instanceof Error ? err.stack : undefined 
          },
          request
        );
      }
    };

    if (isExtraGenerationsPurchase && generationsPurchased > 0) {
      const nowIso = new Date().toISOString();
      await db
        .collection("creditPurchaseTransactions")
        .createIndex({ checkoutSessionId: 1 }, { unique: true });
      await db
        .collection("extraGenerationsPurchases")
        .createIndex({ stripeSessionId: 1 }, { unique: true });

      const existingTxn = await db
        .collection("creditPurchaseTransactions")
        .findOne({ checkoutSessionId: session.id });
      if (existingTxn?.creditsApplied !== true) {
        await db.collection("userPackages").updateOne(
          { email: normalizedEmail },
          {
            $inc: {
              extraAICodeGenerations: generationsPurchased,
              totalExtraCreditsPurchased: generationsPurchased,
            },
            $set: {
              lastCreditPurchaseAt: nowIso,
            },
            $setOnInsert: {
              email: normalizedEmail,
              package: session.metadata?.package || "pro",
              numberOfClicks: 0,
              numberOfThreads: 0,
              numberOfLogins: 0,
              numberOfAICodeGenerations: 0,
              extraAICodeGenerationsSpent: 0,
              activatedDate: nowIso,
              lastQuotaResetDate: nowIso,
            },
          },
          { upsert: true }
        );
      }

      await db.collection("creditPurchaseTransactions").updateOne(
        { checkoutSessionId: session.id },
        {
          $setOnInsert: {
            email: normalizedEmail,
            package: session.metadata?.package || null,
            creditsPurchased: generationsPurchased,
            amount: session.amount_total ? session.amount_total / 100 : null,
            currency: session.currency || "usd",
            provider: "stripe",
            transactionRef: session.id,
            checkoutSessionId: session.id,
            createdAt: nowIso,
          },
          $set: {
            status: "completed",
            creditsApplied: true,
            paidAt: nowIso,
            updatedAt: nowIso,
            reconciledVia: "payment-success",
          },
        },
        { upsert: true }
      );

      await db.collection("extraGenerationsPurchases").updateOne(
        { stripeSessionId: session.id },
        {
          $setOnInsert: {
            email: normalizedEmail,
            amount: session.amount_total ? session.amount_total / 100 : null,
            generations: generationsPurchased,
            package: session.metadata?.package || null,
            timestamp: new Date(),
            stripeSessionId: session.id,
            paymentType: "card",
          },
          $set: {
            status: "completed",
            updatedAt: nowIso,
          },
        },
        { upsert: true }
      );

      await runBackupPaymentConfirmationEmail(true, generationsPurchased).catch(async (backupErr) => {
        await serverLogger.error(
          "Backup payment confirmation email error (non-fatal)",
          backupErr instanceof Error ? backupErr : new Error(String(backupErr)),
          { sessionId },
          request
        );
      });

      return NextResponse.json({
        success: true,
        email: normalizedEmail,
        packageType: session.metadata?.package || "unknown",
        billingType: session.metadata?.billing || "unknown",
        redirect: paymentRedirect,
        autoLogin: true,
      });
    }





    let customer = await db
      .collection("customers")
      .findOne({ email: normalizedEmail });


    if (!customer) {
      const emailRegex = new RegExp(
        `^${normalizedEmail.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
        "i"
      );
      customer = await db
        .collection("customers")
        .findOne({ email: emailRegex });
    }


    if (
      customer &&
      customer.email &&
      customer.email.toLowerCase() !== normalizedEmail
    ) {
      await db
        .collection("customers")
        .updateOne({ _id: customer._id }, { $set: { email: normalizedEmail } });
    }


    let redirect;
    if (!customer) {

      const token = randomHex(32);
      const nowISOString = new Date().toISOString();

      await db.collection("customers").insertOne({
        email: normalizedEmail,
        token: token,
        createdAt: nowISOString,
        updatedAt: nowISOString,
        status: "Deactive",
        hasSetPassword: false,
        isVerified: false,
        package: session.metadata?.package || "pro",
        billingType: session.metadata?.billing || "monthly",
        isPaid: true,
        paymentStatus: "paid",
      });

      redirect = paymentRedirect;
      const newCustomerPkg = session.metadata?.package || "pro";

      const sessionAmountUsd = session.amount_total ? session.amount_total / 100 : undefined;
      const sessionBillingCycle = session.metadata?.billing === "yearly" ? "annual" : "monthly";
      const sessionEventId = session.id ? `sess_${session.id}` : undefined;


      runReferralUpgradeAfterPayment(
        normalizedEmail,
        newCustomerPkg,
        request,
        sessionAmountUsd,
        sessionBillingCycle,
        sessionEventId,
      ).catch(() => { });

      await runBackupPaymentConfirmationEmail().catch(async (backupErr) => {
        await serverLogger.error(
          "Backup payment confirmation email error (non-fatal)",
          backupErr instanceof Error ? backupErr : new Error(String(backupErr)),
          { sessionId },
          request
        );
      });
      const response = NextResponse.json({
        success: true,
        email,
        packageType: session.metadata?.package || "unknown",
        billingType: session.metadata?.billing || "unknown",
        redirect,
        autoLogin: true,
      });
      appendAuthCookie(response, request, token);
      return response;
    }

    const pkg = session.metadata?.package || customer.package || "pro";
    const billing = session.metadata?.billing || customer.billingType || "monthly";
    const nowISOString = new Date().toISOString();
    const token = randomHex(32);
    await db.collection("customers").updateOne(
      { _id: customer._id },
      {
        $set: {
          token,
          package: pkg,
          billingType: billing,
          isPaid: true,
          paymentStatus: "paid",
          updatedAt: nowISOString,
        },
      }
    );


    await db.collection("userPackages").updateOne(
      { email: normalizedEmail },
      {
        $set: {
          package: pkg,
          billingType: billing,
          activatedDate: nowISOString,
        },
      },
      { upsert: true }
    );

    redirect = paymentRedirect;


    runReferralUpgradeAfterPayment(
      normalizedEmail,
      pkg,
      request,
      session.amount_total ? session.amount_total / 100 : undefined,
      billing === "yearly" ? "annual" : "monthly",
      session.id ? `sess_${session.id}` : undefined,
    ).catch(() => { });

    await runBackupPaymentConfirmationEmail().catch(async (backupErr) => {
      await serverLogger.error(
        "Backup payment confirmation email error (non-fatal)",
        backupErr instanceof Error ? backupErr : new Error(String(backupErr)),
        { sessionId },
        request
      );
    });
    const response = NextResponse.json({
      success: true,
      email,
      packageType: session.metadata?.package || "unknown",
      billingType: session.metadata?.billing || "unknown",
      redirect,
      autoLogin: true,
    });
    appendAuthCookie(response, request, token);
    return response;
  } catch (error: any) {

    await serverLogger.error(
      "Payment success route error",
      error,
      {
        errorMessage: error?.message,
        errorStack: error?.stack,
        errorName: error?.name,
        requestUrl: request.url,
        requestMethod: request.method,
      },
      request
    );


    let email = "";
    try {
      const body = await request.json();
      email = body?.email || "";
    } catch (bodyParseError: any) {

      await serverLogger.error(
        "Failed to parse request body in payment success error handler",
        bodyParseError,
        {
          originalError: error?.message,
          requestUrl: request.url,
        },
        request
      );
    }


    let userExists = false;
    if (email) {
      try {
        const normalizedEmail = email.toLowerCase().trim();
        const { db } = await connectToDatabase();
        const customer = await db
          .collection("customers")
          .findOne({ email: normalizedEmail });
        userExists = !!customer;
      } catch (dbError: any) {

        await serverLogger.error(
          "Failed to check user existence in payment success error handler",
          dbError,
          {
            email,
            originalError: error?.message,
            requestUrl: request.url,
          },
          request
        );
      }
    }


    let redirect = "/login?payment=failed";
    if (!userExists && email) {
      redirect = `/activate?email=${encodeURIComponent(email)}&payment=failed`;
    }

    return NextResponse.json(
      { error: error.message || "Internal server error", redirect },
      { status: 500 }
    );
  }
}
