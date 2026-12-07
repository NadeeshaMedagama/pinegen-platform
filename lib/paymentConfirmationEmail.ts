import Stripe from "stripe";
import { EmailService } from "@/lib/emailService";
import { paymentConfirmationEmailTemplate } from "@/backend/templates/PaymentConfirmationEmail";
import { extraCreditPurchaseEmailTemplate } from "@/backend/templates/ExtraCreditPurchaseEmail";
import { connectToDatabase } from "@/lib/mongodb";
import { serverLogger } from "@/lib/serverLogger";

/** Verified sender in Resend (domain must be verified in Resend dashboard). */
export const RESEND_FROM_EMAIL =
  process.env.RESEND_FROM_EMAIL || "PineGen AI <no-reply@pinegen.ai>";

/**
 * Local / sandbox testing: set PAYMENT_EMAIL_LOG_ONLY=true with NODE_ENV=development
 * to run checkout + webhooks without calling Resend (emails are logged server-side).
 */
export function isPaymentEmailLogOnly(): boolean {
  return (
    process.env.NODE_ENV === "development" &&
    process.env.PAYMENT_EMAIL_LOG_ONLY === "true"
  );
}

export function normalizeStripeCustomerId(
  customer:
    | string
    | Stripe.Customer
    | Stripe.DeletedCustomer
    | null
    | undefined,
): string | null {
  if (customer == null) return null;
  if (typeof customer === "string") return customer;
  if (
    typeof customer === "object" &&
    "id" in customer &&
    !("deleted" in customer && (customer as Stripe.DeletedCustomer).deleted)
  ) {
    return customer.id;
  }
  return null;
}

/**
 * Idempotent send: first writer wins per Stripe invoice (or fallback key).
 * Prevents duplicate emails when webhook and /api/payment/success both run.
 */
export async function acquirePaymentConfirmationLock(
  lockId: string,
): Promise<boolean> {
  try {
    const { db } = await connectToDatabase();
    await db.collection("paymentConfirmationLocks").insertOne({
      _id: lockId,
      createdAt: new Date(),
    });
    return true;
  } catch (e: unknown) {
    const code = (e as { code?: number })?.code;
    if (code === 11000) return false;
    throw e;
  }
}

export async function releasePaymentConfirmationLock(
  lockId: string,
): Promise<void> {
  const { db } = await connectToDatabase();
  await db.collection("paymentConfirmationLocks").deleteOne({ _id: lockId });
}

export async function sendPaymentConfirmationEmailCore(options: {
  db: any;
  stripeCustomerId: string | null;
  fallbackEmail?: string | null;
  paymentRecord: {
    package?: string;
    billingType?: string;
    amount?: number;
    paidAt: string | Date;
    isExtraCredits?: boolean;
    generations?: number;
  };
}) {
  try {
    if (!process.env.RESEND_API_KEY && !isPaymentEmailLogOnly()) {
      return { success: false, error: "RESEND_API_KEY not configured" };
    }

    const { db, stripeCustomerId, fallbackEmail, paymentRecord } = options;

    let customer = stripeCustomerId
      ? await db.collection("customers").findOne({ stripeCustomerId })
      : null;

    if (!customer && fallbackEmail) {
      const normalized = fallbackEmail.toLowerCase().trim();
      const escaped = normalized.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      customer = await db.collection("customers").findOne({
        email: new RegExp(`^${escaped}$`, "i"),
      });
    }

    const recipientEmail =
      customer?.email ??
      (fallbackEmail ? fallbackEmail.toLowerCase().trim() : null);

    if (!recipientEmail) {
      return { success: false, error: "Recipient email not found" };
    }

    const firstName =
      customer?.firstName ||
      customer?.name?.split(" ")[0] ||
      recipientEmail.split("@")[0];

    const paidDate = new Date(paymentRecord.paidAt);
    const issueDate = paidDate.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    const pkg = paymentRecord.package || "pro";
    const normalizedPlanName = `${pkg.charAt(0).toUpperCase()}${pkg.slice(1)}`;
    const formattedAmount = `$${Number(paymentRecord.amount || 0).toFixed(2)}`;
    const billingDisplay =
      paymentRecord.billingType === "yearly" ? "Yearly" : "Monthly";

    const unsubscribeUrl = `https://pinegen.ai/email-unsubscribe?email=${encodeURIComponent(
      recipientEmail,
    )}&auto=1`;

    const isExtra = paymentRecord.isExtraCredits === true;

    const emailProps = {
      firstName,
      planName: normalizedPlanName,
      amount: formattedAmount,
      billingCycle: billingDisplay,
      paymentDate: issueDate,
      manageSubscriptionUrl: "https://pinegen.ai/app",
      unsubscribeUrl,
    };

    const subject = isExtra 
      ? `Payment Confirmed - ${paymentRecord.generations || 0} Extra AI Code Generations`
      : `Payment Confirmed - Welcome to PineGen AI ${normalizedPlanName}!`;

    if (isPaymentEmailLogOnly()) {
      await serverLogger.info(
        `[PaymentConfirmation] [LOG ONLY] Would send email to ${recipientEmail}`,
        { subject, recipientEmail }
      );
      return { success: true, sentTo: recipientEmail };
    }

    const emailHtml = isExtra 
      ? extraCreditPurchaseEmailTemplate({
          firstName,
          generations: paymentRecord.generations || 0,
          amount: formattedAmount,
          paymentDate: issueDate,
          manageUrl: "https://pinegen.ai/app",
          unsubscribeUrl,
        })
      : paymentConfirmationEmailTemplate(emailProps);

    const result = await EmailService.sendEmail({
      from: RESEND_FROM_EMAIL,
      to: recipientEmail,
      subject,
      html: emailHtml,
    });

    if (!result.success) {
      await serverLogger.error(
        `[PaymentConfirmation] Failed to send email to ${recipientEmail}`,
        new Error(String(result.error)),
        { recipientEmail, isExtra }
      );
      return { success: false, error: String(result.error) };
    }
    
    await serverLogger.info(
      `[PaymentConfirmation] Confirmation email sent successfully`,
      { recipientEmail, paymentType: isExtra ? 'extra credits' : 'plan ' + normalizedPlanName }
    );

    return { success: true, sentTo: recipientEmail };
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    await serverLogger.error(
      `[PaymentConfirmation] Exception in sendPaymentConfirmationEmailCore: ${errorMsg}`,
      err instanceof Error ? err : new Error(String(err))
    );
    return { success: false, error: errorMsg };
  }
}
