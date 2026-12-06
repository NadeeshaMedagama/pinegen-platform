import { NextResponse } from "next/server";
import Stripe from "stripe";
import { headers } from "next/headers";
import { connectToDatabase } from "@/lib/mongodb";
import { UpdateResult, Document, DeleteResult } from "mongodb";
import { serverLogger } from "@/lib/serverLogger";
import {
  startFlow,
  endFlow,
  logStep,
  logEmail,
  logService,
  logDatabase,
} from "@/lib/flowLogger";

// Helper function to get UTC time
function getUTCTime() {
  return new Date();
}

// Helper function to get UTC time as ISO string when needed
function getUTCTimeString() {
  return new Date().toISOString();
}

import { getStripe } from "@/lib/stripe";
import {
  acquirePaymentConfirmationLock,
  isPaymentEmailLogOnly,
  normalizeStripeCustomerId,
  releasePaymentConfirmationLock,
  sendPaymentConfirmationEmailCore,
} from "@/lib/paymentConfirmationEmail";
import {
  sendPaymentFailedEmailForInvoice,
  sendPaymentFailedEmailFromStripeSession,
} from "@/lib/paymentFailedEmail";

const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

// Helper function to handle database operations
async function handleDatabaseOperation(
  operation: () => Promise<any>,
  errorMessage: string
) {
  try {
    return await operation();
  } catch (error) {
    await serverLogger.error(errorMessage, error);
    throw error;
  }
}

// Helper function to send payment confirmation email (Resend + idempotency lock)
async function sendPaymentConfirmationEmail(
  db: any,
  stripeCustomerId: string | null,
  paymentRecord: any,
  flowId: string,
  options?: { lockId?: string | null; fallbackEmail?: string | null }
) {
  try {
    logEmail(flowId, "Preparing payment confirmation email", "pending", {
      stripeCustomerId,
      lockId: options?.lockId,
    });

    if (!process.env.RESEND_API_KEY && !isPaymentEmailLogOnly()) {
      logStep(
        flowId,
        "WARN",
        "RESEND_API_KEY not configured, skipping payment confirmation email",
        "skipped"
      );
      return;
    }

    const lockId = options?.lockId ?? null;
    if (lockId) {
      const acquired = await acquirePaymentConfirmationLock(lockId);
      if (!acquired) {
        logStep(
          flowId,
          "INFO",
          "Payment confirmation email already sent (idempotent lock)",
          "skipped",
          { lockId }
        );
        return;
      }
    }

    const result = await sendPaymentConfirmationEmailCore({
      db,
      stripeCustomerId,
      fallbackEmail: options?.fallbackEmail ?? paymentRecord?.email ?? null,
      paymentRecord,
    });

    if (!result.success) {
      if (lockId) {
        await releasePaymentConfirmationLock(lockId);
      }
      throw new Error(result.error || "Send failed");
    }

    logEmail(
      flowId,
      "Payment confirmation email sent successfully",
      "success",
      {
        to: result.sentTo,
      }
    );
  } catch (emailError: any) {
    logEmail(flowId, "Failed to send payment confirmation email", "failure", {
      error: emailError.message,
      code: emailError.statusCode,
      stripeCustomerId,
      errorStack: emailError.stack,
      errorName: emailError.name,
    });
  }
}

export async function POST(req: Request) {
  // Start flow tracking for webhook
  const flowId = startFlow("/api/webhooks/stripe", "POST");

  try {
    logStep(flowId, "ROUTE", "Stripe webhook received", "pending");

    // Initialize Stripe at runtime (not build time)
    const stripe = getStripe();
    const rawBody = await req.arrayBuffer();
    const headersList = await headers();
    const sig = headersList.get("stripe-signature") ?? "";

    let event: Stripe.Event;

    try {
      logStep(flowId, "SECURITY", "Verifying webhook signature", "pending");
      if (!sig || !endpointSecret) {
        throw new Error("Missing stripe signature or endpoint secret");
      }
      event = stripe.webhooks.constructEvent(
        Buffer.from(rawBody),
        sig,
        endpointSecret
      );
      logStep(flowId, "SECURITY", "Webhook signature verified", "success", {
        eventType: event.type,
        eventId: event.id,
      });
    } catch (err: any) {
      logStep(
        flowId,
        "SECURITY",
        "Webhook signature verification failed",
        "failure",
        {
          error: err.message,
        },
        err
      );
      endFlow(flowId, "failure");
      return new NextResponse(`Webhook Error: ${err.message}`, { status: 400 });
    }

    try {
      // Handle the event
      switch (event.type) {
        case "charge.dispute.created":
          logStep(
            flowId,
            "SERVICE",
            "Processing charge.dispute.created event",
            "pending",
            {
              eventId: event.id,
            }
          );
          const dispute = event.data.object as Stripe.Dispute;

          // Get additional dispute details from Stripe
          const charge = await stripe.charges.retrieve(
            dispute.charge as string
          );
          const [stripeDispute, customer] = await Promise.all([
            stripe.disputes.retrieve(dispute.id),
            stripe.customers.retrieve(charge.customer as string),
          ]);

          // Connect to MongoDB
          const disputeDb = (await connectToDatabase()).db;

          // Get customer email from Stripe customer data
          const customerEmail =
            typeof customer === "object" && !("deleted" in customer)
              ? customer.email
              : null;

          // Save dispute details in disputes collection
          await handleDatabaseOperation(async () => {
            await disputeDb.collection("disputes").insertOne({
              stripeDisputeId: dispute.id,
              chargeId: dispute.charge,
              customerId: charge.customer,
              email: customerEmail,
              amount: dispute.amount / 100,
              currency: dispute.currency,
              status: dispute.status,
              reason: dispute.reason,
              evidence: dispute.evidence,
              evidenceDetails: dispute.evidence_details,
              isRefunded: charge.refunded,
              refundedAmount: charge.amount_refunded
                ? charge.amount_refunded / 100
                : 0,
              disputeCreated: new Date(dispute.created * 1000),
              disputeDueBy: new Date(dispute.evidence_details?.due_by * 1000),
              metadata: charge.metadata,
              createdAt: getUTCTimeString(),
              updatedAt: getUTCTimeString(),
              paymentIntent: dispute.payment_intent,
            });
          }, "Failed to save dispute details");

          // Update customer record if email exists
          if (customerEmail) {
            await handleDatabaseOperation(async () => {
              await disputeDb.collection("customers").updateOne(
                { email: customerEmail },
                {
                  $set: {
                    isDisputed: true,
                    disputeStatus: dispute.status,
                    disputeReason: dispute.reason,
                    disputeAmount: dispute.amount / 100,
                    disputeCreated: new Date(dispute.created * 1000),
                    disputeDueBy: new Date(
                      dispute.evidence_details?.due_by * 1000
                    ),
                    paymentStatus: "disputed",
                    updatedAt: getUTCTimeString(),
                  },
                }
              );
            }, "Failed to update customer record");
          }

          // Delete the corresponding payment record
          const deleteResult: DeleteResult = await disputeDb
            .collection("payments")
            .deleteOne({ paymentIntent: dispute.payment_intent });
          if (deleteResult.deletedCount === 1) {
            logStep(
              flowId,
              "DATABASE",
              "Deleted payment record for disputed paymentIntent",
              "success",
              {
                paymentIntent: dispute.payment_intent,
              }
            );
          } else {
            logStep(
              flowId,
              "WARN",
              "Could not find payment record to delete for disputed paymentIntent",
              "failure",
              {
                paymentIntent: dispute.payment_intent,
              }
            );
          }

          break;

        case "charge.dispute.updated":
          logStep(
            flowId,
            "SERVICE",
            "Processing charge.dispute.updated event",
            "pending",
            {
              eventId: event.id,
            }
          );
          const updatedDispute = event.data.object as Stripe.Dispute;

          const updateDb = (await connectToDatabase()).db;

          // Get updated dispute details from Stripe
          const updatedStripeDispute = await stripe.disputes.retrieve(
            updatedDispute.id
          );

          // Update dispute status in disputes collection
          await handleDatabaseOperation(async () => {
            await updateDb.collection("disputes").updateOne(
              { stripeDisputeId: updatedDispute.id },
              {
                $set: {
                  status: updatedDispute.status,
                  evidence: updatedDispute.evidence,
                  evidenceDetails: updatedDispute.evidence_details,
                  updatedAt: getUTCTimeString(),
                },
              }
            );
          }, "Failed to update dispute status");

          // Find dispute record to get email
          const existingDispute = await updateDb
            .collection("disputes")
            .findOne({ stripeDisputeId: updatedDispute.id });

          if (existingDispute?.email) {
            await handleDatabaseOperation(async () => {
              await updateDb.collection("customers").updateOne(
                { email: existingDispute.email },
                {
                  $set: {
                    disputeStatus: updatedDispute.status,
                    updatedAt: getUTCTimeString(),
                  },
                }
              );
            }, "Failed to update customer dispute status");
          }
          break;

        case "charge.dispute.closed":
          logStep(
            flowId,
            "SERVICE",
            "Processing charge.dispute.closed event",
            "pending",
            {
              eventId: event.id,
            }
          );
          const closedDispute = event.data.object as Stripe.Dispute;

          const closeDb = (await connectToDatabase()).db;

          // Get final dispute details from Stripe
          const closedStripeDispute = await stripe.disputes.retrieve(
            closedDispute.id
          );

          // Update dispute status in disputes collection
          await handleDatabaseOperation(async () => {
            await closeDb.collection("disputes").updateOne(
              { stripeDisputeId: closedDispute.id },
              {
                $set: {
                  status: closedDispute.status,
                  evidence: closedDispute.evidence,
                  evidenceDetails: closedDispute.evidence_details,
                  updatedAt: getUTCTimeString(),
                  closedAt: getUTCTimeString(),
                  finalOutcome: closedDispute.status,
                },
              }
            );
          }, "Failed to update closed dispute status");

          // Determine the final payment status based on dispute outcome
          const finalPaymentStatus =
            closedDispute.status === "won" ? "paid" : "disputed";

          // Find dispute record to get email
          const closedDisputeRecord = await closeDb
            .collection("disputes")
            .findOne({ stripeDisputeId: closedDispute.id });

          // Update customer record ONLY if email exists
          if (closedDisputeRecord?.email) {
            await handleDatabaseOperation(async () => {
              await closeDb.collection("customers").updateOne(
                { email: closedDisputeRecord.email },
                {
                  $set: {
                    isDisputed: finalPaymentStatus === "disputed",
                    disputeStatus: closedDispute.status,
                    status:
                      finalPaymentStatus === "paid" ? "Active" : "Disputed",
                    paymentStatus: finalPaymentStatus,
                    updatedAt: getUTCTimeString(),
                  },
                }
              );
            }, "Failed to update customer final status");
          }
          break;

        case "checkout.session.completed":
          logStep(
            flowId,
            "SERVICE",
            "Processing checkout.session.completed event",
            "pending",
            {
              eventId: event.id,
            }
          );
          const session = event.data.object as Stripe.Checkout.Session;
          logStep(flowId, "INFO", "Checkout session details", "success", {
            sessionId: session.id,
            customerId: session.customer,
            amount: session.amount_total,
            metadata: session.metadata,
          });

          const customerData = (await stripe.customers.retrieve(
            session.customer as string
          )) as Stripe.Customer;
          logStep(flowId, "DATABASE", "Retrieved customer details", "success", {
            customerId: customerData.id,
            email: customerData.email,
          });

          // Extract package details from metadata
          const packageName = session.metadata?.package || "";
          const isYearly = session.metadata?.billing === "yearly";
          const emailRaw = session.metadata?.email || customerData.email;
          const email =
            typeof emailRaw === "string"
              ? emailRaw.toLowerCase().trim()
              : "";
          const generations = session.metadata?.generations
            ? parseInt(session.metadata.generations, 10)
            : 0;

          logStep(
            flowId,
            "INFO",
            "Extracted generations from metadata",
            "success",
            {
              generations,
            }
          );

          if (!email) {
            logStep(
              flowId,
              "ERROR",
              "Missing email in webhook event, skipping customer update",
              "failure"
            );
            return new NextResponse(
              JSON.stringify({ received: true, skipped: true }),
              {
                status: 200,
                headers: { "Content-Type": "application/json" },
              }
            );
          }

          const { db } = await connectToDatabase();
          logStep(
            flowId,
            "DATABASE",
            "Connected to MongoDB successfully",
            "success"
          );

          try {
            if (generations > 0) {
              // --- Extra generations purchase (idempotent per Checkout session) ---
              const nowIso = getUTCTimeString();
              await db
                .collection("creditPurchaseTransactions")
                .createIndex({ checkoutSessionId: 1 }, { unique: true });
              await db
                .collection("extraGenerationsPurchases")
                .createIndex({ stripeSessionId: 1 }, { unique: true });

              const txn = await db
                .collection("creditPurchaseTransactions")
                .findOne({ checkoutSessionId: session.id });
              if (txn?.creditsApplied === true) {
                logStep(
                  flowId,
                  "INFO",
                  "Extra generations already credited for session; skipping duplicate",
                  "success",
                  { sessionId: session.id }
                );
                break;
              }

              await db.collection("userPackages").updateOne(
                { email },
                {
                  $set: {
                    lastCreditPurchaseAt: nowIso,
                  },
                  $inc: {
                    extraAICodeGenerations: generations,
                    totalExtraCreditsPurchased: generations,
                  },
                  $setOnInsert: {
                    email,
                    package: packageName || "pro",
                    numberOfClicks: 0,
                    numberOfThreads: 0,
                    numberOfLogins: 0,
                    activatedDate: nowIso,
                    lastQuotaResetDate: nowIso,
                  },
                },
                { upsert: true }
              );

              await db.collection("creditPurchaseTransactions").updateOne(
                { checkoutSessionId: session.id },
                {
                  $setOnInsert: {
                    email,
                    package: packageName,
                    creditsPurchased: generations,
                    amount: session.amount_total ? session.amount_total / 100 : null,
                    currency: session.currency,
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
                    webhookEventId: event.id,
                  },
                },
                { upsert: true }
              );

              await db.collection("extraGenerationsPurchases").updateOne(
                { stripeSessionId: session.id },
                {
                  $setOnInsert: {
                    email,
                    amount: session.amount_total
                      ? session.amount_total / 100
                      : null, // USD
                    generations,
                    package: packageName,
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
              logStep(
                flowId,
                "SERVICE",
                "Credited extra generations and logged purchase",
                "success",
                {
                  email,
                  generations,
                }
              );

              // Add a notification for successful purchase
              await db.collection("notifications").insertOne({
                email,
                type: "payment_success",
                message: `Your purchase for ${generations} extra AI code generations was successful.Generations added to your account.`,
                createdAt: getUTCTimeString(),
                read: false,
                metadata: {
                  amount: session.amount_total
                    ? session.amount_total / 100
                    : null,
                  currency: session.currency,
                  generations,
                  package: packageName,
                  purchaseType: "extra-generations",
                },
              });

              await sendPaymentConfirmationEmail(
                db,
                customerData.id,
                {
                  isExtraCredits: true,
                  generations,
                  amount: session.amount_total ? session.amount_total / 100 : 0,
                  paidAt: nowIso,
                  package: packageName,
                },
                flowId,
                {
                  lockId: `sess_${session.id}`,
                  fallbackEmail: email,
                }
              );
            } else if (session.mode === "payment") {
              // --- One-time package purchase (manual, not subscription) ---
              const paymentStatusOnComplete = "paid";
              const updateResult: UpdateResult<Document> = await db
                .collection("customers")
                .updateOne(
                  { email },
                  {
                    $set: {
                      stripeCustomerId: customerData.id,
                      paymentProvider: "stripe",
                      package: packageName || "pro",
                      packageMonthly: !isYearly,
                      packageYearly: isYearly,
                      updatedAt: getUTCTimeString(),
                      stripeSessionId: session.id,
                      amount: (session.amount_total || 0) / 100,
                      paymentStatus: paymentStatusOnComplete,
                      paymentIntent: session.payment_intent,
                      billingType: isYearly ? "yearly" : "monthly",
                      isPaid: true,
                      packageStartDate: getUTCTimeString(),
                      packageEndDate: new Date(
                        getUTCTime().setMonth(
                          getUTCTime().getMonth() + (isYearly ? 12 : 1)
                        )
                      ),
                    },
                  }
                );
              logStep(flowId, "DATABASE", "Customer updated", "success");
              await db.collection("userPackages").updateOne(
                { email },
                {
                  $set: {
                    package: packageName || "pro",
                    numberOfThreads: 0,
                    numberOfLogins: 0,
                    numberOfAICodeGenerations: 0,
                    extraAICodeGenerations: 0,
                    extraAICodeGenerationsSpent: 0,
                    activatedDate: new Date().toISOString(),
                    billingType: isYearly ? "yearly" : "monthly",
                    lastQuotaResetDate: new Date().toISOString(),
                  },
                }
              );
              logStep(flowId, "DATABASE", "User package updated", "success");
              // Ensure userPackages exists if user is in customers but not in userPackages
              const userPackageExists = await db
                .collection("userPackages")
                .findOne({ email });
              if (!userPackageExists) {
                const customerExists = await db
                  .collection("customers")
                  .findOne({ email });
                if (customerExists) {
                  await db.collection("userPackages").insertOne({
                    email,
                    package: packageName || "pro",
                    numberOfClicks: 0,
                    numberOfThreads: 0,
                    numberOfLogins: 0,
                    numberOfAICodeGenerations: 0,
                    lastPromptAt: null,
                    promptInputs: [],
                    extraAICodeGenerations: 0,
                    extraAICodeGenerationsSpent: 0,
                    activatedDate: new Date().toISOString(),
                    billingType: isYearly ? "yearly" : "monthly",
                    lastQuotaResetDate: new Date().toISOString(),
                  });
                  logStep(
                    flowId,
                    "DATABASE",
                    "Created userPackages document for existing customer",
                    "success",
                    {
                      email,
                    }
                  );
                }
              }
              if (
                updateResult.modifiedCount === 0 &&
                updateResult.matchedCount === 0
              ) {
                await db.collection("customers").insertOne({
                  email,
                  stripeCustomerId: customerData.id,
                  paymentProvider: "stripe",
                  package: packageName || "pro",
                  packageMonthly: !isYearly,
                  packageYearly: isYearly,
                  createdAt: getUTCTimeString(),
                  updatedAt: getUTCTimeString(),
                  status: "Deactive",
                  stripeSessionId: session.id,
                  amount: (session.amount_total || 0) / 100,
                  currency: session.currency,
                  paymentStatus: paymentStatusOnComplete,
                  paymentIntent: session.payment_intent,
                  billingType: isYearly ? "yearly" : "monthly",
                  paidAt: getUTCTimeString(),
                  isPaid: true,
                  hasSetPassword: false,
                  isVerified: false,
                  packageStartDate: getUTCTimeString(),
                  packageEndDate: new Date(
                    getUTCTime().setMonth(
                      getUTCTime().getMonth() + (isYearly ? 12 : 1)
                    )
                  ),
                  aiCodeGenMonth: `${new Date().getFullYear()}-${new Date().getMonth() + 1}`,
                  promptInputs: [],
                });
                logStep(
                  flowId,
                  "DATABASE",
                  "Creating new customer",
                  "pending",
                  { email }
                );
                await db.collection("userPackages").insertOne({
                  email,
                  package: packageName || "pro",
                  numberOfClicks: 0,
                  numberOfThreads: 0,
                  numberOfLogins: 0,
                  numberOfAICodeGenerations: 0,
                  promptInputs: [],
                  lastPromptAt: null,
                  extraAICodeGenerations: 0,
                  extraAICodeGenerationsSpent: 0,
                  activatedDate: new Date().toISOString(),
                  billingType: isYearly ? "yearly" : "monthly",
                  lastQuotaResetDate: new Date().toISOString(),
                });
              }
              logStep(flowId, "DATABASE", "Creating user package", "pending", {
                email,
              });
              await handleDatabaseOperation(async () => {
                const existing = await db
                  .collection("payments")
                  .findOne({ stripeSessionId: session.id });
                if (!existing) {
                  const paymentRecord = {
                    stripeCustomerId: customerData.id,
                    email,
                    stripeSessionId: session.id,
                    amount: (session.amount_total || 0) / 100,
                    currency: session.currency,
                    paymentStatus: paymentStatusOnComplete,
                    paymentIntent: session.payment_intent,
                    package: packageName,
                    billingType: isYearly ? "yearly" : "monthly",
                    paidAt: getUTCTimeString(),
                    isAutoRenewal: false,
                    subscriptionId: null,
                    provider: "stripe",
                    nextBillingDate: new Date(
                      getUTCTime().setMonth(
                        getUTCTime().getMonth() + (isYearly ? 12 : 1)
                      )
                    ),
                  };

                  await db.collection("payments").insertOne(paymentRecord);
                  // Payment data saved in payments collection

                  // Send payment confirmation email immediately after payment record is created
                  if (paymentStatusOnComplete === "paid") {
                    await sendPaymentConfirmationEmail(
                      db,
                      customerData.id,
                      paymentRecord,
                      flowId,
                      {
                        lockId: `sess_${session.id}`,
                        fallbackEmail: email,
                      }
                    );
                  }
                } else {
                  logStep(
                    flowId,
                    "INFO",
                    "Payment record already exists for this session, skipping insert",
                    "skipped"
                  );
                  if (paymentStatusOnComplete === "paid") {
                    await sendPaymentConfirmationEmail(
                      db,
                      customerData.id,
                      existing,
                      flowId,
                      {
                        lockId: `sess_${session.id}`,
                        fallbackEmail: email,
                      }
                    );
                  }
                }
              }, "Failed to save payment details");

              // Add notification for successful one-time purchase
              await db.collection("notifications").insertOne({
                email,
                type: "payment_success",
                message: `Your purchase of the ${packageName} plan was successful. Welcome aboard!`,
                createdAt: getUTCTimeString(),
                read: false,
                metadata: {
                  amount: (session.amount_total || 0) / 100,
                  currency: session.currency,
                  package: packageName,
                  billingType: isYearly ? "yearly" : "monthly",
                  purchaseType: "one-time",
                },
              });

              logStep(
                flowId,
                "SERVICE",
                "Processed one-time package purchase",
                "success",
                { email }
              );

              try {
                const { maybeAwardReferralUpgrade } = await import(
                  "@/lib/referral/stripeReferralHook"
                );
                await maybeAwardReferralUpgrade(
                  email,
                  packageName || "pro",
                  session.amount_total ? session.amount_total / 100 : undefined,
                  isYearly ? "annual" : "monthly",
                  event.id,
                );
              } catch (referralErr) {
                logStep(
                  flowId,
                  "ERROR",
                  "Referral upgrade reward failed (non-blocking)",
                  "failure",
                  { error: String(referralErr) },
                );
              }
            } else if (session.mode === "subscription") {
              // --- Subscription: do nothing here, let invoice.paid handle it ---
              logStep(
                flowId,
                "INFO",
                "Subscription purchase detected, skipping plan/quota update (handled in invoice.paid)",
                "skipped"
              );
            }
          } catch (dbError: any) {
            logStep(flowId, "ERROR", "Database operation failed", "failure", {
              error: dbError.message,
              code: dbError.code,
              stack: dbError.stack,
            });
            throw dbError;
          }
          break;

        case "checkout.session.expired":
        case "checkout.session.async_payment_failed":
          logStep(
            flowId,
            "SERVICE",
            `Processing ${event.type} event`,
            "pending",
            {
              eventId: event.id,
            }
          );
          try {
            const failedSession = event.data.object as Stripe.Checkout.Session;
            const { db } = await connectToDatabase();
            const failedNow = getUTCTimeString();
            const failedEmailRaw = failedSession.metadata?.email;
            const failedEmail =
              typeof failedEmailRaw === "string"
                ? failedEmailRaw.toLowerCase().trim()
                : null;
            await db
              .collection("creditPurchaseTransactions")
              .createIndex({ checkoutSessionId: 1 }, { unique: true });
            await db.collection("creditPurchaseTransactions").updateOne(
              { checkoutSessionId: failedSession.id },
              {
                $setOnInsert: {
                  email: failedEmail,
                  package: failedSession.metadata?.package || null,
                  creditsPurchased: failedSession.metadata?.generations
                    ? Number.parseInt(failedSession.metadata.generations, 10)
                    : 0,
                  amount: failedSession.amount_total
                    ? failedSession.amount_total / 100
                    : null,
                  currency: failedSession.currency || "usd",
                  provider: "stripe",
                  checkoutSessionId: failedSession.id,
                  transactionRef: failedSession.id,
                  createdAt: failedNow,
                },
                $set: {
                  status: "failed",
                  failureReason: event.type,
                  updatedAt: failedNow,
                  webhookEventId: event.id,
                },
              },
              { upsert: true }
            );

            const failedEmailResult =
              await sendPaymentFailedEmailFromStripeSession(
                failedSession,
                "stripe_confirmed",
              );
            if (failedEmailResult.skipped) {
              logStep(
                flowId,
                "INFO",
                "Payment failed email already sent (idempotent lock)",
                "skipped",
                { sessionId: failedSession.id },
              );
            } else if (!failedEmailResult.success) {
              logEmail(flowId, "Failed to send payment failed email", "failure", {
                error: failedEmailResult.error,
                sessionId: failedSession.id,
              });
            } else if (failedEmailResult.sentTo) {
              logEmail(flowId, "Payment failed email sent", "success", {
                to: failedEmailResult.sentTo,
                sessionId: failedSession.id,
              });
            }
          } catch (failedError: any) {
            logStep(
              flowId,
              "ERROR",
              `Failed to update credit transaction on ${event.type}`,
              "failure",
              { error: failedError?.message || String(failedError) }
            );
            throw failedError;
          }
          break;

        case "customer.subscription.updated":
          logStep(
            flowId,
            "SERVICE",
            "Processing customer.subscription.updated event",
            "pending",
            {
              eventId: event.id,
            }
          );
          const subscription = event.data.object as Stripe.Subscription;

          const subDb = (await connectToDatabase()).db;

          // Get customer details
          const subCustomer = (await stripe.customers.retrieve(
            subscription.customer as string
          )) as Stripe.Customer;

          if (subCustomer.email) {
            await handleDatabaseOperation(async () => {
              // Get current user package
              const currentUserPackage = await subDb
                .collection("userPackages")
                .findOne({
                  email: subCustomer.email,
                });

              // Check if subscription is canceled and period has ended
              const now = new Date();
              const periodEnd = subscription["current_period_end"]
                ? new Date(subscription["current_period_end"] * 1000)
                : null;
              const isPeriodEnded = periodEnd && now >= periodEnd;
              
              // Ensure we always have a periodEnd for nextBillDate calculation
              const subscriptionPeriodEnd = periodEnd || 
                (subscription["current_period_end"] 
                  ? new Date(subscription["current_period_end"] * 1000)
                  : null);

              // Determine if we should downgrade:
              // 1. Subscription status is 'canceled' AND period has ended
              // 2. User has pro or business package
              const shouldDowngrade =
                subscription.status === "canceled" &&
                isPeriodEnded &&
                currentUserPackage &&
                (currentUserPackage.package === "pro" ||
                  currentUserPackage.package === "business" ||
                  currentUserPackage.package === "enterprise");

              logStep(
                flowId,
                "INFO",
                "Subscription update details",
                "success",
                {
                  email: subCustomer.email,
                  status: subscription.status,
                  cancelAtPeriodEnd: subscription.cancel_at_period_end,
                  periodEnd: periodEnd?.toISOString(),
                  isPeriodEnded,
                  shouldDowngrade,
                  currentPackage: currentUserPackage?.package,
                }
              );

              // Update customers collection
              const customerUpdate: any = {
                subscriptionStatus: subscription.status,
                subscriptionId: subscription.id,
                cancelAtPeriodEnd: subscription.cancel_at_period_end || false,
                updatedAt: getUTCTimeString(),
              };

              // If subscription is active but scheduled for cancellation, keep status as active
              if (
                subscription.status === "active" &&
                subscription.cancel_at_period_end
              ) {
                customerUpdate.subscriptionStatus = "active"; // Keep active until period ends
              }

              if (shouldDowngrade) {
                customerUpdate.package = "hobby";
                logStep(
                  flowId,
                  "SERVICE",
                  "Downgrading user to hobby - subscription canceled and period ended",
                  "pending",
                  {
                    email: subCustomer.email,
                  }
                );
              }

              await subDb
                .collection("customers")
                .updateOne(
                  { email: subCustomer.email },
                  { $set: customerUpdate }
                );

              // Update userPackages collection
              const packageUpdate: any = {
                subscriptionId: subscription.id,
                cancelAtPeriodEnd: subscription.cancel_at_period_end || false,
                lastUpdated: getUTCTimeString(),
              };

              // Set subscriptionCanceled flag based on status and cancel_at_period_end
              // If cancel_at_period_end is true, subscription is scheduled but not canceled yet
              if (subscription.status === "canceled" && isPeriodEnded) {
                packageUpdate.subscriptionCanceled = true;
              } else if (subscription.cancel_at_period_end) {
                // Scheduled for cancellation but still active
                packageUpdate.subscriptionCanceled = false;
              } else {
                packageUpdate.subscriptionCanceled =
                  subscription.status === "canceled";
              }

              // Store period end date for reference - always set if subscription exists
              if (subscriptionPeriodEnd) {
                packageUpdate.nextBillDate = subscriptionPeriodEnd.toISOString();
              }

              if (shouldDowngrade) {
                packageUpdate.package = "hobby";
                packageUpdate.billingType = null;
                packageUpdate.activatedDate = null;
                packageUpdate.nextBillDate = null;
                packageUpdate.nextQuotaResetDate = null;
                // Reset usage limits to hobby limits
                packageUpdate.numberOfThreads = Math.min(
                  currentUserPackage.numberOfThreads || 0,
                  1
                );
                packageUpdate.numberOfAICodeGenerations = Math.min(
                  currentUserPackage.numberOfAICodeGenerations || 0,
                  5
                );
              }

              await subDb
                .collection("userPackages")
                .updateOne(
                  { email: subCustomer.email },
                  { $set: packageUpdate }
                );
            }, "Failed to update subscription status");
          }
          break;

        case "customer.subscription.deleted":
          logStep(
            flowId,
            "SERVICE",
            "Processing customer.subscription.deleted event",
            "pending",
            {
              eventId: event.id,
            }
          );
          const deletedSubscription = event.data.object as Stripe.Subscription;

          const delSubDb = (await connectToDatabase()).db;

          // Get customer details
          const delSubCustomer = (await stripe.customers.retrieve(
            deletedSubscription.customer as string
          )) as Stripe.Customer;

          if (delSubCustomer.email) {
            await handleDatabaseOperation(async () => {
              // Get current user package to check if downgrade is needed
              const currentUserPackage = await delSubDb
                .collection("userPackages")
                .findOne({
                  email: delSubCustomer.email,
                });

              // Check if billing period has ended
              const now = new Date();
              const periodEnd = deletedSubscription["current_period_end"]
                ? new Date(deletedSubscription["current_period_end"] * 1000)
                : null;
              const isPeriodEnded = periodEnd && now >= periodEnd;

              // Only downgrade if period has ended
              // If period hasn't ended, this might be an immediate cancellation (shouldn't happen with new logic)
              // but we'll still check period end to be safe
              const shouldDowngrade =
                isPeriodEnded &&
                currentUserPackage &&
                (currentUserPackage.package === "pro" ||
                  currentUserPackage.package === "business" ||
                  currentUserPackage.package === "enterprise");

              logStep(
                flowId,
                "INFO",
                "Subscription deletion details",
                "success",
                {
                  email: delSubCustomer.email,
                  periodEnd: periodEnd?.toISOString(),
                  isPeriodEnded,
                  shouldDowngrade,
                  currentPackage: currentUserPackage?.package,
                }
              );

              // Update customers collection - subscription ended
              const customerUpdate: any = {
                subscriptionStatus: "canceled",
                subscriptionId: null,
                cancelAtPeriodEnd: false,
                updatedAt: getUTCTimeString(),
              };

              // Only downgrade if period has ended
              if (shouldDowngrade) {
                customerUpdate.package = "hobby";
              }

              await delSubDb
                .collection("customers")
                .updateOne(
                  { email: delSubCustomer.email },
                  { $set: customerUpdate }
                );

              // Update userPackages collection
              const updateData: any = {
                subscriptionId: null,
                subscriptionCanceled: true,
                cancelAtPeriodEnd: false,
                lastUpdated: getUTCTimeString(),
              };

              // Downgrade to hobby only if period has ended
              if (shouldDowngrade) {
                updateData.package = "hobby";
                updateData.billingType = null;
                updateData.activatedDate = null;
                updateData.nextBillDate = null;
                updateData.nextQuotaResetDate = null;
                // Reset usage limits to hobby limits
                updateData.numberOfThreads = Math.min(
                  currentUserPackage.numberOfThreads || 0,
                  1
                );
                updateData.numberOfAICodeGenerations = Math.min(
                  currentUserPackage.numberOfAICodeGenerations || 0,
                  5
                );
                logStep(
                  flowId,
                  "SERVICE",
                  "Downgrading user to hobby - period ended",
                  "pending",
                  {
                    email: delSubCustomer.email,
                    fromPackage: currentUserPackage.package,
                    periodEnd: periodEnd?.toISOString(),
                  }
                );
              } else if (!isPeriodEnded && periodEnd) {
                // Period hasn't ended yet - this shouldn't happen with cancel_at_period_end
                // but log it for debugging
                logStep(
                  flowId,
                  "WARN",
                  "Subscription deleted but period not ended yet",
                  "pending",
                  {
                    email: delSubCustomer.email,
                    periodEnd: periodEnd.toISOString(),
                    currentTime: now.toISOString(),
                  }
                );
              }

              await delSubDb
                .collection("userPackages")
                .updateOne(
                  { email: delSubCustomer.email },
                  { $set: updateData }
                );
            }, "Failed to handle subscription deletion");
          }
          break;

        case "invoice.paid":
          logStep(
            flowId,
            "SERVICE",
            "Processing invoice.paid event",
            "pending",
            {
              eventId: event.id,
            }
          );
          const paidInvoice = event.data.object as Stripe.Invoice;
          // Log invoice details for debugging
          logStep(flowId, "INFO", "Invoice details", "success", {
            invoiceId: paidInvoice.id,
            amount: paidInvoice.amount_paid,
            currency: paidInvoice.currency,
            customer: paidInvoice.customer,
          });
          try {
            const stripeCustomerIdNormalized =
              normalizeStripeCustomerId(paidInvoice.customer);
            if (!stripeCustomerIdNormalized) {
              logStep(
                flowId,
                "ERROR",
                "Missing or invalid Stripe customer on invoice",
                "failure",
                { invoiceId: paidInvoice.id }
              );
              break;
            }

            // Get customer details
            const paidInvoiceCustomer = await stripe.customers.retrieve(
              stripeCustomerIdNormalized
            );
            logStep(flowId, "DATABASE", "Retrieved customer data", "success", {
              customerId: stripeCustomerIdNormalized,
              customerObject: JSON.stringify(paidInvoiceCustomer),
            });

            if (!paidInvoiceCustomer || "deleted" in paidInvoiceCustomer) {
              logStep(
                flowId,
                "ERROR",
                "Customer not found or deleted",
                "failure"
              );
              break;
            }

            // Try to get email from different possible sources
            let paidInvoiceEmail = null;
            if (
              typeof paidInvoiceCustomer === "object" &&
              !("deleted" in paidInvoiceCustomer)
            ) {
              paidInvoiceEmail = paidInvoiceCustomer.email;
            }
            if (!paidInvoiceEmail && paidInvoice.metadata?.email) {
              paidInvoiceEmail = paidInvoice.metadata.email;
              logStep(
                flowId,
                "INFO",
                "Using email from invoice metadata",
                "success",
                {
                  email: paidInvoiceEmail,
                }
              );
            }
            if (!paidInvoiceEmail) {
              const anyInvoice = paidInvoice as any;
              if (typeof anyInvoice.customer_email === "string") {
                paidInvoiceEmail = anyInvoice.customer_email;
                logStep(
                  flowId,
                  "INFO",
                  "Using email from invoice.customer_email",
                  "success",
                  { email: paidInvoiceEmail }
                );
              } else if (
                anyInvoice.customer_details?.email &&
                typeof anyInvoice.customer_details.email === "string"
              ) {
                paidInvoiceEmail = anyInvoice.customer_details.email;
                logStep(
                  flowId,
                  "INFO",
                  "Using email from invoice.customer_details.email",
                  "success",
                  { email: paidInvoiceEmail }
                );
              }
            }
            // if (!paidInvoiceEmail && process.env.NODE_ENV === 'development') {
            //   paidInvoiceEmail = 'pawaneegimhanee@gmail.com';
            //   console.log('Using actual user email for test:', paidInvoiceEmail);
            // }
            if (!paidInvoiceEmail) {
              logStep(
                flowId,
                "ERROR",
                "No email found for customer",
                "failure",
                {
                  customerData: paidInvoiceCustomer,
                }
              );
              break;
            }
            logStep(flowId, "INFO", "Found customer email", "success", {
              email: paidInvoiceEmail,
            });

            // --- Robustly extract subscriptionId ---
            const paidInvoiceWithSubscription = paidInvoice as Stripe.Invoice & {
              subscription?: string | Stripe.Subscription | null;
            };
            const invoiceSubscription = paidInvoiceWithSubscription.subscription;
            let subscriptionId: string | null =
              typeof invoiceSubscription === "string"
                ? invoiceSubscription
                : invoiceSubscription?.id ?? null;
            if (
              !subscriptionId &&
              paidInvoice.lines &&
              paidInvoice.lines.data.length > 0
            ) {
              for (const line of paidInvoice.lines.data) {
                if (line.subscription) {
                  const ls = line.subscription;
                  subscriptionId =
                    typeof ls === "string" ? ls : (ls as Stripe.Subscription).id;
                  break;
                }
                if (line.parent?.subscription_item_details?.subscription) {
                  subscriptionId =
                    line.parent.subscription_item_details.subscription;
                  break;
                }
              }
            }
            const invAny = paidInvoice as Stripe.Invoice & {
              subscription_details?: {
                subscription?: string | Stripe.Subscription | null;
              };
            };
            if (!subscriptionId && invAny.subscription_details?.subscription) {
              const s = invAny.subscription_details.subscription;
              subscriptionId = typeof s === "string" ? s : s?.id ?? null;
            }
            if (!subscriptionId && paidInvoice.amount_paid > 0) {
              try {
                const invFull = (await stripe.invoices.retrieve(paidInvoice.id, {
                  expand: ["subscription"],
                })) as Stripe.Invoice & {
                  subscription?: string | Stripe.Subscription | null;
                };
                const sub = invFull.subscription;
                if (sub) {
                  subscriptionId =
                    typeof sub === "string" ? sub : (sub as Stripe.Subscription).id;
                }
              } catch (expandErr) {
                logStep(
                  flowId,
                  "WARN",
                  "Could not retrieve invoice with expanded subscription",
                  "failure",
                  { invoiceId: paidInvoice.id },
                  expandErr
                );
              }
            }
            logStep(flowId, "INFO", "Extracted subscriptionId", "success", {
              subscriptionId,
            });

            // --- Get package/billing type from subscription metadata if possible ---
            let paidInvoicePackageType = "pro";
            let paidInvoiceBillingType = "monthly";
            let subscriptionPeriodEnd: Date | null = null;
            if (subscriptionId) {
              try {
                const paidInvoiceSubscription =
                  await stripe.subscriptions.retrieve(subscriptionId);
                logStep(
                  flowId,
                  "API",
                  "Retrieved subscription from Stripe",
                  "success",
                  {
                    subscriptionId: paidInvoiceSubscription.id,
                  }
                );
                const paidInvoiceMetadata =
                  paidInvoiceSubscription.metadata || {};
                paidInvoicePackageType = paidInvoiceMetadata.package || "pro";
                paidInvoiceBillingType =
                  paidInvoiceMetadata.billing || "monthly";
                // Get period end from subscription if available
                if (paidInvoiceSubscription["current_period_end"]) {
                  subscriptionPeriodEnd = new Date(
                    paidInvoiceSubscription["current_period_end"] * 1000
                  );
                }
                logStep(
                  flowId,
                  "INFO",
                  "Subscription details extracted",
                  "success",
                  {
                    packageType: paidInvoicePackageType,
                    billingType: paidInvoiceBillingType,
                    subscriptionId: paidInvoiceSubscription.id,
                    periodEnd: subscriptionPeriodEnd?.toISOString(),
                  }
                );
              } catch (error) {
                logStep(
                  flowId,
                  "WARN",
                  "Could not retrieve subscription details, using defaults",
                  "failure",
                  undefined,
                  error
                );
              }
            } else {
              logStep(
                flowId,
                "INFO",
                "No subscription attached to invoice, using default package settings",
                "skipped"
              );
            }

            // Fallback: if subscription metadata wasn't available, try invoice metadata
            const invoiceMeta = paidInvoice.metadata || {};
            paidInvoicePackageType = invoiceMeta.package || paidInvoicePackageType;
            paidInvoiceBillingType = invoiceMeta.billing || paidInvoiceBillingType;

            // Connect to MongoDB
            const paidInvoiceDb = (await connectToDatabase()).db;

            // Calculate new package end date using UTC
            // Use subscription period_end if available, otherwise calculate based on billing type
            const paidInvoiceNow = getUTCTime();
            let paidInvoiceEndDate: Date;
            if (subscriptionPeriodEnd) {
              paidInvoiceEndDate = subscriptionPeriodEnd;
            } else {
              paidInvoiceEndDate = new Date(paidInvoiceNow);
              if (paidInvoiceBillingType === "yearly") {
                paidInvoiceEndDate.setUTCFullYear(
                  paidInvoiceEndDate.getUTCFullYear() + 1
                );
              } else {
                paidInvoiceEndDate.setUTCMonth(
                  paidInvoiceEndDate.getUTCMonth() + 1
                );
              }
            }

            // Get current user package data to preserve any extra generations
            const currentUserPackage = await paidInvoiceDb
              .collection("userPackages")
              .findOne({ email: paidInvoiceEmail });
            const extraAICodeGenerations =
              currentUserPackage?.extraAICodeGenerations || 0;

            // Ensure customer and userPackages exist for this email (create if not)
            const customerExists = await paidInvoiceDb
              .collection("customers")
              .findOne({ email: paidInvoiceEmail });
            if (!customerExists) {
              await paidInvoiceDb.collection("customers").insertOne({
                email: paidInvoiceEmail,
                stripeCustomerId: stripeCustomerIdNormalized,
                paymentProvider: "stripe",
                package: paidInvoicePackageType,
                packageMonthly: paidInvoiceBillingType === "monthly",
                packageYearly: paidInvoiceBillingType === "yearly",
                createdAt: getUTCTimeString(),
                updatedAt: getUTCTimeString(),
                status: "Deactive",
                stripeInvoiceId: paidInvoice.id,
                amount: paidInvoice.amount_paid / 100,
                currency: paidInvoice.currency,
                paymentStatus: "paid",
                paymentIntent: (paidInvoice as any).payment_intent ?? null,
                billingType: paidInvoiceBillingType,
                paidAt: getUTCTimeString(),
                isPaid: true,
                hasSetPassword: false,
                isVerified: false,
                packageStartDate: paidInvoiceNow.toISOString(),
                packageEndDate: paidInvoiceEndDate.toISOString(),
                aiCodeGenMonth: `${new Date().getFullYear()}-${new Date().getMonth() + 1}`,
                promptInputs: [],
                subscriptionId: subscriptionId,
                activatedDate: paidInvoiceNow.toISOString(),
                showQuotaResetNotification: true,
                subscriptionStatus: "active",
              });
              logStep(
                flowId,
                "DATABASE",
                "Created new customer document for subscription",
                "success",
                {
                  email: paidInvoiceEmail,
                }
              );
            }

            const userPackageExists = await paidInvoiceDb
              .collection("userPackages")
              .findOne({ email: paidInvoiceEmail });
            if (!userPackageExists) {
              await paidInvoiceDb.collection("userPackages").insertOne({
                email: paidInvoiceEmail,
                package: paidInvoicePackageType,
                numberOfClicks: 0,
                numberOfThreads: 0,
                numberOfLogins: 0,
                numberOfAICodeGenerations: 0,
                promptInputs: [],
                lastPromptAt: null,
                extraAICodeGenerations: 0,
                extraAICodeGenerationsSpent: 0,
                activatedDate: paidInvoiceNow.toISOString(),
                billingType: paidInvoiceBillingType,
                lastQuotaResetDate: paidInvoiceNow.toISOString(),
                nextBillDate: paidInvoiceEndDate.toISOString(),
                lastUpdated: getUTCTimeString(),
                showQuotaResetNotification: true,
                subscriptionId: subscriptionId || null,
                subscriptionCanceled: false,
              });
              logStep(
                flowId,
                "DATABASE",
                "Created new userPackages document for subscription",
                "success",
                {
                  email: paidInvoiceEmail,
                }
              );
            }

            // Update customer and userPackages collections
            await Promise.all([
              // Update customer collection
              paidInvoiceDb.collection("customers").updateOne(
                { email: paidInvoiceEmail },
                {
                  $set: {
                    stripeCustomerId: stripeCustomerIdNormalized,
                    paymentProvider: "stripe",
                    packageStartDate: paidInvoiceNow.toISOString(),
                    packageEndDate: paidInvoiceEndDate.toISOString(),
                    updatedAt: getUTCTimeString(),
                    isPaid: true,
                    paymentStatus: "paid",
                    amount: paidInvoice.amount_paid / 100,
                    stripeInvoiceId: paidInvoice.id,
                    paymentIntent: (paidInvoice as any).payment_intent ?? null,
                    activatedDate: paidInvoiceNow.toISOString(),
                    package: paidInvoicePackageType,
                    billingType: paidInvoiceBillingType,
                    showQuotaResetNotification: true,
                    ...(subscriptionId ? { subscriptionId } : {}),
                    subscriptionStatus: "active",
                    // New paid invoice => subscription is active again (clear any previous scheduled cancellation flags)
                    cancelAtPeriodEnd: false,
                  },
                },
                { upsert: true }
              ),
              // Reset quotas in userPackages collection while preserving extra generations
              paidInvoiceDb.collection("userPackages").updateOne(
                { email: paidInvoiceEmail },
                {
                  $set: {
                    numberOfThreads: 0,
                    numberOfLogins: 0,
                    numberOfAICodeGenerations: 0,
                    extraAICodeGenerations: 0,
                    extraAICodeGenerationsSpent: 0,
                    activatedDate: paidInvoiceNow.toISOString(),
                    package: paidInvoicePackageType,
                    billingType: paidInvoiceBillingType,
                    lastQuotaResetDate: paidInvoiceNow.toISOString(),
                    nextBillDate: paidInvoiceEndDate.toISOString(),
                    lastUpdated: getUTCTimeString(),
                    showQuotaResetNotification: true,
                    ...(subscriptionId ? { subscriptionId } : {}),
                    subscriptionCanceled: false,
                    // New paid invoice => subscription is active again (clear any previous scheduled cancellation flags)
                    cancelAtPeriodEnd: false,
                  },
                },
                { upsert: true }
              ),
              // Add payment record for the renewal
              (async () => {
                if (!(paidInvoice.amount_paid > 0)) {
                  return;
                }

                const existing = await paidInvoiceDb
                  .collection("payments")
                  .findOne({ stripeInvoiceId: paidInvoice.id });

                let paymentRecordForEmail = existing;

                if (!existing) {
                  const paidAt =
                    typeof (paidInvoice as any).created === "number"
                      ? new Date((paidInvoice as any).created * 1000).toISOString()
                      : getUTCTimeString();

                  const subscriptionPaymentRecord = {
                    stripeCustomerId: stripeCustomerIdNormalized,
                    email: paidInvoiceEmail,
                    stripeInvoiceId: paidInvoice.id,
                    amount: paidInvoice.amount_paid / 100,
                    currency: paidInvoice.currency,
                    paymentStatus: "paid",
                    paymentIntent:
                      (paidInvoice as any).payment_intent ?? null,
                    package: paidInvoicePackageType,
                    billingType: paidInvoiceBillingType,
                    paidAt,
                    isAutoRenewal: true,
                    subscriptionId: subscriptionId || null,
                    nextBillingDate: paidInvoiceEndDate.toISOString(),
                    renewalType: "automatic",
                    provider: "stripe",
                  };

                  await paidInvoiceDb
                    .collection("payments")
                    .insertOne(subscriptionPaymentRecord);
                  logStep(
                    flowId,
                    "DATABASE",
                    "Payment data saved in payments collection",
                    "success"
                  );

                  paymentRecordForEmail = subscriptionPaymentRecord;
                } else {
                  logStep(
                    flowId,
                    "INFO",
                    "Payment record already exists for this invoice (email may still be sent by lock)",
                    "success"
                  );
                }

                // Always attempt to send the email for every paid invoice.
                // The lock key (`inv_${paidInvoice.id}`) prevents duplicates on webhook retries.
                await sendPaymentConfirmationEmail(
                  paidInvoiceDb,
                  stripeCustomerIdNormalized,
                  paymentRecordForEmail,
                  flowId,
                  {
                    lockId: `inv_${paidInvoice.id}`,
                    fallbackEmail: paidInvoiceEmail,
                  }
                );
              })(),
              // Add a notification record
              paidInvoiceDb.collection("notifications").insertOne({
                email: paidInvoiceEmail,
                type: "quota_reset",
                message: `Your ${paidInvoicePackageType} package has been renewed and your quotas have been reset.`,
                createdAt: getUTCTimeString(),
                read: false,
                metadata: {
                  package: paidInvoicePackageType,
                  billingType: paidInvoiceBillingType,
                  startDate: paidInvoiceNow.toISOString(),
                  endDate: paidInvoiceEndDate.toISOString(),
                },
              }),
            ]);

            logStep(
              flowId,
              "SERVICE",
              "Successfully updated customer and userPackages",
              "success",
              {
                email: paidInvoiceEmail,
                startDate: paidInvoiceNow.toISOString(),
                endDate: paidInvoiceEndDate.toISOString(),
                package: paidInvoicePackageType,
                billingType: paidInvoiceBillingType,
                notificationAdded: true,
              }
            );

            try {
              const { maybeAwardReferralUpgrade } = await import(
                "@/lib/referral/stripeReferralHook"
              );
              await maybeAwardReferralUpgrade(
                paidInvoiceEmail,
                paidInvoicePackageType,
                paidInvoice.amount_paid ? paidInvoice.amount_paid / 100 : undefined,
                paidInvoiceBillingType === "yearly" ? "annual" : "monthly",
                event.id,
              );
            } catch (referralErr) {
              logStep(
                flowId,
                "ERROR",
                "Referral upgrade reward failed (non-blocking)",
                "failure",
                { error: String(referralErr) },
              );
            }
          } catch (error) {
            logStep(
              flowId,
              "ERROR",
              "Error processing invoice.paid event",
              "failure",
              undefined,
              error
            );
            throw error;
          }
          break;

        case "invoice.payment_failed":
          logStep(
            flowId,
            "SERVICE",
            "Processing invoice.payment_failed event",
            "pending",
            {
              eventId: event.id,
            }
          );
          const failedInvoice = event.data.object as Stripe.Invoice;
          try {
            // Get customer details
            const failedInvoiceCustomer = await stripe.customers.retrieve(
              failedInvoice.customer as string
            );
            let failedInvoiceEmail = null;
            if (
              typeof failedInvoiceCustomer === "object" &&
              !("deleted" in failedInvoiceCustomer)
            ) {
              failedInvoiceEmail = failedInvoiceCustomer.email;
            }
            if (!failedInvoiceEmail && failedInvoice.metadata?.email) {
              failedInvoiceEmail = failedInvoice.metadata.email;
              logStep(
                flowId,
                "INFO",
                "Using email from invoice metadata",
                "success",
                {
                  email: failedInvoiceEmail,
                }
              );
            }
            const normalizedFailedInvoiceEmail =
              typeof failedInvoiceEmail === "string"
                ? failedInvoiceEmail.toLowerCase().trim()
                : "";
            if (!normalizedFailedInvoiceEmail.includes("@")) {
              logStep(
                flowId,
                "ERROR",
                "No valid email found for failed payment",
                "failure",
                {
                  customerData: failedInvoiceCustomer,
                  invoiceId: failedInvoice.id,
                }
              );
              break;
            }
            // Connect to MongoDB
            const failedInvoiceDb = (await connectToDatabase()).db;
            // Update customer record to reflect failed payment
            await failedInvoiceDb.collection("customers").updateOne(
              { email: normalizedFailedInvoiceEmail },
              {
                $set: {
                  paymentStatus: "failed",
                  updatedAt: getUTCTimeString(),
                  isPaid: false,
                },
              }
            );
            // Optionally, add a notification record
            await failedInvoiceDb.collection("notifications").insertOne({
              email: normalizedFailedInvoiceEmail,
              type: "payment_failed",
              message:
                "Your subscription payment failed. Please update your payment method to avoid interruption.",
              createdAt: getUTCTimeString(),
              read: false,
              metadata: {
                invoiceId: failedInvoice.id,
                amountDue: failedInvoice.amount_due / 100,
                currency: failedInvoice.currency,
              },
            });

            const invoiceEmailResult = await sendPaymentFailedEmailForInvoice({
              email: normalizedFailedInvoiceEmail,
              invoiceId: failedInvoice.id,
            });
            if (invoiceEmailResult.skipped) {
              logStep(
                flowId,
                "INFO",
                "Payment failed email already sent (idempotent lock)",
                "skipped",
                { invoiceId: failedInvoice.id },
              );
            } else if (!invoiceEmailResult.success) {
              logEmail(flowId, "Failed to send payment failed email", "failure", {
                error: invoiceEmailResult.error,
                invoiceId: failedInvoice.id,
              });
            } else if (invoiceEmailResult.sentTo) {
              logEmail(flowId, "Payment failed email sent", "success", {
                to: invoiceEmailResult.sentTo,
                invoiceId: failedInvoice.id,
              });
            }

            logStep(flowId, "SERVICE", "Handled failed payment", "success", {
              email: normalizedFailedInvoiceEmail,
            });
          } catch (error) {
            logStep(
              flowId,
              "ERROR",
              "Error processing invoice.payment_failed event",
              "failure",
              undefined,
              error
            );
            throw error;
          }
          break;

        default:
          logStep(
            flowId,
            "WARN",
            `Unhandled event type: ${event.type}`,
            "skipped",
            {
              eventType: event.type,
              eventId: event.id,
            }
          );
          break;
      }

      logStep(flowId, "ROUTE", "Webhook processed successfully", "success");
      endFlow(flowId, "success");
      return new NextResponse(JSON.stringify({ received: true }), {
        status: 200,
        headers: {
          "Content-Type": "application/json",
        },
      });
    } catch (err: any) {
      logStep(
        flowId,
        "ERROR",
        "Error processing webhook",
        "failure",
        {
          error: err.message,
          stack: err.stack,
          type: err.constructor.name,
        },
        err
      );
      endFlow(flowId, "failure");
      return new NextResponse(`Webhook Error: ${err.message}`, { status: 400 });
    }
  } catch (outerErr: any) {
    logStep(
      flowId,
      "ERROR",
      "Unexpected error in webhook handler",
      "failure",
      {
        error: outerErr.message,
        stack: outerErr.stack,
      },
      outerErr
    );
    endFlow(flowId, "failure");
    return new NextResponse(`Webhook Error: ${outerErr.message}`, {
      status: 500,
    });
  }
}
