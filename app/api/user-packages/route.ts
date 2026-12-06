//user-packages API route to manage user packages, thread limits, and AI code generation quotas

import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { parse } from "cookie";
import { serverLogger } from "@/lib/serverLogger";
import { getStripe } from "@/lib/stripe";

const THREAD_LIMITS: Record<string, number> = {
  hobby: 1,
  pro: 5,
  business: 20,
};

async function requireAuthenticatedEmail(req: NextRequest): Promise<string | null> {
  const cookieHeader = req.headers.get("cookie") || "";
  const cookies = parse(cookieHeader);
  const token = cookies.auth_token;
  if (!token) return null;
  const { db } = await connectToDatabase();
  const user = await db
    .collection("customers")
    .findOne({ token }, { projection: { email: 1, sessionExpiresAt: 1 } });
  if (!user?.email) return null;
  if (user.sessionExpiresAt && new Date(user.sessionExpiresAt) < new Date()) {
    return null;
  }
  return String(user.email).toLowerCase().trim();
}

export async function POST(req: NextRequest) {
  const authEmail = await requireAuthenticatedEmail(req);
  if (!authEmail) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  const { email } = await req.json();
  if (!email) {
    return NextResponse.json({ error: "Email is required" }, { status: 400 });
  }
  const normalizedEmail = String(email).toLowerCase().trim();
  if (normalizedEmail !== authEmail) {
    return NextResponse.json(
      { error: "Forbidden: email does not match authenticated user." },
      { status: 403 }
    );
  }
  const { db } = await connectToDatabase();
  let userPackage = await db.collection("userPackages").findOne({ email: normalizedEmail });
  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${now.getMonth() + 1}`;
  if (!userPackage) {
    userPackage = {
      package: "hobby",
      numberOfThreads: 0,
      numberOfAICodeGenerations: 0,
      extraAICodeGenerations: 0,
      extraAICodeGenerationsSpent: 0,
    };
    await db.collection("userPackages").insertOne({
      email: normalizedEmail,
      package: "hobby",
      numberOfThreads: 0,
      numberOfLogins: 0,
      numberOfAICodeGenerations: 0,
      promptInputs: [],
      lastPromptAt: null,
      extraAICodeGenerations: 0,
      extraAICodeGenerationsSpent: 0,
    });
  }

  // Production safety: merge subscription flags from customers (source of truth)
  // so UI doesn't get stuck showing "canceled" after an upgrade/repurchase.
  const customer = await db.collection("customers").findOne({ email: normalizedEmail });
  if (customer) {
    const merged: any = { ...userPackage };
    if (!merged.subscriptionId && customer.subscriptionId) {
      merged.subscriptionId = customer.subscriptionId;
    }
    if (typeof customer.cancelAtPeriodEnd === "boolean") {
      merged.cancelAtPeriodEnd = customer.cancelAtPeriodEnd;
    }
    if (typeof customer.subscriptionStatus === "string") {
      merged.subscriptionStatus = customer.subscriptionStatus;
    }
    userPackage = merged;
  }
  const packageType = userPackage.package || "hobby";
  const threadLimit =
    {
      hobby: 1,
      pro: 5,
      business: 20,
      enterprise: Number.MAX_SAFE_INTEGER,
      test: Number.MAX_SAFE_INTEGER,
    }[
      packageType
    ] ?? 1;
  const aiCodeGenLimit =
    {
      hobby: 5,
      pro: 50,
      business: 500,
      enterprise: 2500,
      test: Number.MAX_SAFE_INTEGER,
    }[
      packageType
    ] || 5;
  let currentThreads = userPackage.numberOfThreads || 0;
  let currentCodeGen = userPackage.numberOfAICodeGenerations || 0;
  const extraAICodeGenerations = userPackage.extraAICodeGenerations || 0;
  // Reset monthly for pro/business if month changed
  // if ((packageType === 'pro' || packageType === 'business') && userPackage.aiCodeGenMonth !== currentMonth) {
  //   await db.collection('userPackages').updateOne(
  //     { email },
  //     { $set: { numberOfAICodeGenerations: 0, aiCodeGenMonth: currentMonth, extraAICodeGenerations: 0 } }
  //   );
  //   currentCodeGen = 0;
  // }
  // Check if subscription has expired and downgrade to hobby if needed
  if (
    (packageType === "pro" ||
      packageType === "business" ||
      packageType === "enterprise") &&
    userPackage?.activatedDate
  ) {
    const activated = new Date(userPackage.activatedDate);
    const billingType = userPackage.billingType || "monthly";
    const nextBilling = userPackage.nextBillDate
      ? new Date(userPackage.nextBillDate)
      : new Date(activated);
    if (!userPackage.nextBillDate) {
      if (billingType === "yearly") {
        nextBilling.setFullYear(nextBilling.getFullYear() + 1);
      } else {
        nextBilling.setMonth(nextBilling.getMonth() + 1);
      }
    }

    // Check if subscription is scheduled for cancellation (cancelAtPeriodEnd)
    const isScheduledForCancellation = userPackage.cancelAtPeriodEnd === true;

    // If subscription period has ended and (subscription is canceled OR scheduled for cancellation), downgrade to hobby
    const shouldDowngrade =
      now >= nextBilling &&
      (userPackage.subscriptionCanceled || isScheduledForCancellation);

    if (shouldDowngrade) {
      console.error(
        `[SERVER] Auto-downgrading user ${email} from ${packageType} to hobby - subscription expired (canceled: ${userPackage.subscriptionCanceled}, cancelAtPeriodEnd: ${isScheduledForCancellation}, no subscriptionId: ${!userPackage.subscriptionId})`
      );

      // Downgrade to hobby
      await db.collection("userPackages").updateOne(
        { email: normalizedEmail },
        {
          $set: {
            package: "hobby",
            billingType: null,
            activatedDate: null,
            nextBillDate: null,
            nextQuotaResetDate: null,
            subscriptionId: null,
            subscriptionCanceled: true,
            cancelAtPeriodEnd: false,
            // Reset usage limits to hobby limits
            numberOfThreads: Math.min(currentThreads, 1),
            numberOfAICodeGenerations: Math.min(currentCodeGen, 5),
            lastUpdated: new Date().toISOString(),
          },
        }
      );

      // Also update customers collection
      await db.collection("customers").updateOne(
        { email: normalizedEmail },
        {
          $set: {
            package: "hobby",
            subscriptionStatus: "canceled",
            subscriptionId: null,
            cancelAtPeriodEnd: false,
            updatedAt: new Date().toISOString(),
          },
        }
      );

      // Return error to inform user they've been downgraded
      return NextResponse.json(
        {
          error:
            "Your subscription has expired and you have been downgraded to the Basic plan. Please upgrade to continue with Pro or Business features.",
        },
        { status: 403 }
      );
    } else if (now >= nextBilling && !isScheduledForCancellation) {
      // Subscription expired but not canceled/scheduled yet - just block access
      return NextResponse.json(
        {
          error:
            "Your subscription has expired. Please renew your plan to continue using AI code generation.",
        },
        { status: 403 }
      );
    } else if (isScheduledForCancellation && now < nextBilling) {
      // Subscription is scheduled for cancellation but period hasn't ended yet
      // User should still have access until period ends - allow access
    }
  }

  // --- Yearly plan: Monthly quota reset on first use in new month ---
  if (userPackage.billingType === "yearly" && userPackage.activatedDate) {
    const now = new Date();
    const activatedDate = new Date(userPackage.activatedDate);
    const lastQuotaResetDate = userPackage.lastQuotaResetDate
      ? new Date(userPackage.lastQuotaResetDate)
      : activatedDate;
    // Calculate the start of the current quota window
    let quotaWindowStart = new Date(activatedDate);
    let iterations = 0;
    const MAX_ITERATIONS = 120; // 10 years max (120 months)
    while (quotaWindowStart <= now && iterations < MAX_ITERATIONS) {
      quotaWindowStart.setUTCMonth(quotaWindowStart.getUTCMonth() + 1);
      iterations++;
    }
    if (iterations >= MAX_ITERATIONS) {
      // Note: This route doesn't have flowId yet, so we'll use serverLogger for now
      // TODO: Migrate this route to use flow logging
      await serverLogger.warn(
        "Quota window calculation exceeded max iterations, using current date",
        {
          module: "user-packages",
          email: normalizedEmail,
          iterations,
        }
      );
      quotaWindowStart = new Date(now);
    } else {
      quotaWindowStart.setUTCMonth(quotaWindowStart.getUTCMonth() - 1);
    }
    // If last reset was before the current window, reset quotas
    if (lastQuotaResetDate < quotaWindowStart) {
      await db.collection("userPackages").updateOne(
        { email: normalizedEmail },
        {
          $set: {
            numberOfAICodeGenerations: 0,
            numberOfThreads: 1,
            numberOfLogins: 0,
            extraAICodeGenerations: 0,
            extraAICodeGenerationsSpent: 0,
            lastQuotaResetDate: quotaWindowStart.toISOString(),
          },
        }
      );
      // Add notification for quota reset
      await db.collection("notifications").insertOne({
        email: normalizedEmail,
        type: "quota_reset",
        message: "Your monthly quota has been reset for your yearly plan.",
        createdAt: new Date().toISOString(),
        read: false,
        metadata: {
          package: userPackage.package,
          billingType: userPackage.billingType,
          resetDate: quotaWindowStart.toISOString(),
        },
      });
      // if (generatedCode && generatedCode.trim() !== '') {
      //   const update = { $inc: { numberOfAICodeGenerations: 1 } };
      //   if (promptInput && generatedCode) {
      //     update['$push'] = { promptInputs: { prompt: promptInput, generatedCode, createdAt: now } };
      //     update['$set'] = { lastPromptAt: now };
      //   }
      //   await db.collection('userPackages').updateOne(
      //     { email },
      //     update
      //   );
      // }
      return NextResponse.json({ success: true, usedExtra: false });
    }
  }

  // 1. Check AI code generation limit (base + extra)
  if (
    packageType !== "test" &&
    currentCodeGen >= aiCodeGenLimit &&
    extraAICodeGenerations === 0
  ) {
    if (packageType === "hobby") {
      return NextResponse.json(
        {
          error:
            "AI code generation limit reached for your Basic package. Please upgrade to Pro or Business to continue.",
        },
        { status: 403 }
      );
    } else {
      return NextResponse.json(
        {
          error:
            "Monthly AI code generation limit reached. Please wait for your next billing cycle or get extra code generations.",
        },
        { status: 403 }
      );
    }
  }

  // 2. Check thread limit (client shows UpgradePlanModal with role-based copy; no long message here)
  if (packageType !== "test" && currentThreads >= threadLimit) {
    return NextResponse.json(
      {
        error: "thread_limit_reached",
        threadLimitReached: true,
        packageType,
      },
      { status: 403 }
    );
  }

  await db
    .collection("userPackages")
    .updateOne({ email: normalizedEmail }, { $inc: { numberOfThreads: 1 } });
  return NextResponse.json({ success: true });
}

export async function GET(req: NextRequest) {
  const authEmail = await requireAuthenticatedEmail(req);
  if (!authEmail) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  const email = req.nextUrl.searchParams.get("email");
  if (!email) {
    return NextResponse.json({ error: "Email is required" }, { status: 400 });
  }
  const normalizedEmail = String(email).toLowerCase().trim();
  if (normalizedEmail !== authEmail) {
    return NextResponse.json(
      { error: "Forbidden: email does not match authenticated user." },
      { status: 403 }
    );
  }
  const { db } = await connectToDatabase();
  const userPackage = await db.collection("userPackages").findOne({ email: normalizedEmail });
  if (!userPackage) {
    return NextResponse.json(
      { error: "User package not found" },
      { status: 404 }
    );
  }
  // Calculate total AI code gen limit (base + extra)
  const baseLimit =
    {
      hobby: 5,
      pro: 50,
      business: 500,
      enterprise: 2500,
      test: Number.MAX_SAFE_INTEGER,
    }[
      userPackage.package
    ] || 5;
  const extraRaw = userPackage.extraAICodeGenerations || 0;
  const extraSpentRaw = userPackage.extraAICodeGenerationsSpent || 0;
  const totalExtraCreditsPurchased =
    userPackage.totalExtraCreditsPurchased || 0;
  // Repair legacy/inconsistent rows where remaining/spent extra-credit fields
  // drifted during earlier buggy flows. We infer spent from:
  // 1. purchase ledger math: total purchased - remaining
  // 2. over-base usage: used credits above the plan's monthly base limit
  // 3. successful generation history in the current quota window
  const promptInputs = Array.isArray(userPackage.promptInputs)
    ? userPackage.promptInputs
    : [];
  const quotaWindowStartIso =
    userPackage.lastQuotaResetDate || userPackage.activatedDate || null;
  const quotaWindowStart = quotaWindowStartIso
    ? new Date(quotaWindowStartIso)
    : null;
  const successfulPromptsThisWindow = promptInputs.filter((entry: any) => {
    if (!entry || typeof entry !== "object") return false;
    const createdAt = entry.createdAt ? new Date(entry.createdAt) : null;
    if (!createdAt || Number.isNaN(createdAt.getTime())) return false;
    return quotaWindowStart ? createdAt >= quotaWindowStart : true;
  }).length;
  const currentUsedCredits = Number(userPackage.numberOfAICodeGenerations || 0);
  const inferredExtraSpentFromOverage = Math.max(
    0,
    Math.floor(currentUsedCredits - baseLimit)
  );
  const inferredExtraSpentFromHistory = Math.max(
    0,
    successfulPromptsThisWindow - Math.floor(Math.min(currentUsedCredits, baseLimit))
  );
  const inferredExtraSpentFromLedger =
    totalExtraCreditsPurchased > 0
      ? Math.max(0, totalExtraCreditsPurchased - extraRaw)
      : 0;
  const inferredExtraSpent = Math.max(
    inferredExtraSpentFromLedger,
    inferredExtraSpentFromOverage,
    inferredExtraSpentFromHistory
  );
  const extraSpent = Math.max(extraSpentRaw, inferredExtraSpent);
  const extra = totalExtraCreditsPurchased > 0
    ? Math.max(0, totalExtraCreditsPurchased - extraSpent)
    : extraRaw;
  if (extraSpent !== extraSpentRaw || extra !== extraRaw) {
    await db.collection("userPackages").updateOne(
      { email: normalizedEmail },
      {
        $set: {
          extraAICodeGenerations: extra,
          extraAICodeGenerationsSpent: extraSpent,
          lastUpdated: new Date().toISOString(),
        },
      }
    );
  }
  // Calculate nextQuotaResetDate and nextBillDate
  let nextQuotaResetDate = null;
  let nextBillDate = null;
  if (userPackage.billingType === "yearly" && userPackage.activatedDate) {
    const lastQuotaReset = userPackage.lastQuotaResetDate
      ? new Date(userPackage.lastQuotaResetDate)
      : new Date(userPackage.activatedDate);
    let nextQuotaReset = new Date(lastQuotaReset);
    nextQuotaReset.setUTCMonth(nextQuotaReset.getUTCMonth() + 1);
    nextQuotaResetDate = nextQuotaReset.toISOString();
    // Next bill date: activatedDate + 1 year
    let nextBill = new Date(userPackage.activatedDate);
    nextBill.setUTCFullYear(nextBill.getUTCFullYear() + 1);
    nextBillDate = nextBill.toISOString();
  } else if (
    userPackage.billingType === "monthly" &&
    userPackage.activatedDate
  ) {
    // Only set nextBillDate for monthly users
    let nextBill = new Date(userPackage.activatedDate);
    nextBill.setUTCMonth(nextBill.getUTCMonth() + 1);
    nextBillDate = nextBill.toISOString();
  }
  return NextResponse.json({
    package: userPackage.package,
    numberOfAICodeGenerations: userPackage.numberOfAICodeGenerations,
    numberOfThreads: userPackage.numberOfThreads,
    activatedDate: userPackage.activatedDate,
    billingType: userPackage.billingType,
    extraAICodeGenerations: extra,
    extraAICodeGenerationsSpent: extraSpent,
    totalExtraCreditsPurchased,
    aiGenLimit: baseLimit + extra,
    cancelAtPeriodEnd: userPackage.cancelAtPeriodEnd === true,
    subscriptionCanceled: userPackage.subscriptionCanceled === true,
    ...(nextQuotaResetDate ? { nextQuotaResetDate } : {}),
    ...(nextBillDate ? { nextBillDate } : {}),
    ...(userPackage.subscriptionId
      ? { subscriptionId: userPackage.subscriptionId }
      : {}),
  });
}

export async function DELETE(req: NextRequest) {
  const authEmail = await requireAuthenticatedEmail(req);
  if (!authEmail) {
    return NextResponse.json(
      { error: "Authentication token missing" },
      { status: 401 }
    );
  }

  const { db } = await connectToDatabase();
  // Decrement numberOfThreads in userPackages, but do not allow negative values
  const userPackage = await db.collection("userPackages").findOne({ email: authEmail });
  if (!userPackage) {
    return NextResponse.json(
      { error: "User package not found" },
      { status: 404 }
    );
  }
  if ((userPackage.numberOfThreads || 0) > 0) {
    await db
      .collection("userPackages")
      .updateOne({ email: authEmail }, { $inc: { numberOfThreads: -1 } });
  }
  return NextResponse.json({ success: true });
}

// --- Add Generations Endpoint ---
export async function PUT(req: NextRequest) {
  const authEmail = await requireAuthenticatedEmail(req);
  if (!authEmail) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  // This endpoint is for adding extra AI code generations after payment.
  // Only Stripe-verified, paid checkout sessions are accepted.
  const { email, stripeSessionId } = await req.json();
  if (!email || !stripeSessionId) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const normalizedEmail = String(email).toLowerCase().trim();
  if (normalizedEmail !== authEmail) {
    return NextResponse.json(
      { error: "Forbidden: email does not match authenticated user." },
      { status: 403 }
    );
  }
  const { db } = await connectToDatabase();
  const stripe = getStripe();
  const session = await stripe.checkout.sessions.retrieve(String(stripeSessionId), {
    expand: ["payment_intent"],
  });
  const sessionEmail = String(session.metadata?.email ?? "").toLowerCase().trim();
  const sessionType = String(session.metadata?.type ?? "").toLowerCase().trim();
  const paidStatus = String(session.payment_status ?? "").toLowerCase().trim();
  const generationsFromSession = Number.parseInt(
    String(session.metadata?.generations ?? "0"),
    10
  );

  if (sessionType !== "extra-generations") {
    return NextResponse.json(
      { error: "Invalid purchase session type." },
      { status: 400 }
    );
  }
  if (!sessionEmail || sessionEmail !== normalizedEmail) {
    return NextResponse.json(
      { error: "Purchase session email mismatch." },
      { status: 403 }
    );
  }
  if (paidStatus !== "paid") {
    return NextResponse.json(
      { error: "Payment is not completed for this session." },
      { status: 409 }
    );
  }
  if (!Number.isFinite(generationsFromSession) || generationsFromSession <= 0) {
    return NextResponse.json(
      { error: "Invalid generations in purchase session." },
      { status: 400 }
    );
  }

  const grantId = String(session.id);
  const alreadyApplied = await db.collection("extraGenerationGrants").findOne({ grantId });
  if (alreadyApplied) {
    return NextResponse.json({ success: true, added: 0, alreadyApplied: true });
  }

  const userPackage = await db.collection("userPackages").findOne({ email: normalizedEmail });
  if (!userPackage) {
    return NextResponse.json(
      { error: "User package not found." },
      { status: 404 }
    );
  }
  // Add generations to the user's quota (aiCodeGenLimit is not stored, so we add to a new field: extraAICodeGenerations)
  // If extraAICodeGenerations does not exist, initialize it
  const updateResult = await db
    .collection("userPackages")
    .updateOne(
      { email: normalizedEmail },
      { $inc: { extraAICodeGenerations: generationsFromSession } }
    );
  if (updateResult.modifiedCount === 0) {
    return NextResponse.json(
      { error: "Failed to add generations." },
      { status: 500 }
    );
  }
  await db.collection("extraGenerationGrants").insertOne({
    grantId,
    email: normalizedEmail,
    generations: generationsFromSession,
    createdAt: new Date().toISOString(),
  });
  return NextResponse.json({ success: true, added: generationsFromSession });
}
