import { NextRequest, NextResponse, after } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getStripe } from "@/lib/stripe";
import Stripe from "stripe";
import { EmailService } from "@/lib/emailService";
import { subscriptionCancellationEmailTemplate } from "@/backend/templates/SubscriptionCancellationEmail";
import { RESEND_FROM_EMAIL } from "@/lib/paymentConfirmationEmail";
import { parse } from "cookie";

function getUTCTimeString() {
  return new Date().toISOString();
}

async function sendSubscriptionCancellationEmail(
  email: string,
  firstName: string,
  planName: string,
  endDate: string
) {
  if (!process.env.RESEND_API_KEY) {
    return;
  }

  const html = subscriptionCancellationEmailTemplate({
    firstName,
    planName,
    endDate,
    reSubscribeUrl: "https://pinegen.ai/pricing",
    unsubscribeUrl: `https://pinegen.ai/email-unsubscribe?email=${encodeURIComponent(
      email
    )}&auto=1`,
  });

  await EmailService.sendEmail({
    from: RESEND_FROM_EMAIL,
    to: email,
    subject: "Subscription Cancelled - PineGen AI",
    html,
  });
}

export async function GET() {
  return NextResponse.json(
    {
      ok: true,
      route: "/api/subscription/cancel",
      message: "Use POST to cancel a subscription.",
    },
    { status: 200 }
  );
}

export async function POST(request: NextRequest) {
  try {
    // Initialize Stripe at runtime (not build time)
    const stripe = getStripe();

    const { email } = await request.json();
    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }
    const normalizedEmail = String(email).toLowerCase().trim();

    const { db } = await connectToDatabase();
    const cookieHeader = request.headers.get("cookie") || "";
    const cookies = parse(cookieHeader);
    const token = cookies.auth_token;
    if (!token) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    const authCustomer = await db
      .collection("customers")
      .findOne({ token }, { projection: { email: 1, sessionExpiresAt: 1 } });
    if (!authCustomer?.email) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (
      authCustomer.sessionExpiresAt &&
      new Date(authCustomer.sessionExpiresAt) < new Date()
    ) {
      return NextResponse.json(
        { error: "Session expired. Please log in again." },
        { status: 401 }
      );
    }
    if (String(authCustomer.email).toLowerCase().trim() !== normalizedEmail) {
      return NextResponse.json(
        { error: "Forbidden: email does not match authenticated user." },
        { status: 403 }
      );
    }

    const customerRecord = await db.collection("customers").findOne({ email: normalizedEmail });
    const firstName =
      customerRecord?.firstName ||
      customerRecord?.name?.split(" ")[0] ||
      normalizedEmail.split("@")[0];

    // First, try to get subscriptionId from userPackages
    const userPackage = await db.collection("userPackages").findOne({ email: normalizedEmail });
    let subscriptionId = userPackage?.subscriptionId;
    const paddleSubscriptionId =
      userPackage?.paddleSubscriptionId || customerRecord?.paddleSubscriptionId;
    const paymentProvider =
      customerRecord?.paymentProvider || (paddleSubscriptionId ? "paddle" : "stripe");

    // Fallback to customers collection if not found in userPackages
    if (!subscriptionId) {
      const customer = await db.collection("customers").findOne({ email: normalizedEmail });
      subscriptionId = customer?.subscriptionId;
    }

    if (paymentProvider === "paddle" && !subscriptionId) {
      const periodEndFromDb =
        userPackage?.nextBillDate || customerRecord?.packageEndDate || null;

      const customerUpdate: any = {
        subscriptionStatus: "active",
        cancelAtPeriodEnd: true,
        updatedAt: getUTCTimeString(),
      };

      const packageUpdate: any = {
        subscriptionCanceled: false,
        cancelAtPeriodEnd: true,
        lastUpdated: getUTCTimeString(),
      };

      if (periodEndFromDb) {
        packageUpdate.nextBillDate = periodEndFromDb;
      }

      await db.collection("customers").updateOne({ email: normalizedEmail }, { $set: customerUpdate });
      await db.collection("userPackages").updateOne({ email: normalizedEmail }, { $set: packageUpdate });

      // Best effort cancel at provider level when paddle subscription id is available.
      if (paddleSubscriptionId && process.env.PADDLE_API_KEY) {
        try {
          await fetch(
            `https://api.paddle.com/subscriptions/${encodeURIComponent(paddleSubscriptionId)}`,
            {
              method: "PATCH",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${process.env.PADDLE_API_KEY}`,
              },
              body: JSON.stringify({ scheduled_change: { action: "cancel" } }),
            }
          );
        } catch {
          // DB is source of truth for in-app access; webhook will reconcile provider state.
        }
      }

      const planName = (
        userPackage?.package ||
        customerRecord?.package ||
        "Pro"
      ).toString();
      const normalizedPlanName = `${planName.charAt(0).toUpperCase()}${planName.slice(1)}`;
      const endDate = (periodEndFromDb ? new Date(periodEndFromDb) : new Date()).toLocaleDateString(
        "en-US",
        {
          year: "numeric",
          month: "long",
          day: "numeric",
        }
      );

      after(async () => {
        await sendSubscriptionCancellationEmail(normalizedEmail, firstName, normalizedPlanName, endDate);
      });

      return NextResponse.json({
        success: true,
        message:
          "Subscription cancellation is scheduled. Your access will continue until the end of your current billing period.",
      });
    }

    if (!subscriptionId) {
      // Production fallback: if DB missed the subscriptionId, fetch it from Stripe.
      const stripeCustomerId =
        customerRecord?.stripeCustomerId ||
        (await db.collection("customers").findOne({ email: normalizedEmail }))?.stripeCustomerId;
      if (stripeCustomerId) {
        try {
          const subs = await stripe.subscriptions.list({
            customer: stripeCustomerId,
            status: "active",
            limit: 1,
          });
          if (subs.data.length > 0) {
            subscriptionId = subs.data[0].id;
            // Persist for future cancels/UI
            await db.collection("customers").updateOne(
              { email: normalizedEmail },
              { $set: { subscriptionId, subscriptionStatus: "active" } }
            );
            await db.collection("userPackages").updateOne(
              { email: normalizedEmail },
              { $set: { subscriptionId, subscriptionCanceled: false } },
              { upsert: true }
            );
          }
        } catch {
          // ignore and return below
        }
      }
      if (!subscriptionId) {
        return NextResponse.json(
          { error: "No active subscription found." },
          { status: 404 }
        );
      }
    }

    // Idempotency: if already scheduled for cancellation, don't re-send email
    if (userPackage?.cancelAtPeriodEnd === true) {
      return NextResponse.json({
        success: true,
        alreadyScheduled: true,
        message:
          "Subscription cancellation is already scheduled. Your access will continue until the end of the current billing period.",
      });
    }

    // Cancel the Stripe subscription using the exact cancel endpoint (like delete account)
    let periodEndDate: Date | null = null;
    try {
      // Check if subscription exists and get its status
      const subscription = (await stripe.subscriptions.retrieve(
        subscriptionId
      )) as Stripe.Subscription;

      // Store period end date for later use
      periodEndDate = subscription["current_period_end"]
        ? new Date(subscription["current_period_end"] * 1000)
        : null;

      // If already canceled or scheduled for cancellation, just update database
      if (
        subscription.status === "canceled" ||
        subscription.cancel_at_period_end
      ) {
        // If already canceled, check if period has ended
        if (subscription.status === "canceled") {
          const now = new Date();
          const periodEnd = subscription["current_period_end"]
            ? new Date(subscription["current_period_end"] * 1000)
            : null;
          const isPeriodEnded = periodEnd && now > periodEnd;

          if (isPeriodEnded) {
            // Period has ended, downgrade immediately
            const currentPackage =
              userPackage?.package ||
              (await db.collection("customers").findOne({ email: normalizedEmail }))?.package;
            const shouldDowngrade =
              currentPackage === "pro" ||
              currentPackage === "business" ||
              currentPackage === "enterprise";

            if (shouldDowngrade) {
              await db.collection("customers").updateOne(
                { email: normalizedEmail },
                {
                  $set: {
                    subscriptionStatus: "canceled",
                    subscriptionId: null,
                    package: "hobby",
                    updatedAt: getUTCTimeString(),
                  },
                }
              );

              await db.collection("userPackages").updateOne(
                { email: normalizedEmail },
                {
                  $set: {
                    subscriptionId: null,
                    subscriptionCanceled: true,
                    cancelAtPeriodEnd: false,
                    package: "hobby",
                    billingType: null,
                    activatedDate: null,
                    nextBillDate: null,
                    nextQuotaResetDate: null,
                    numberOfThreads: Math.min(
                      userPackage?.numberOfThreads || 0,
                      1
                    ),
                    numberOfAICodeGenerations: Math.min(
                      userPackage?.numberOfAICodeGenerations || 0,
                      5
                    ),
                    lastUpdated: getUTCTimeString(),
                  },
                }
              );
            } else {
              await db.collection("customers").updateOne(
                { email: normalizedEmail },
                {
                  $set: {
                    subscriptionStatus: "canceled",
                    subscriptionId: null,
                    updatedAt: getUTCTimeString(),
                  },
                }
              );

              await db.collection("userPackages").updateOne(
                { email: normalizedEmail },
                {
                  $set: {
                    subscriptionId: null,
                    subscriptionCanceled: true,
                    cancelAtPeriodEnd: false,
                    lastUpdated: getUTCTimeString(),
                  },
                }
              );
            }
          } else {
            // Period hasn't ended yet, keep subscription active until period end
            await db.collection("customers").updateOne(
              { email: normalizedEmail },
              {
                $set: {
                  subscriptionStatus: "active",
                  cancelAtPeriodEnd: true,
                  updatedAt: getUTCTimeString(),
                },
              }
            );

            const cancelUpdate: any = {
              subscriptionCanceled: false,
              cancelAtPeriodEnd: true,
              lastUpdated: getUTCTimeString(),
            };
            // Set nextBillDate to period end if available
            if (periodEnd) {
              cancelUpdate.nextBillDate = periodEnd.toISOString();
            }

            await db.collection("userPackages").updateOne(
              { email: normalizedEmail },
              {
                $set: cancelUpdate,
              }
            );
          }
        } else {
          // Already scheduled for cancellation at period end
          await db.collection("customers").updateOne(
            { email: normalizedEmail },
            {
              $set: {
                subscriptionStatus: "active",
                cancelAtPeriodEnd: true,
                updatedAt: getUTCTimeString(),
              },
            }
          );

          const scheduledUpdate: any = {
            subscriptionCanceled: false,
            cancelAtPeriodEnd: true,
            lastUpdated: getUTCTimeString(),
          };
          // Set nextBillDate to period end if available
          if (periodEndDate) {
            scheduledUpdate.nextBillDate = periodEndDate.toISOString();
          }

          await db.collection("userPackages").updateOne(
            { email: normalizedEmail },
            {
              $set: scheduledUpdate,
            }
          );
        }

        return NextResponse.json({
          success: true,
          message:
            subscription.status === "canceled"
              ? "Subscription is already canceled."
              : "Subscription is already scheduled for cancellation at period end.",
        });
      }

      // Schedule cancellation at period end instead of immediate cancellation
      await stripe.subscriptions.update(subscriptionId, {
        cancel_at_period_end: true,
      });
      // Scheduled cancellation for Stripe subscription
    } catch (stripeError: any) {
      console.error(
        `[SERVER] Failed to cancel subscription ${subscriptionId}:`,
        stripeError.message
      );

      // If subscription doesn't exist or is already canceled, still update database
      if (
        stripeError.code === "resource_missing" ||
        stripeError.message?.includes("canceled")
      ) {
        // Subscription may already be canceled, updating database only
        // Try to get period end date from a fresh retrieval if possible
        try {
          const fallbackSubscription = (await stripe.subscriptions.retrieve(
            subscriptionId
          )) as Stripe.Subscription;
          periodEndDate = fallbackSubscription["current_period_end"]
            ? new Date(fallbackSubscription["current_period_end"] * 1000)
            : null;
        } catch (err) {
          // Ignore error, periodEndDate will remain null
        }
      } else {
        // For other errors, return error
        return NextResponse.json(
          {
            error: `Failed to cancel subscription: ${stripeError.message}`,
          },
          { status: 500 }
        );
      }
    }

    // Update database to schedule cancellation at period end
    // Keep subscription active until period ends - do NOT downgrade immediately
    const customerUpdate: any = {
      subscriptionStatus: "active", // Keep as active until period ends
      cancelAtPeriodEnd: true, // Flag that cancellation is scheduled
      updatedAt: getUTCTimeString(),
    };

    await db
      .collection("customers")
      .updateOne({ email: normalizedEmail }, { $set: customerUpdate });

    // Update userPackages collection - keep current package until period ends
    const packageUpdate: any = {
      subscriptionCanceled: false, // Not canceled yet, just scheduled
      cancelAtPeriodEnd: true, // Flag that cancellation is scheduled
      lastUpdated: getUTCTimeString(),
    };

    // Store period end date for reference
    if (periodEndDate) {
      packageUpdate.nextBillDate = periodEndDate.toISOString();
    }

    await db
      .collection("userPackages")
      .updateOne({ email: normalizedEmail }, { $set: packageUpdate });

    const planName = (
      userPackage?.package ||
      customerRecord?.package ||
      "Pro"
    ).toString();
    const normalizedPlanName = `${planName.charAt(0).toUpperCase()}${planName.slice(1)}`;
    const endDate = periodEndDate
      ? periodEndDate.toLocaleDateString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
        })
      : new Date().toLocaleDateString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
        });

    after(async () => {
      await sendSubscriptionCancellationEmail(normalizedEmail, firstName, normalizedPlanName, endDate);
    });

    return NextResponse.json({
      success: true,
      message:
        "Subscription has been canceled successfully. Your access will continue until the end of the current billing period.",
    });
  } catch (error: any) {
    console.error("Cancel subscription error:", error);
    return NextResponse.json(
      {
        error:
          error.message ||
          "Failed to cancel subscription. Please try again or contact support.",
      },
      { status: 500 }
    );
  }
}
