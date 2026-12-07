import { paymentFailedEmailTemplate } from "@/backend/templates/PaymentFailedEmail";
import { EmailService } from "@/lib/emailService";
import { connectToDatabase } from "@/lib/mongodb";
import { getStripe } from "@/lib/stripe";
import type { Db } from "mongodb";
import {
  isPaymentEmailLogOnly,
  RESEND_FROM_EMAIL,
} from "@/lib/paymentConfirmationEmail";
import {
  buildCheckoutFailedRetryPathFromStripeSession,
  buildPaymentFailedEmailLockId,
  type CheckoutFailureSource,
  isStripeCheckoutSessionEligibleForFailedEmail,
  resolveStripeCheckoutSessionEmail,
  toAbsolutePaymentUrl,
} from "@/lib/paymentRecoveryUrl";
import { isAuthorizedFailedEmailRequest } from "@/lib/paymentRecoveryToken";
import {
  getPaymentFailedEmailLockTtlMs,
  PAYMENT_FAILED_EMAIL_LOCKS_COLLECTION,
} from "@/lib/paymentFailedEmailLocks/constants";
import { ensurePaymentFailedEmailLockIndexes } from "@/lib/paymentFailedEmailLocks/indexes";
import { serverLogger } from "@/lib/serverLogger";

export const PAYMENT_FAILED_EMAIL_SUBJECT =
  "Your payment didn't go through. Try again.";

type StripeCheckoutSessionLike = {
  id: string;
  metadata?: Record<string, string | null | undefined> | null;
  customer_details?: { email?: string | null } | null;
  payment_status?: string | null;
  status?: string | null;
};

async function acquirePaymentFailedEmailLock(
  lockId: string,
): Promise<boolean> {
  try {
    const { db } = await connectToDatabase();
    await ensurePaymentFailedEmailLockIndexes(db);

    const now = new Date();
    await db.collection(PAYMENT_FAILED_EMAIL_LOCKS_COLLECTION).insertOne({
      _id: lockId,
      createdAt: now,
      // TTL index removes this doc after the window so recovery emails can send again later.
      expiresAt: new Date(now.getTime() + getPaymentFailedEmailLockTtlMs()),
    });
    return true;
  } catch (e: unknown) {
    const code = (e as { code?: number })?.code;
    if (code === 11000) return false;
    throw e;
  }
}

async function releasePaymentFailedEmailLock(lockId: string): Promise<void> {
  const { db } = await connectToDatabase();
  await db
    .collection(PAYMENT_FAILED_EMAIL_LOCKS_COLLECTION)
    .deleteOne({ _id: lockId });
}

type CustomerNameFields = {
  firstName?: string | null;
  name?: string | null;
};

async function resolveFirstName(db: Db, email: string): Promise<string> {
  const normalized = email.toLowerCase().trim();
  const escaped = normalized.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const customer = await db
    .collection<CustomerNameFields>("customers")
    .findOne({
      email: new RegExp(`^${escaped}$`, "i"),
    });
  return (
    customer?.firstName ||
    customer?.name?.split(" ")[0] ||
    normalized.split("@")[0]
  );
}

export async function sendPaymentFailedEmailCore(options: {
  email: string;
  lockId: string;
  retryPath: string;
}): Promise<{ success: boolean; error?: string; sentTo?: string; skipped?: boolean }> {
  if (!process.env.RESEND_API_KEY && !isPaymentEmailLogOnly()) {
    return { success: false, error: "RESEND_API_KEY not configured" };
  }

  const recipientEmail = options.email.toLowerCase().trim();
  if (!recipientEmail.includes("@")) {
    return { success: false, error: "Invalid recipient email" };
  }

  const acquired = await acquirePaymentFailedEmailLock(options.lockId);
  if (!acquired) {
    return { success: true, skipped: true, sentTo: recipientEmail };
  }

  let sent = false;
  try {
    const { db } = await connectToDatabase();
    const firstName = await resolveFirstName(db, recipientEmail);
    const retryUrl = toAbsolutePaymentUrl(options.retryPath);
    const unsubscribeUrl = toAbsolutePaymentUrl(
      `/email-unsubscribe?email=${encodeURIComponent(recipientEmail)}&auto=1`,
    );

    if (isPaymentEmailLogOnly()) {
      await serverLogger.info(
        "[PAYMENT_EMAIL_LOG_ONLY] Payment failed email (not sent - Resend skipped)",
        {
          to: recipientEmail,
          subject: PAYMENT_FAILED_EMAIL_SUBJECT,
          retryUrl,
          lockId: options.lockId,
        },
        undefined,
      );
      sent = true;
      return { success: true, sentTo: recipientEmail };
    }

    const emailHtml = paymentFailedEmailTemplate({
      firstName,
      retryUrl,
      unsubscribeUrl,
    });

    const result = await EmailService.sendEmail({
      from: RESEND_FROM_EMAIL,
      to: recipientEmail,
      subject: PAYMENT_FAILED_EMAIL_SUBJECT,
      html: emailHtml,
    });

    if (!result.success) {
      return { success: false, error: String(result.error) };
    }

    sent = true;
    return { success: true, sentTo: recipientEmail };
  } catch (error: unknown) {
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  } finally {
    if (!sent) {
      await releasePaymentFailedEmailLock(options.lockId).catch(() => {});
    }
  }
}

export async function sendPaymentFailedEmailFromStripeSession(
  session: StripeCheckoutSessionLike,
  source: CheckoutFailureSource = "user_cancel",
) {
  if (!isStripeCheckoutSessionEligibleForFailedEmail(session, source)) {
    return {
      success: false,
      error: "Checkout session is not eligible for a failure email",
    };
  }

  const { email, retryPath, lockId } =
    buildCheckoutFailedRetryPathFromStripeSession(session);
  if (!email) {
    return { success: false, error: "Recipient email not found" };
  }
  return sendPaymentFailedEmailCore({ email, lockId, retryPath });
}

export async function sendPaymentFailedEmailFromVerifiedSessionId(
  sessionId: string,
  recovery: string,
): Promise<{
  success: boolean;
  error?: string;
  sentTo?: string;
  skipped?: boolean;
}> {
  const STRIPE_CHECKOUT_SESSION_ID_REGEX = /^cs_(?:test|live)_[A-Za-z0-9]+$/;

  const normalizedSessionId = sessionId.trim();
  if (!STRIPE_CHECKOUT_SESSION_ID_REGEX.test(normalizedSessionId)) {
    return { success: false, error: "Invalid checkout session ID" };
  }

  if (!isAuthorizedFailedEmailRequest(normalizedSessionId, recovery)) {
    return { success: false, error: "Invalid payment recovery authorization" };
  }

  const stripe = getStripe();
  let session: StripeCheckoutSessionLike;
  try {
    session = await stripe.checkout.sessions.retrieve(normalizedSessionId);
  } catch {
    return { success: false, error: "Checkout session not found" };
  }

  const paymentStatus = String(session.payment_status ?? "").toLowerCase().trim();
  if (paymentStatus === "paid" || paymentStatus === "no_payment_required") {
    return { success: true, skipped: true };
  }

  if (!isStripeCheckoutSessionEligibleForFailedEmail(session)) {
    return {
      success: false,
      error: "Checkout session is not eligible for a failure email",
    };
  }

  if (!resolveStripeCheckoutSessionEmail(session)) {
    return {
      success: false,
      error: "Recipient email not found on checkout session",
    };
  }

  return sendPaymentFailedEmailFromStripeSession(session);
}

export async function sendPaymentFailedEmailForInvoice(options: {
  email: string;
  invoiceId: string;
}) {
  const email = options.email.toLowerCase().trim();
  return sendPaymentFailedEmailCore({
    email,
    lockId: buildPaymentFailedEmailLockId("invoice", options.invoiceId),
    retryPath: "/pricing",
  });
}
