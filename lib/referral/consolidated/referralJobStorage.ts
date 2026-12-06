import type { Db } from "mongodb";
import { ObjectId } from "mongodb";
import type {
  PlanKey,
  ReferralJobEntry,
  ReferralJobType,
} from "@/lib/referral/collections";
import {
  findFlatReferralByEntryId,
  pushReferredEntryJob,
  updateReferredEntryJob,
} from "@/lib/referral/consolidated/referrerBundleStorage";

export const MAX_REFERRAL_JOB_ATTEMPTS = 3;

const PENDING_JOB_STATUSES = ["pending", "failed"] as const;

export async function enqueueNestedReferralJob(
  db: Db,
  referredEntryId: ObjectId,
  type: ReferralJobType,
  referredPlan?: PlanKey,
): Promise<ObjectId> {
  const jobId = new ObjectId();
  const now = new Date();
  const entry: ReferralJobEntry = {
    _id: jobId,
    type,
    ...(referredPlan ? { referredPlan } : {}),
    status: "pending",
    attempts: 0,
    runAfter: now,
    lockedAt: null,
    lastError: null,
    createdAt: now,
    completedAt: null,
  };

  await pushReferredEntryJob(db, referredEntryId, entry);

  return jobId;
}

export { findReferredEntryIdByJobId as findReferralIdByNestedJobId } from "@/lib/referral/consolidated/referrerBundleStorage";

function getNestedJobFromEntry(
  entry: { jobs?: ReferralJobEntry[] },
  jobId: ObjectId,
): ReferralJobEntry | null {
  const jobs = entry.jobs ?? [];
  return (
    jobs.find((j) => j._id && new ObjectId(String(j._id)).equals(jobId)) ?? null
  );
}

export async function lockNestedReferralJob(
  db: Db,
  referredEntryId: ObjectId,
  jobId: ObjectId,
): Promise<ReferralJobEntry | null> {
  const flat = await findFlatReferralByEntryId(db, referredEntryId);
  if (!flat) return null;

  const job = getNestedJobFromEntry(flat, jobId);
  if (!job) return null;
  if (
    !PENDING_JOB_STATUSES.includes(
      job.status as (typeof PENDING_JOB_STATUSES)[number],
    ) ||
    (job.attempts ?? 0) >= MAX_REFERRAL_JOB_ATTEMPTS
  ) {
    return null;
  }

  const now = new Date();
  const attempts = (job.attempts ?? 0) + 1;

  await updateReferredEntryJob(db, referredEntryId, jobId, {
    status: "processing",
    lockedAt: now,
    attempts,
  });

  return {
    ...job,
    status: "processing",
    lockedAt: now,
    attempts,
  };
}

export async function completeNestedReferralJob(
  db: Db,
  referredEntryId: ObjectId,
  jobId: ObjectId,
): Promise<void> {
  const now = new Date();
  await updateReferredEntryJob(db, referredEntryId, jobId, {
    status: "completed",
    lastError: null,
    completedAt: now,
    lockedAt: null,
  });
}

export async function failNestedReferralJob(
  db: Db,
  referredEntryId: ObjectId,
  jobId: ObjectId,
  message: string,
  attempts: number,
): Promise<void> {
  const status =
    attempts >= MAX_REFERRAL_JOB_ATTEMPTS ? "dead" : "failed";
  await updateReferredEntryJob(db, referredEntryId, jobId, {
    status,
    lastError: message,
    runAfter: new Date(Date.now() + attempts * 60_000),
    lockedAt: null,
  });
}
