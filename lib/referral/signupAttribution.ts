import type { Db } from "mongodb";
import type { ObjectId } from "mongodb";
import type { NextRequest } from "next/server";
import type { PlanKey } from "@/lib/referral/collections";
import {
  readRefCodeForSignupAttribution,
  resolveRequestIdentity,
} from "@/lib/referral/deviceIdentity";
import {
  findReferralById,
  hasRewardTrigger,
} from "@/lib/referral/consolidated/referralQueries";
import { isAttributionAlreadyQueued } from "@/lib/referral/attributionReasons";
import { attachReferralOnSignup } from "@/lib/referral/fraudChecks";
import {
  queuePendingReferralAttribution,
  recordPendingAttributionCatchError,
  REFERRAL_PENDING_ATTRIBUTIONS_COLLECTION,
} from "@/lib/referral/pendingAttribution";
import { runWithRetry } from "@/lib/referral/retry";
import { serverLogger } from "@/lib/serverLogger";
import { refreshReferralStatsForUser } from "@/lib/referral/refreshReferralStats";

export type ReferralSignupAttributionOutcome =
  | { status: "noop" }
  | { status: "attached" }
  | { status: "skipped" }
  | { status: "queued"; reason: string };

export type ReferralSignupAttributionResult = {
  ok: boolean;
  queued?: boolean;
  attached?: boolean;
  skipped?: boolean;
};

export async function processReferralSignupAttribution(
  db: Db,
  req: NextRequest,
  referredUserId: ObjectId,
  referredEmail: string,
  signupPlan: PlanKey = "hobby",
): Promise<ReferralSignupAttributionOutcome> {
  const refCode = readRefCodeForSignupAttribution(req);
  if (!refCode) return { status: "noop" };

  const identity = resolveRequestIdentity(req);

  const result = await attachReferralOnSignup(db, {
    referredUserId,
    referredEmail,
    signupPlan,
    ipAddress: identity.ipAddress,
    fingerprintHash: identity.fingerprintHash,
    deviceId: identity.deviceId,
    refCode,
  });

  if (!result.attached) {
    if (result.skipRetry) {
      return { status: "skipped" };
    }
    if (isAttributionAlreadyQueued(result.reason)) {
      return {
        status: "queued",
        reason: result.reason ?? "attribution_queued",
      };
    }
    throw new Error("referral_attribution_not_attached");
  }

  return { status: "attached" };
}

/** Retries attribution; queues a pending doc if all attempts fail (signup still succeeds). */
export async function processReferralSignupAttributionWithRetry(
  db: Db,
  req: NextRequest,
  referredUserId: ObjectId,
  referredEmail: string,
  signupPlan: PlanKey = "hobby",
): Promise<ReferralSignupAttributionResult> {
  const refCode = readRefCodeForSignupAttribution(req);
  if (!refCode) return { ok: true };

  const identity = resolveRequestIdentity(req);

  try {
    const outcome = await runWithRetry(
      () =>
        processReferralSignupAttribution(
          db,
          req,
          referredUserId,
          referredEmail,
          signupPlan,
        ),
      { label: "referral_signup_attribution" },
    );

    if (outcome.status === "queued") {
      await serverLogger.warn(
        "Referral signup attribution deferred (queued for retry)",
        {
          referredUserId: String(referredUserId),
          referredEmail,
          refCode,
          reason: outcome.reason,
        },
      );
      const { maybeDrainPendingAttributionQueue } =
        await import("@/lib/referral/pendingAttributionDrain");
      maybeDrainPendingAttributionQueue();
      return { ok: true, queued: true };
    }

    if (outcome.status === "skipped") {
      await serverLogger.warn(
        "Referral signup attribution skipped (terminal)",
        {
          referredUserId: String(referredUserId),
          referredEmail,
          refCode,
        },
      );
      return { ok: true, skipped: true };
    }

    const attached = outcome.status === "attached";

    if (attached) {
      await serverLogger.info(
        "Referral signup attribution succeeded",
        {
          referredUserId: String(referredUserId),
          referredEmail,
          refCode,
        },
      );
      // Bug 3 fix: refresh the referrer's dashboard stats immediately after
      // a successful attribution so the signup count is visible without
      // waiting for a reward event. Run fire-and-forget (non-blocking) so
      // we never delay the signup response.
      const attachedResult = outcome as { status: "attached" };
      void (async () => {
        try {
          // Resolve referrerId from the referral record by refCode
          const { getReferrerByCode } = await import(
            "@/lib/referral/consolidated/customerReferral"
          );
          const { connectToDatabase } = await import("@/lib/mongodb");
          const { db: freshDb } = await connectToDatabase();
          const referrer = await getReferrerByCode(freshDb, refCode);
          if (referrer?.userId) {
            await refreshReferralStatsForUser(freshDb, referrer.userId);
          }
        } catch (statsErr) {
          await serverLogger.warn(
            "Referral signup attribution: background stats refresh failed (non-blocking)",
            {
              referredUserId: String(referredUserId),
              error: statsErr instanceof Error ? statsErr.message : String(statsErr),
            },
          );
        }
      })();
      void attachedResult; // used above
    }

    return {
      ok: true,
      attached,
    };
  } catch (error) {
    const lastError = error instanceof Error ? error.message : String(error);

    await recordPendingAttributionCatchError(db, referredUserId, lastError);

    const pendingRow = await db
      .collection(REFERRAL_PENDING_ATTRIBUTIONS_COLLECTION)
      .findOne({ referredUserId }, { projection: { status: 1 } });

    // "processing": drain already holds an atomic claim on this row - treat as
    // deferred so callers don't log false errors while work is in flight.
    const alreadyQueued =
      pendingRow?.status === "pending" || pendingRow?.status === "processing";
    const createdNewPending = !pendingRow || pendingRow.status === "failed";

    if (createdNewPending) {
      await queuePendingReferralAttribution(
        db,
        {
          referredUserId,
          referredEmail,
          signupPlan,
          refCode,
          ipAddress: identity.ipAddress,
          fingerprintHash: identity.fingerprintHash,
          deviceId: identity.deviceId,
        },
        lastError,
      );
    }

    if (alreadyQueued || createdNewPending) {
      await serverLogger.warn(
        "Referral signup attribution deferred; pending queue will retry",
        {
          referredUserId: String(referredUserId),
          referredEmail,
          refCode,
          lastError,
          createdNewPending,
          alreadyQueued,
        },
      );
      const { maybeDrainPendingAttributionQueue } =
        await import("@/lib/referral/pendingAttributionDrain");
      maybeDrainPendingAttributionQueue();
      return { ok: true, queued: true };
    }

    await serverLogger.error(
      "Referral signup attribution failed; not queued",
      error instanceof Error ? error : new Error(String(error)),
      {
        referredUserId: String(referredUserId),
        referredEmail,
        refCode,
        lastError,
      },
    );

    return { ok: false, queued: false };
  }
}

/** Retries verification + reward enqueue after signup (e.g. Google). */
export async function processReferralVerificationWithRetry(
  db: Db,
  referredUserId: ObjectId,
): Promise<{ ok: boolean }> {
  try {
    await runWithRetry(() => processReferralVerification(db, referredUserId), {
      label: "referral_verification",
    });
    return { ok: true };
  } catch (error) {
    await serverLogger.error(
      "Referral verification/reward enqueue failed",
      error instanceof Error ? error : new Error(String(error)),
      { referredUserId: String(referredUserId) },
    );
    return { ok: false };
  }
}

/** Marks a referral verified and applies the reward. */
export async function processReferralVerification(
  db: Db,
  referredUserId: ObjectId,
): Promise<void> {
  const { markReferralVerified } = await import("@/lib/referral/applyReward");
  const { enqueueAndProcessSignupReward } =
    await import("@/lib/referral/referralJobs");

  const referralId = await markReferralVerified(db, referredUserId);
  if (!referralId) return;

  const referral = await findReferralById(db, referralId);
  if (
    referral?.status === "rejected" ||
    referral?.status === "fraud" ||
    referral?.status === "rewarded" ||
    // Prevent enqueueing a duplicate reward_signup job when this function is
    // called more than once for the same user (e.g. pending processor +
    // verify route both succeed). hasRewardTrigger checks the rewards array
    // so it returns true only after applyRewardCore has actually committed the
    // reward - safe guard against orphan job entries.
    hasRewardTrigger(referral ?? {}, "signup")
  ) {
    return;
  }

  await enqueueAndProcessSignupReward(db, referralId);
}
