import type { Db } from "mongodb";
import type { ObjectId } from "mongodb";
import type { PlanKey } from "@/lib/referral/collections";
import {
  aggregateRewardsForReferrer,
  countReferredForReferrer,
} from "@/lib/referral/consolidated/referrerBundleStorage";
import { normalizeReferralEmail } from "@/lib/referral/consolidated/types";
import {
  getReferralPlanKey,
  getSignupRewardCredits,
} from "@/lib/referral/referralRewards";

function safeStat(value: unknown, fallback = 0): number {
  if (value === null || value === undefined) return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export async function refreshReferralStatsForUser(
  db: Db,
  userId: ObjectId,
): Promise<void> {
  const customer = await db
    .collection("customers")
    .findOne(
      { _id: userId },
      {
        projection: {
          email: 1,
          referral: 1,
          creditBalance: 1,
          referralCreditsAvailable: 1,
        },
      },
    );
  const referrerEmail = customer?.email
    ? normalizeReferralEmail(String(customer.email))
    : "";

  const signupStatuses = ["signed_up", "verified", "rewarded", "fraud"];
  const verifiedStatuses = ["verified", "rewarded"];
  const activeStatuses = ["signed_up", "verified", "rewarded"];

  const referrerPlan = getReferralPlanKey(
    customer?.package as string | undefined,
  );
  const pendingCount = await countReferredForReferrer(
    db,
    referrerEmail,
    userId,
    {
      status: ["signed_up"],
    },
  );
  const calculatedPendingCredits =
    pendingCount * getSignupRewardCredits(referrerPlan as PlanKey);

  const [
    signupCount,
    verifiedCount,
    proCount,
    businessCount,
    totalCreditsEarned,
    pendingRewardsFromLegacy,
  ] = await Promise.all([
    countReferredForReferrer(db, referrerEmail, userId, {
      status: signupStatuses,
    }),
    countReferredForReferrer(db, referrerEmail, userId, {
      status: verifiedStatuses,
    }),
    countReferredForReferrer(db, referrerEmail, userId, {
      signupPlan: "pro",
      status: activeStatuses,
    }),
    countReferredForReferrer(db, referrerEmail, userId, {
      signupPlan: "business",
      status: activeStatuses,
    }),
    aggregateRewardsForReferrer(db, referrerEmail, userId, "applied"),
    aggregateRewardsForReferrer(db, referrerEmail, userId, "pending"),
  ]);

  const pendingCredits = pendingRewardsFromLegacy + calculatedPendingCredits;

  const availableCredits =
    Number(customer?.creditBalance ?? customer?.referralCreditsAvailable) || 0;

  // Bug 4 + Bug 5 fixes:
  // - Remove "referral.code": { $exists: true } filter - this silently
  //   dropped the update for referrers who don't yet have a code field.
  //   Update by _id only so the write always lands.
  // - Do NOT overwrite totalClicks here. totalClicks is maintained by
  //   the atomic incrementCustomerReferralClicks path ($inc). Writing it
  //   back via $set risks replacing a newer value with a stale one read
  //   before the increment ran. Instead we use $max to safely ensure the
  //   stored value never regresses below what we computed from the doc,
  //   while still letting the $inc path win when it wrote a higher value.
  const currentClicks = safeStat(customer?.referral?.stats?.totalClicks, 0);

  await db.collection("customers").updateOne(
    { _id: userId },
    {
      $set: {
        "referral.stats.totalSignups": signupCount,
        "referral.stats.verifiedUsers": verifiedCount,
        "referral.stats.proReferrals": proCount,
        "referral.stats.businessReferrals": businessCount,
        "referral.stats.totalCreditsEarned": totalCreditsEarned,
        "referral.stats.availableCredits": availableCredits,
        "referral.stats.pendingCredits": pendingCredits,
        "referral.stats.lastUpdated": new Date(),
      },
      // Preserve the higher of the atomically-incremented stored value vs the
      // value we just read from the doc (guards against stale reads).
      $max: { "referral.stats.totalClicks": currentClicks },
    },
  );
}

export async function incrementStatsOnRewardApplied(
  db: Db,
  userId: ObjectId,
  creditsAwarded: number,
  referredPlan: PlanKey,
): Promise<void> {
  const inc: Record<string, number> = {
    "referral.stats.totalCreditsEarned": creditsAwarded,
    "referral.stats.availableCredits": creditsAwarded,
  };
  if (referredPlan === "pro") inc["referral.stats.proReferrals"] = 1;
  if (referredPlan === "business") inc["referral.stats.businessReferrals"] = 1;

  await db.collection("customers").updateOne(
    { _id: userId },
    {
      $inc: inc,
      $set: { "referral.stats.lastUpdated": new Date() },
    },
  );
}
