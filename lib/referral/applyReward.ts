import type { ClientSession, Db } from "mongodb";
import { ObjectId } from "mongodb";
import { connectToDatabase } from "@/lib/mongodb";
import type {
  PlanKey,
  ReferralDoc,
  ReferralRewardEntry,
  RewardTrigger,
} from "@/lib/referral/collections";
import { incrementCustomerReferralStat } from "@/lib/referral/consolidated/customerReferral";
import {
  findReferralById,
  findReferralByReferredEmail,
  findReferralByReferredUserId,
  hasRewardTrigger,
  resolveReferrerIdFromReferral,
} from "@/lib/referral/consolidated/referralQueries";
import {
  aggregateRewardsForReferrer,
  updateFlatReferralByEntryId,
} from "@/lib/referral/consolidated/referrerBundleStorage";
import { normalizeReferralEmail } from "@/lib/referral/consolidated/types";
import {
  getSignupRewardCredits,
  getUpgradeRewardCredits,
  normalizePlanKey,
} from "@/lib/referral/referralRewards";
import { refreshReferralStatsForUser } from "@/lib/referral/refreshReferralStats";
import { serverLogger } from "@/lib/serverLogger";

export interface ApplyRewardResult {
  applied: boolean;
  skipped?: boolean;
  reason?: string;
  creditsAwarded?: number;
}

interface ApplyRewardInternalResult extends ApplyRewardResult {
  referrerId?: ObjectId;
}

type SessionOpts = { session?: ClientSession };

async function loadReferralForReward(
  db: Db,
  referralId: ObjectId,
  session?: ClientSession,
) {
  return findReferralById(db, referralId);
}

async function applyRewardCore(
  db: Db,
  referralId: ObjectId,
  trigger: RewardTrigger,
  referredPlanOverride?: PlanKey,
  opts: SessionOpts = {},
): Promise<ApplyRewardInternalResult> {
  const { session } = opts;

  const referralRaw = await loadReferralForReward(db, referralId, session);
  if (!referralRaw) return { applied: false, reason: "referral_not_found" };
  const referral = referralRaw as ReferralDoc & { _id: ObjectId };

  if (referral.status === "rejected" || referral.status === "fraud") {
    return { applied: false, skipped: true, reason: "referral_blocked" };
  }

  if (trigger === "signup" && referral.status !== "verified") {
    return { applied: false, skipped: true, reason: "not_verified" };
  }

  if (
    trigger === "upgrade" &&
    !["verified", "rewarded"].includes(referral.status)
  ) {
    return { applied: false, skipped: true, reason: "not_eligible_for_upgrade" };
  }

  if (hasRewardTrigger(referral, trigger)) {
    return { applied: false, skipped: true, reason: "already_rewarded" };
  }

  const referrerId = await resolveReferrerIdFromReferral(db, referral);
  if (!referrerId) {
    return { applied: false, reason: "referrer_not_found" };
  }

  const referrer = await db.collection("customers").findOne(
    { _id: referrerId },
    { session, projection: { email: 1, package: 1 } },
  );
  if (!referrer?.email) {
    return { applied: false, reason: "referrer_not_found" };
  }

  const referrerPlan = normalizePlanKey(referrer.package as string);
  const referredPlan =
    referredPlanOverride ?? normalizePlanKey(referral.signupPlan ?? "hobby");

  const creditsAwarded =
    trigger === "signup"
      ? getSignupRewardCredits(referrerPlan)
      : getUpgradeRewardCredits(referrerPlan, referredPlan);

  if (creditsAwarded <= 0) {
    return { applied: false, skipped: true, reason: "zero_credits" };
  }

  const now = new Date();
  const rewardEntry: ReferralRewardEntry = {
    trigger,
    creditsAwarded,
    referrerPlanAtTime: referrerPlan,
    referredPlan,
    status: "applied",
    appliedAt: now,
    createdAt: now,
  };

  await updateFlatReferralByEntryId(
    db,
    referralId,
    {
      rewardedAt: now,
      ...(trigger === "upgrade" && referredPlan !== "hobby"
        ? { signupPlan: referredPlan }
        : {}),
      ...(referral.status !== "rewarded" ? { status: "rewarded" } : {}),
    },
    { push: { rewards: rewardEntry } },
  );

  await db.collection("customers").updateOne(
    { _id: referrerId },
    {
      $inc: {
        creditBalance: creditsAwarded,
        referralCreditsTotal: creditsAwarded,
        referralCreditsAvailable: creditsAwarded,
        "referral.stats.totalCreditsEarned": creditsAwarded,
        "referral.stats.availableCredits": creditsAwarded,
      },
      $set: { "referral.stats.lastUpdated": now },
    },
    { session },
  );

  await db.collection("userPackages").updateOne(
    { email: String(referrer.email).toLowerCase() },
    { $inc: { extraAICodeGenerations: creditsAwarded } },
    { session },
  );

  const planInc: Partial<
    Record<"proReferrals" | "businessReferrals", number>
  > = {};
  if (referredPlan === "pro") planInc.proReferrals = 1;
  if (referredPlan === "business") planInc.businessReferrals = 1;
  if (Object.keys(planInc).length > 0) {
    await incrementCustomerReferralStat(db, referrerId, planInc);
  }

  return { applied: true, creditsAwarded, referrerId };
}

async function resolveReferrerIdForReferralId(
  db: Db,
  referralId: ObjectId,
): Promise<ObjectId | null> {
  const referral = await findReferralById(db, referralId);
  if (!referral) return null;
  return resolveReferrerIdFromReferral(db, referral);
}

/** Sync referrer balance when reward rows exist but credits were not granted (e.g. failed txn). */
async function reconcileReferrerCreditsFromRewards(
  db: Db,
  referrerId: ObjectId,
): Promise<{ reconciled: boolean; creditsAwarded?: number }> {
  const referrer = await db.collection("customers").findOne(
    { _id: referrerId },
    { projection: { email: 1, referralCreditsTotal: 1 } },
  );
  if (!referrer?.email) return { reconciled: false };

  const email = normalizeReferralEmail(String(referrer.email));
  const totalFromRewards = await aggregateRewardsForReferrer(
    db,
    email,
    referrerId,
    "applied",
  );
  const currentTotal = Number(referrer.referralCreditsTotal ?? 0);
  const delta = totalFromRewards - currentTotal;
  if (delta <= 0) return { reconciled: false };

  const now = new Date();
  await db.collection("customers").updateOne(
    { _id: referrerId },
    {
      $inc: {
        creditBalance: delta,
        referralCreditsTotal: delta,
        referralCreditsAvailable: delta,
      },
      $set: { "referral.stats.lastUpdated": now },
    },
  );
  await db.collection("userPackages").updateOne(
    { email },
    { $inc: { extraAICodeGenerations: delta } },
  );

  return { reconciled: true, creditsAwarded: delta };
}

async function finalizeReferralReward(
  db: Db,
  result: ApplyRewardInternalResult,
  referralId: ObjectId,
): Promise<ApplyRewardResult> {
  const referrerId =
    result.referrerId ??
    (await resolveReferrerIdForReferralId(db, referralId));
  if (!referrerId) return result;

  const reconcile = await reconcileReferrerCreditsFromRewards(db, referrerId);
  await refreshReferralStatsForUser(db, referrerId);

  if (reconcile.reconciled) {
    return {
      ...result,
      applied: true,
      creditsAwarded:
        (result.creditsAwarded ?? 0) + (reconcile.creditsAwarded ?? 0),
    };
  }

  return result;
}

async function applyReferralRewardNonTransactional(
  db: Db,
  referralId: ObjectId,
  trigger: RewardTrigger,
  referredPlanOverride?: PlanKey,
): Promise<ApplyRewardInternalResult> {
  return applyRewardCore(db, referralId, trigger, referredPlanOverride, {});
}

export async function applyReferralReward(
  referralId: ObjectId,
  trigger: RewardTrigger,
  referredPlanOverride?: PlanKey,
): Promise<ApplyRewardResult> {
  const { client, db } = await connectToDatabase();

  let result: ApplyRewardInternalResult = {
    applied: false,
  };

  if (client && process.env.NODE_ENV !== "development") {
    const session = client.startSession();
    try {
      await session.withTransaction(async () => {
        result = await applyRewardCore(
          db,
          referralId,
          trigger,
          referredPlanOverride,
          { session },
        );
      });
    } catch (error) {
      await serverLogger.error(
        "Referral reward transaction failed; not applying non-transactional fallback",
        error instanceof Error ? error : new Error(String(error)),
        {
          referralId: String(referralId),
          trigger,
        },
      );
      result = {
        applied: false,
        reason: "transaction_failed",
      };
    } finally {
      await session.endSession();
    }
  } else {
    result = await applyReferralRewardNonTransactional(
      db,
      referralId,
      trigger,
      referredPlanOverride,
    );
  }

  return finalizeReferralReward(db, result, referralId);
}

export async function applyReferralRewardByReferredEmail(
  referredEmail: string,
  trigger: RewardTrigger,
  referredPlanOverride?: PlanKey,
): Promise<ApplyRewardResult> {
  const { db } = await connectToDatabase();
  const referral = await findReferralByReferredEmail(
    db,
    normalizeReferralEmail(referredEmail),
  );
  if (!referral?._id) {
    return { applied: false, reason: "referral_not_found" };
  }
  return applyReferralReward(referral._id as ObjectId, trigger, referredPlanOverride);
}

export async function markReferralVerified(
  db: Db,
  referredUserId: ObjectId,
): Promise<ObjectId | null> {
  const referralRaw = await findReferralByReferredUserId(db, referredUserId);

  if (!referralRaw?._id) return null;
  const referral = referralRaw as ReferralDoc & { _id: ObjectId };
  if (referral.status === "rejected" || referral.status === "fraud") {
    return referral._id as ObjectId;
  }
  if (referral.status === "verified" || referral.status === "rewarded") {
    return referral._id as ObjectId;
  }
  if (referral.status !== "signed_up") return referral._id as ObjectId;

  const now = new Date();
  await updateFlatReferralByEntryId(db, referral._id, {
    status: "verified",
    verifiedAt: now,
  });

  const referrerId = await resolveReferrerIdFromReferral(db, referral);
  if (referrerId) {
    await incrementCustomerReferralStat(db, referrerId, { verifiedUsers: 1 });
  }

  return referral._id as ObjectId;
}

export async function processReferralUpgradeForEmail(
  email: string,
  newPackage: string,
): Promise<ApplyRewardResult> {
  const normalizedEmail = normalizeReferralEmail(email);
  const referredPlan = normalizePlanKey(newPackage);
  if (referredPlan === "hobby") {
    return { applied: false, skipped: true, reason: "free_plan" };
  }

  const { db } = await connectToDatabase();
  const customer = await db.collection("customers").findOne(
    { email: normalizedEmail },
    { projection: { _id: 1 } },
  );
  if (!customer?._id) {
    return { applied: false, reason: "customer_not_found" };
  }

  const referral =
    (await findReferralByReferredUserId(db, customer._id as ObjectId)) ??
    (await findReferralByReferredEmail(db, normalizedEmail));

  if (
    !referral?._id ||
    !["verified", "rewarded"].includes(referral.status)
  ) {
    return { applied: false, skipped: true, reason: "no_referral" };
  }

  await updateFlatReferralByEntryId(db, referral._id as ObjectId, {
    signupPlan: referredPlan,
  });

  return applyReferralReward(referral._id as ObjectId, "upgrade", referredPlan);
}
