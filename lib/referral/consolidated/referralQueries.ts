import type { Db } from "mongodb";
import { ObjectId } from "mongodb";
import type { ReferralStatus } from "@/lib/referral/collections";
import {
  findFlatReferralByEntryId,
  findFlatReferralByReferredEmail,
  findFlatReferralByReferredUserId,
  findReferredEntryIdByJobId,
  type FlatReferralView,
} from "@/lib/referral/consolidated/referrerBundleStorage";
import { normalizeReferralEmail } from "@/lib/referral/consolidated/types";

export type { FlatReferralView };

export async function findReferralByReferredEmail(
  db: Db,
  referredEmail: string,
) {
  return findFlatReferralByReferredEmail(db, referredEmail);
}

export async function findReferralByReferredUserId(
  db: Db,
  referredUserId: ObjectId,
) {
  return findFlatReferralByReferredUserId(db, referredUserId);
}

/** `referralId` is the referred-user entry id (stable across bundle schema). */
export async function findReferralById(db: Db, referralId: ObjectId) {
  return findFlatReferralByEntryId(db, referralId);
}

export async function findReferralEntryIdByJobId(
  db: Db,
  jobId: ObjectId,
): Promise<ObjectId | null> {
  return findReferredEntryIdByJobId(db, jobId);
}

export function getReferrerIdFromReferral(referral: {
  referrerId?: ObjectId;
  referrerEmail?: string;
}): ObjectId | null {
  if (referral.referrerId) return referral.referrerId as ObjectId;
  return null;
}

export async function resolveReferrerIdFromReferral(
  db: Db,
  referral: {
    referrerId?: ObjectId;
    referrerEmail?: string;
  },
): Promise<ObjectId | null> {
  if (referral.referrerId) return referral.referrerId as ObjectId;
  if (!referral.referrerEmail) return null;
  const customer = await db.collection("customers").findOne(
    { email: normalizeReferralEmail(referral.referrerEmail) },
    { projection: { _id: 1 } },
  );
  return customer?._id ? (customer._id as ObjectId) : null;
}

export function hasRewardTrigger(
  referral: { rewards?: Array<{ trigger: string }> },
  trigger: string,
): boolean {
  return (referral.rewards ?? []).some((r) => r.trigger === trigger);
}

export function sumAppliedRewards(
  referral: { rewards?: Array<{ status: string; creditsAwarded: number }> },
): number {
  return (referral.rewards ?? [])
    .filter((r) => r.status === "applied")
    .reduce((sum, r) => sum + Number(r.creditsAwarded || 0), 0);
}

/** @deprecated Use listFlatReferralsForReferrer from referrerBundleStorage. */
export function referralListFilterForReferrer(
  referrerEmail: string,
  referrerId: ObjectId,
) {
  return {
    $or: [{ referrerEmail }, { referrerId }],
    status: {
      $in: [
        "signed_up",
        "verified",
        "rewarded",
        "fraud",
        "rejected",
      ] as ReferralStatus[],
    },
    referredUserId: { $ne: null },
  };
}
