import type { Db } from "mongodb";
import { ObjectId } from "mongodb";
import type { PlanKey, ReferralJobType, RewardTrigger } from "@/lib/referral/collections";
import { applyReferralReward } from "@/lib/referral/applyReward";
import { findReferralById } from "@/lib/referral/consolidated/referralQueries";
import {
  completeNestedReferralJob,
  enqueueNestedReferralJob,
  failNestedReferralJob,
  findReferralIdByNestedJobId,
  lockNestedReferralJob,
} from "@/lib/referral/consolidated/referralJobStorage";
import { connectToDatabase } from "@/lib/mongodb";

async function runRewardForNestedJob(
  db: Db,
  referralId: ObjectId,
  type: ReferralJobType,
  referredPlan?: PlanKey,
) {
  const trigger: RewardTrigger =
    type === "reward_signup" ? "signup" : "upgrade";
  return applyReferralReward(referralId, trigger, referredPlan);
}

async function processNestedReferralJob(
  db: Db,
  referralId: ObjectId,
  jobId: ObjectId,
): Promise<void> {
  const locked = await lockNestedReferralJob(db, referralId, jobId);
  if (!locked) return;

  try {
    const result = await runRewardForNestedJob(
      db,
      referralId,
      locked.type,
      locked.referredPlan,
    );

    if (result.applied || result.skipped) {
      await completeNestedReferralJob(db, referralId, jobId);
      return;
    }

    throw new Error(result.reason || "reward_failed");
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const attempts = locked.attempts ?? 1;
    await failNestedReferralJob(db, referralId, jobId, message, attempts);
  }
}

export async function enqueueReferralJob(
  db: Db,
  type: ReferralJobType,
  referralId: ObjectId,
  referredPlan?: string,
): Promise<ObjectId> {
  const referral = await findReferralById(db, referralId);
  if (!referral?._id) {
    throw new Error("referral_not_found");
  }

  const plan = referredPlan as PlanKey | undefined;
  return enqueueNestedReferralJob(db, referralId, type, plan);
}

export async function processReferralJobById(jobId: ObjectId): Promise<void> {
  const { db } = await connectToDatabase();

  const referralId = await findReferralIdByNestedJobId(db, jobId);
  if (!referralId) return;

  await processNestedReferralJob(db, referralId, jobId);
}

export async function enqueueAndProcessSignupReward(
  db: Db,
  referralId: ObjectId,
): Promise<void> {
  const jobId = await enqueueReferralJob(db, "reward_signup", referralId);
  await processReferralJobById(jobId);
}

export async function enqueueAndProcessUpgradeReward(
  db: Db,
  referralId: ObjectId,
  referredPlan: string,
): Promise<void> {
  const jobId = await enqueueReferralJob(
    db,
    "reward_upgrade",
    referralId,
    referredPlan,
  );
  await processReferralJobById(jobId);
}
