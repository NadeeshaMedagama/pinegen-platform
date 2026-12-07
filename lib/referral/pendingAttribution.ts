import type { Db } from "mongodb";
import type { ObjectId } from "mongodb";
import type { PlanKey } from "@/lib/referral/collections";
import { resolvePendingLastErrorOnCatch } from "@/lib/referral/attributionReasons";
import { attachReferralOnSignup } from "@/lib/referral/fraudChecks";
import { ensureReferralIndexes } from "@/lib/referral/indexes";
import { serverLogger } from "@/lib/serverLogger";

export const REFERRAL_PENDING_ATTRIBUTIONS_COLLECTION =
  "referral_pending_attributions";

const COLLECTION = REFERRAL_PENDING_ATTRIBUTIONS_COLLECTION;

/** Stop retrying pending rows after this many failed processor runs. */
export const MAX_PENDING_ATTRIBUTION_ATTEMPTS = 10;

export interface PendingAttributionDoc {
  referredUserId: ObjectId;
  referredEmail: string;
  signupPlan: PlanKey;
  refCode: string;
  ipAddress: string;
  fingerprintHash: string;
  deviceId: string | null;
  status: "pending" | "processing" | "completed" | "failed";
  attempts: number;
  lastError?: string | null;
  processingStartedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

/** Rows stuck in "processing" longer than this are treated as stale and re-queued. */
const PROCESSING_STALE_AFTER_MS = 10 * 60 * 1000;

export interface ProcessPendingBatchResult {
  processed: number;
  succeeded: number;
  failed: number;
  skipped: number;
  markedDead: number;
}

export async function queuePendingReferralAttribution(
  db: Db,
  payload: Omit<
    PendingAttributionDoc,
    "status" | "attempts" | "createdAt" | "updatedAt" | "lastError"
  >,
  lastError?: string | null,
): Promise<void> {
  const now = new Date();
  // Never downgrade a row that is actively being processed or already completed.
  // "processing": the drain holds an atomic claim - overwriting it would open
  //   the row to a second concurrent worker and break idempotency.
  // "completed": attribution already succeeded; re-opening it would re-enqueue
  //   rewards and corrupt stats.
  // With upsert=true, when no document matches (new row) MongoDB ignores the
  // $nin operator and creates the document via $set / $setOnInsert as intended.
  await db.collection(COLLECTION).updateOne(
    {
      referredUserId: payload.referredUserId,
      status: { $nin: ["processing", "completed"] },
    },
    {
      $set: {
        ...payload,
        status: "pending",
        lastError: lastError ?? null,
        updatedAt: now,
      },
      $setOnInsert: {
        attempts: 0,
        createdAt: now,
      },
    },
    { upsert: true },
  );
}

export async function recordPendingAttributionCatchError(
  db: Db,
  referredUserId: ObjectId,
  thrownMessage: string,
): Promise<void> {
  const pending = await db
    .collection(COLLECTION)
    .findOne({ referredUserId }, { projection: { status: 1, lastError: 1 } });

  // Rows actively being processed or queued: update the error message so ops
  // can see the most recent failure reason.
  if (pending?.status === "pending" || pending?.status === "processing") {
    const nextError = resolvePendingLastErrorOnCatch(
      pending.lastError,
      thrownMessage,
    );
    if (nextError === pending.lastError) {
      return;
    }
    await db
      .collection(COLLECTION)
      .updateOne(
        { referredUserId },
        { $set: { lastError: nextError, updatedAt: new Date() } },
      );
    return;
  }

  // Terminal states - do not modify.
  // "completed": attribution already succeeded; error is irrelevant.
  // "failed": row has exhausted retries; a new error won't help and we don't
  //           want to silently re-open a terminal row.
  if (pending?.status === "completed" || pending?.status === "failed") {
    return;
  }

  // No existing row: nothing to update.
}

async function customerReferredByMatches(
  db: Db,
  referredUserId: ObjectId,
  refCode: string,
): Promise<boolean> {
  const customer = await db
    .collection("customers")
    .findOne({ _id: referredUserId }, { projection: { referredBy: 1 } });
  const expected = refCode.trim().toUpperCase();
  const actual =
    typeof customer?.referredBy === "string"
      ? customer.referredBy.trim().toUpperCase()
      : "";
  return actual === expected;
}

async function maybeRunVerificationAfterAttribution(
  db: Db,
  referredUserId: ObjectId,
): Promise<void> {
  const customer = await db
    .collection("customers")
    .findOne({ _id: referredUserId }, { projection: { isVerified: 1 } });
  if (!customer?.isVerified) return;

  const { processReferralVerification } =
    await import("@/lib/referral/signupAttribution");
  await processReferralVerification(db, referredUserId);
}

async function markPendingAttributionTerminalFailure(
  db: Db,
  referredUserId: ObjectId,
  lastError: string,
): Promise<boolean> {
  await db.collection(COLLECTION).updateOne(
    { referredUserId },
    {
      $set: {
        status: "failed",
        lastError,
        updatedAt: new Date(),
      },
    },
  );
  await serverLogger.warn(
    "Pending referral attribution marked failed (no retry)",
    {
      referredUserId: String(referredUserId),
      lastError,
    },
  );
  return false;
}

async function recordPendingAttributionFailure(
  db: Db,
  referredUserId: ObjectId,
  doc: PendingAttributionDoc,
  message: string,
): Promise<boolean> {
  const attempts = (doc.attempts ?? 0) + 1;
  const status =
    attempts >= MAX_PENDING_ATTRIBUTION_ATTEMPTS ? "failed" : "pending";

  await db.collection(COLLECTION).updateOne(
    { referredUserId },
    {
      $set: {
        lastError: message,
        updatedAt: new Date(),
        status,
      },
      $inc: { attempts: 1 },
    },
  );
  await serverLogger.error(
    "Pending referral attribution retry failed",
    new Error(message),
    { referredUserId: String(referredUserId), attempts, status },
  );
  return false;
}

export async function processPendingReferralAttribution(
  db: Db,
  referredUserId: ObjectId,
): Promise<boolean> {
  const now = new Date();
  const staleThreshold = new Date(Date.now() - PROCESSING_STALE_AFTER_MS);

  // Atomically claim the row: only transitions from "pending" (or stale "processing")
  // to "processing". This prevents two server instances from working the same row.
  const doc = (await db.collection(COLLECTION).findOneAndUpdate(
    {
      referredUserId,
      $or: [
        { status: "pending" },
        { status: "processing", processingStartedAt: { $lt: staleThreshold } },
      ],
    },
    {
      $set: { status: "processing", processingStartedAt: now, updatedAt: now },
    },
    { returnDocument: "after" },
  )) as unknown as PendingAttributionDoc | null;

  if (!doc?.refCode) return false;

  if ((doc.attempts ?? 0) >= MAX_PENDING_ATTRIBUTION_ATTEMPTS) {
    await db.collection(COLLECTION).updateOne(
      { referredUserId },
      {
        $set: {
          status: "failed",
          updatedAt: new Date(),
          lastError: doc.lastError ?? "max_attempts_exceeded",
        },
      },
    );
    return false;
  }

  try {
    const result = await attachReferralOnSignup(db, {
      referredUserId: doc.referredUserId,
      referredEmail: doc.referredEmail,
      signupPlan: doc.signupPlan,
      ipAddress: doc.ipAddress,
      fingerprintHash: doc.fingerprintHash,
      deviceId: doc.deviceId,
      refCode: doc.refCode,
    });

    if (!result.attached) {
      if (result.skipRetry) {
        return markPendingAttributionTerminalFailure(
          db,
          referredUserId,
          result.reason ?? "invalid_ref_code",
        );
      }
      return recordPendingAttributionFailure(
        db,
        referredUserId,
        doc,
        result.reason ?? "attach_referral_returned_not_attached",
      );
    }

    const referredByOk = await customerReferredByMatches(
      db,
      doc.referredUserId,
      doc.refCode,
    );
    if (!referredByOk) {
      return recordPendingAttributionFailure(
        db,
        referredUserId,
        doc,
        "customer_referred_by_sync_failed",
      );
    }

    await db.collection(COLLECTION).updateOne(
      { referredUserId },
      {
        $set: { status: "completed", updatedAt: new Date(), lastError: null },
      },
    );

    try {
      await maybeRunVerificationAfterAttribution(db, referredUserId);
    } catch (verifyError) {
      await serverLogger.error(
        "Pending attribution succeeded but verification/reward failed",
        verifyError instanceof Error
          ? verifyError
          : new Error(String(verifyError)),
        { referredUserId: String(referredUserId) },
      );
    }

    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return recordPendingAttributionFailure(db, referredUserId, doc, message);
  }
}

/** Drain pending attribution queue (for cron or manual script). */
export async function processAllPendingReferralAttributions(
  db: Db,
  options?: { limit?: number },
): Promise<ProcessPendingBatchResult> {
  await ensureReferralIndexes(db);

  const limit = Math.max(1, Math.min(200, options?.limit ?? 50));

  const staleThreshold = new Date(Date.now() - PROCESSING_STALE_AFTER_MS);
  const pending = await db
    .collection(COLLECTION)
    .find({
      $or: [
        { status: "pending" },
        { status: "processing", processingStartedAt: { $lt: staleThreshold } },
      ],
    })
    .sort({ updatedAt: 1 })
    .limit(limit)
    .toArray();

  const result: ProcessPendingBatchResult = {
    processed: 0,
    succeeded: 0,
    failed: 0,
    skipped: 0,
    markedDead: 0,
  };

  for (const row of pending) {
    const referredUserId = row.referredUserId as ObjectId | undefined;
    if (!referredUserId) {
      result.skipped += 1;
      continue;
    }

    if ((row.attempts as number) >= MAX_PENDING_ATTRIBUTION_ATTEMPTS) {
      await db
        .collection(COLLECTION)
        .updateOne(
          { referredUserId, status: { $in: ["pending", "processing"] } },
          { $set: { status: "failed", updatedAt: new Date() } },
        );
      result.markedDead += 1;
      continue;
    }

    result.processed += 1;
    const ok = await processPendingReferralAttribution(db, referredUserId);
    if (ok) result.succeeded += 1;
    else result.failed += 1;
  }

  return result;
}
