import { NextRequest, NextResponse } from "next/server";
import {
  PRICING_PLAN_UNAVAILABLE_CODE,
  isPricingPlanAvailable,
} from "@/app/lib/centralizedPricingPlans";
import { connectToDatabase } from "@/lib/mongodb";
import { getStripe } from "@/lib/stripe";
import { serverLogger } from "@/lib/serverLogger";
import { sanitizeAllowedReturnPath } from "@/lib/postLoginReturnUrl";
import { buildCheckoutCancelUrl } from "@/lib/paymentRecoveryUrl";
import {
  PAYMENT_RECOVERY_METADATA_KEY,
  signPaymentRecoveryToken,
} from "@/lib/paymentRecoveryToken";
import { ENTERPRISE_PRICING_CONFIG } from "@/config/enterprise-pricing";
import { parse } from "cookie";

async function persistCheckoutRecoveryMetadata(
  stripe: ReturnType<typeof getStripe>,
  sessionId: string,
  metadata: Record<string, string>,
): Promise<void> {
  try {
    await stripe.checkout.sessions.update(sessionId, {
      metadata: {
        ...metadata,
        [PAYMENT_RECOVERY_METADATA_KEY]: signPaymentRecoveryToken({
          sid: sessionId,
          stage: "checkout",
        }),
      },
    });
  } catch (error: unknown) {
    await serverLogger.warn(
      "Failed to persist checkout payment recovery metadata",
      {
        sessionId,
        error: error instanceof Error ? error.message : String(error),
      },
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const normalizePaidPlan = (
      raw: unknown
    ): "pro" | "business" | "enterprise" | null => {
      const plan = String(raw ?? "").toLowerCase().trim();
      if (plan === "pro" || plan === "business" || plan === "enterprise") {
        return plan;
      }
      return null;
    };

    const getMonthlyPlanPrice = async (
      plan: "pro" | "business" | "enterprise",
    ): Promise<number> => {
      try {
        const { PricingService } = await import("@/lib/pricing.service");
        return await PricingService.getPlanPrice(plan, "monthly");
      } catch {
        if (plan === "pro") return 19;
        if (plan === "business") return 90;
        return ENTERPRISE_PRICING_CONFIG.monthly;
      }
    };
    // Extra generations purchase flow
    if (body.type === "extra-generations") {
      const { email, generations, package: requestedPkg, origin: originBody } =
        body;
      if (!email || typeof email !== "string" || !email.includes("@")) {
        return NextResponse.json(
          { error: "Valid email is required" },
          { status: 400 }
        );
      }
      // Normalize email to lowercase for case-insensitive handling (must match userPackages + webhook)
      const normalizedEmail = email.toLowerCase().trim();

      const originCandidate =
        typeof originBody === "string" && /^https?:\/\//i.test(originBody)
          ? originBody.replace(/\/$/, "")
          : null;
      const headerOrigin = req.headers.get("origin");
      const origin =
        originCandidate ||
        (headerOrigin && /^https?:\/\//i.test(headerOrigin)
          ? headerOrigin.replace(/\/$/, "")
          : null);
      if (!origin) {
        return NextResponse.json(
          { error: "Valid origin is required for checkout redirect URLs." },
          { status: 400 }
        );
      }

      // Connect to database
      const { db } = await connectToDatabase();
      const cookieHeader = req.headers.get("cookie") || "";
      const cookies = parse(cookieHeader);
      const token = cookies.auth_token;
      if (!token) {
        return NextResponse.json(
          { error: "Authentication required." },
          { status: 401 }
        );
      }
      const authUser = await db
        .collection("customers")
        .findOne({ token }, { projection: { email: 1, sessionExpiresAt: 1 } });
      if (!authUser?.email) {
        return NextResponse.json(
          { error: "Authentication required." },
          { status: 401 }
        );
      }
      if (
        authUser.sessionExpiresAt &&
        new Date(authUser.sessionExpiresAt) < new Date()
      ) {
        return NextResponse.json(
          { error: "Session expired. Please log in again." },
          { status: 401 }
        );
      }
      if (String(authUser.email).toLowerCase().trim() !== normalizedEmail) {
        return NextResponse.json(
          { error: "Forbidden: email does not match authenticated user." },
          { status: 403 }
        );
      }
      const parsedGenerations = Number.parseInt(String(generations ?? "0"), 10);
      if (!Number.isFinite(parsedGenerations) || parsedGenerations <= 0) {
        return NextResponse.json(
          { error: "Invalid generations value." },
          { status: 400 }
        );
      }

      const userPackageDoc = await db
        .collection("userPackages")
        .findOne({ email: normalizedEmail }, { projection: { package: 1 } });
      const currentPlan = normalizePaidPlan(userPackageDoc?.package);
      const requestedPlan = normalizePaidPlan(requestedPkg);
      const planForPurchase = currentPlan ?? requestedPlan;
      if (!planForPurchase) {
        return NextResponse.json(
          { error: "Extra generations are only available for paid plans." },
          { status: 403 }
        );
      }
      if (requestedPlan && requestedPlan !== planForPurchase) {
        return NextResponse.json(
          { error: "Plan mismatch for extra generations purchase." },
          { status: 403 }
        );
      }

      const includedCredits =
        planForPurchase === "pro"
          ? 50
          : planForPurchase === "business"
            ? 500
            : 2500;
      const monthlyPlanPrice = await getMonthlyPlanPrice(planForPurchase);
      const amount = Number(
        ((monthlyPlanPrice / includedCredits) * parsedGenerations).toFixed(2),
      );
      if (!Number.isFinite(amount) || amount <= 0) {
        return NextResponse.json(
          { error: "Invalid computed purchase amount." },
          { status: 400 }
        );
      }

      // Check if customer already exists using case-insensitive email match
      let customer = await db
        .collection("customers")
        .findOne({ email: normalizedEmail });

      // If not found with exact match, try case-insensitive regex search
      if (!customer) {
        const emailRegex = new RegExp(
          `^${normalizedEmail.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
          "i"
        );
        customer = await db
          .collection("customers")
          .findOne({ email: emailRegex });
      }

      // If customer found with different case, normalize their email in database
      if (
        customer &&
        customer.email &&
        customer.email.toLowerCase() !== normalizedEmail
      ) {
        await db
          .collection("customers")
          .updateOne(
            { _id: customer._id },
            { $set: { email: normalizedEmail } }
          );
        customer.email = normalizedEmail;
      }

      let stripeCustomerId: string | undefined;
      if (customer && customer.stripeCustomerId) {
        stripeCustomerId = customer.stripeCustomerId;
        try {
          const stripe = getStripe();
          const retrieved = await stripe.customers.retrieve(stripeCustomerId);
          if ((retrieved as { deleted?: boolean })?.deleted === true) {
            throw new Error("Stripe customer was deleted");
          }
        } catch (err: unknown) {
          await serverLogger.warn(
            "Stored Stripe customer invalid for extra generations; creating new",
            {
              email: normalizedEmail,
              reason: err instanceof Error ? err.message : String(err),
            },
            req
          );
          const stripe = getStripe();
          const stripeCustomer = await stripe.customers.create({
            email: normalizedEmail,
            description: `Customer for extra generations`,
          });
          stripeCustomerId = stripeCustomer.id;
          await db.collection("customers").updateOne(
            { email: normalizedEmail },
            {
              $set: {
                email: normalizedEmail,
                stripeCustomerId,
                updatedAt: new Date(),
              },
            }
          );
        }
      } else {
        const stripe = getStripe();
        const stripeCustomer = await stripe.customers.create({
          email: normalizedEmail,
          description: `Customer for extra generations`,
        });
        stripeCustomerId = stripeCustomer.id;
        if (customer) {
          await db.collection("customers").updateOne(
            { email: normalizedEmail },
            {
              $set: {
                email: normalizedEmail,
                stripeCustomerId: stripeCustomerId,
                updatedAt: new Date(),
              },
            }
          );
        } else {
          await db.collection("customers").insertOne({
            email: normalizedEmail,
            stripeCustomerId: stripeCustomerId,
            isVerified: false,
            hasSetPassword: false,
            createdAt: new Date(),
            updatedAt: new Date(),
            status: "Deactive",
          });
        }
      }
      // Create a one-time payment session for extra generations
      const stripe = getStripe();
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ["card"],
        customer: stripeCustomerId,
        line_items: [
          {
            price_data: {
              currency: "usd",
              product_data: {
                name: `Extra AI Code Generations (${planForPurchase})`,
                description: `Buy ${parsedGenerations} extra generations for ${planForPurchase} package`,
              },
              tax_behavior: "exclusive",
              unit_amount: Math.round(Number(amount) * 100),
            },
            quantity: 1,
          },
        ],
        mode: "payment",
        success_url: `${origin}/payment/success?session_id={CHECKOUT_SESSION_ID}&email=${encodeURIComponent(normalizedEmail)}&generations=${parsedGenerations}&package=${planForPurchase}&amount=${amount}&from=${encodeURIComponent("/app")}`,
        // Stripe replaces literal {CHECKOUT_SESSION_ID} on cancel/back (see buildCheckoutCancelUrl).
        cancel_url: buildCheckoutCancelUrl(origin, {
          type: "extra-generations",
          email: normalizedEmail,
          package: String(planForPurchase),
          amount: String(amount),
          generations: String(parsedGenerations),
          from: "/app",
        }),
        metadata: {
          email: normalizedEmail,
          generations: parsedGenerations.toString(),
          package: planForPurchase,
          amount: amount.toFixed(2),
          type: "extra-generations",
        },
      });

      await persistCheckoutRecoveryMetadata(
        stripe,
        session.id,
        session.metadata as Record<string, string>,
      );

      // Persist a pending transaction entry for admin audit + reliable state transitions.
      const nowIso = new Date().toISOString();
      await db
        .collection("creditPurchaseTransactions")
        .createIndex({ checkoutSessionId: 1 }, { unique: true });
      await db.collection("creditPurchaseTransactions").updateOne(
        { checkoutSessionId: session.id },
        {
          $setOnInsert: {
            email: normalizedEmail,
            package: planForPurchase,
            creditsPurchased: parsedGenerations,
            amount,
            currency: "usd",
            provider: "stripe",
            checkoutSessionId: session.id,
            transactionRef: session.id,
            status: "pending",
            createdAt: nowIso,
          },
          $set: {
            updatedAt: nowIso,
          },
        },
        { upsert: true }
      );

      return NextResponse.json({
        id: session.id,
        url: session.url,
        customer: stripeCustomerId,
      });
    }
    const {
      productName,
      origin,
      email,
      plan: planFromBody,
      billing: billingFromBody,
      returnPath: returnPathFromBody,
    }: {
      productName: string;
      origin: string;
      email: string;
      plan?: string;
      billing?: string;
      returnPath?: string;
    } = body;

    const checkoutReturnPath = sanitizeAllowedReturnPath(returnPathFromBody);

    // Validate email
    if (!email || typeof email !== "string" || !email.includes("@")) {
      return NextResponse.json(
        { error: "Valid email is required" },
        { status: 400 }
      );
    }

    // Normalize email to lowercase for case-insensitive handling
    const normalizedEmail = email.toLowerCase().trim();

    // Connect to database
    const { db } = await connectToDatabase();
    // Require an authenticated session and ensure users can only checkout for themselves.
    const cookieHeader = req.headers.get("cookie") || "";
    const cookies = parse(cookieHeader);
    const token = cookies.auth_token;
    if (!token) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      );
    }
    const authUser = await db
      .collection("customers")
      .findOne({ token }, { projection: { email: 1, sessionExpiresAt: 1 } });
    if (!authUser?.email) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      );
    }
    if (
      authUser.sessionExpiresAt &&
      new Date(authUser.sessionExpiresAt) < new Date()
    ) {
      return NextResponse.json(
        { error: "Session expired. Please log in again." },
        { status: 401 }
      );
    }
    if (String(authUser.email).toLowerCase().trim() !== normalizedEmail) {
      return NextResponse.json(
        { error: "Forbidden: email does not match authenticated user." },
        { status: 403 }
      );
    }

    const packageType = normalizePaidPlan(planFromBody);
    if (!packageType) {
      return NextResponse.json(
        { error: "Valid paid plan is required." },
        { status: 400 }
      );
    }
    if (!isPricingPlanAvailable(packageType)) {
      return NextResponse.json(
        {
          error: "This plan is not available for purchase.",
          code: PRICING_PLAN_UNAVAILABLE_CODE,
        },
        { status: 403 },
      );
    }
    const billingLower =
      typeof billingFromBody === "string"
        ? billingFromBody.toLowerCase()
        : "";
    const isYearly = billingLower === "yearly";

    // Fetch pricing from backend / tier-plan via PricingService (centralized source)
    let productPrice = 0;
    try {
      const { PricingService } = await import("@/lib/pricing.service");
      productPrice = await PricingService.getPlanPrice(
        packageType,
        isYearly ? "yearly" : "monthly",
      );
    } catch (error) {
      await serverLogger.error(
        "Error fetching pricing from MongoDB",
        error instanceof Error ? error : new Error(String(error)),
        { packageType, isYearly },
        req
      );
      // Fallback to default prices
      if (packageType === "pro") {
        productPrice = isYearly ? 183 : 19;
      } else if (packageType === "business") {
        productPrice = isYearly ? 864 : 90;
      } else {
        productPrice = isYearly
          ? ENTERPRISE_PRICING_CONFIG.yearly
          : ENTERPRISE_PRICING_CONFIG.monthly;
      }
    }

    // Check if customer already exists using case-insensitive email match
    let customer = await db
      .collection("customers")
      .findOne({ email: normalizedEmail });

    // If not found with exact match, try case-insensitive regex search
    if (!customer) {
      const emailRegex = new RegExp(
        `^${normalizedEmail.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
        "i"
      );
      customer = await db
        .collection("customers")
        .findOne({ email: emailRegex });
    }

    // If customer found with different case, normalize their email in database
    if (
      customer &&
      customer.email &&
      customer.email.toLowerCase() !== normalizedEmail
    ) {
      await db
        .collection("customers")
        .updateOne({ _id: customer._id }, { $set: { email: normalizedEmail } });
      customer.email = normalizedEmail;
    }

    let stripeCustomerId;

    if (customer && customer.stripeCustomerId) {
      // Use existing Stripe customer if it still exists in current Stripe account/mode
      stripeCustomerId = customer.stripeCustomerId;
      try {
        const stripe = getStripe();
        const retrieved = await stripe.customers.retrieve(stripeCustomerId);
        // If the customer is deleted or not found, create a fresh one
        if ((retrieved as any)?.deleted === true) {
          throw new Error("Stripe customer was deleted");
        }
        } catch (err: any) {
        await serverLogger.warn(
          "Stored Stripe customer not found; creating a new one for email",
          { email, reason: err?.message },
          req
        );
        const stripe = getStripe();
        const stripeCustomer = await stripe.customers.create({
          email: email, // Use original email for Stripe
          description: `Customer for ${productName}`,
        });
        stripeCustomerId = stripeCustomer.id;
        await db.collection("customers").updateOne(
          { email: normalizedEmail },
          {
            $set: {
              email: normalizedEmail,
              stripeCustomerId: stripeCustomerId,
              updatedAt: new Date(),
            },
          }
        );
        }
    } else {
      // Create a new Stripe customer
      const stripe = getStripe();
      const stripeCustomer = await stripe.customers.create({
        email: email, // Use original email for Stripe
        description: `Customer for ${productName}`,
      });
      stripeCustomerId = stripeCustomer.id;

      if (customer) {
        // Update existing customer with Stripe ID and normalized email
        await db.collection("customers").updateOne(
          { email: normalizedEmail },
          {
            $set: {
              email: normalizedEmail,
              stripeCustomerId: stripeCustomerId,
              updatedAt: new Date(),
            },
          }
        );
      } else {
        // Create a new customer record with payment intent using normalized email
        await db.collection("customers").insertOne({
          email: normalizedEmail,
          stripeCustomerId: stripeCustomerId,
          isVerified: false,
          hasSetPassword: false, // Flag to indicate password needs to be set
          createdAt: new Date(),
          updatedAt: new Date(),
          status: "Deactive", // Set as Deactive until user creates account
        });
      }
    }

    const productTotal = productPrice;

    // Log before creating session (including pricing info for debugging)
    // Create a checkout session
    let session;
    // Determine whether we have a valid Stripe customer to attach
    let hasValidStripeCustomer = false;
    try {
      if (stripeCustomerId) {
        const stripe = getStripe();
        const retrieved = await stripe.customers.retrieve(stripeCustomerId);
        hasValidStripeCustomer = (retrieved as any)?.deleted !== true;
      }
    } catch {
      hasValidStripeCustomer = false;
    }
    // Create a new subscription checkout session.
    // Existing subscriptions are not canceled here; lifecycle is managed by explicit
    // cancel flows and provider webhooks after successful payment.
    const stripe = getStripe();
    session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: productName,
            },
            tax_behavior: "exclusive",
            unit_amount: Math.round(Number(productTotal) * 100),
            recurring: { interval: isYearly ? "year" : "month" },
          },
          quantity: 1,
        },
      ],
      mode: "subscription",
      ...(hasValidStripeCustomer
        ? { customer: stripeCustomerId }
        : { customer_email: email }),
      metadata: {
        package: packageType,
        billing: isYearly ? "yearly" : "monthly",
        email: email,
        requiresRegistration:
          customer && customer.password ? "false" : "true",
        ...(checkoutReturnPath ? { returnPath: checkoutReturnPath } : {}),
      },
      subscription_data: {
        metadata: {
          package: packageType,
          billing: isYearly ? "yearly" : "monthly",
          email: email,
          requiresRegistration:
            customer && customer.password ? "false" : "true",
          ...(checkoutReturnPath ? { returnPath: checkoutReturnPath } : {}),
        },
      },
      success_url: `${origin}/payment/success?session_id={CHECKOUT_SESSION_ID}&plan=${encodeURIComponent(String(packageType))}&billing=${encodeURIComponent(String(isYearly ? "yearly" : "monthly"))}&email=${encodeURIComponent(email)}&from=${encodeURIComponent("/pricing")}`,
      // Stripe replaces literal {CHECKOUT_SESSION_ID} on cancel/back (see buildCheckoutCancelUrl).
      cancel_url: buildCheckoutCancelUrl(origin, {
        type: "subscription",
        plan: String(packageType),
        billing: isYearly ? "yearly" : "monthly",
        email,
        from: "/pricing",
      }),
    });

    await persistCheckoutRecoveryMetadata(
      stripe,
      session.id,
      session.metadata as Record<string, string>,
    );

    // Return session and customer information
    return NextResponse.json({
      id: session.id,
      url: session.url,
      customer: stripeCustomerId,
    });
  } catch (error) {
    await serverLogger.error(
      "Checkout session error",
      error instanceof Error ? error : new Error(String(error)),
      {},
      req
    );
    return NextResponse.json(
      {
        error:
          (error as any)?.message ||
          "Failed to create checkout session. Please try again.",
      },
      { status: 500 }
    );
  }
}
