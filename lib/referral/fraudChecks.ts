import type { Db } from "mongodb";
import { ObjectId } from "mongodb";
import {
  DUPLICATE_IP_SIGNUP_LIMIT,
  DUPLICATE_IP_WINDOW_MS,
} from "@/lib/referral/constants";
import { incrementCustomerReferralStat } from "@/lib/referral/consolidated/customerReferral";
import {
  countReferredSignupsByIp,
  findFlatReferralByReferredEmail,
  findFlatReferralByReferredUserId,
  findLatestUnconvertedClick,
  findReferrerUsedDevice,
  findSameDeviceReferralFromReferrer,
  markReferralClickConverted,
  pushReferredUserEntry,
  removeReferredUserEntryById,
  updateFlatReferralByEntryId,
  type ReferredUserEntry,
} from "@/lib/referral/consolidated/referrerBundleStorage";
import { normalizeReferralEmail } from "@/lib/referral/consolidated/types";
import type {
  FraudFlagType,
  ReferralFraudFlagEntry,
  ReferralStatus,
  SignupAttributionInput,
} from "@/lib/referral/collections";
import type { ReferrerContext } from "@/lib/referral/consolidated/types";
import { validateEmailDomain } from "@/lib/emailDomainValidator";
import { serverLogger } from "@/lib/serverLogger";

export interface FraudCheckResult {
  blocked: boolean;
  status: ReferralStatus;
  flags: Array<{
    flagType: FraudFlagType;
    description: string;
  }>;
}

export interface AttachReferralOnSignupResult {
  attached: boolean;
  referralId?: ObjectId;
  status?: ReferralStatus;
  /** Permanent failure (e.g. invalid ref code) - do not queue pending retries. */
  skipRetry?: boolean;
  reason?: string;
}

/** Signup-time country copied from customers.locations[0] when available. */
async function resolveReferredSignupCountry(
  db: Db,
  referredUserId: ObjectId,
): Promise<string | null> {
  try {
    const customer = await db
      .collection("customers")
      .findOne({ _id: referredUserId }, { projection: { locations: 1 } });
    const country = customer?.locations?.[0]?.country;
    if (typeof country !== "string") return null;
    const trimmed = country.trim();
    return trimmed.length > 0 ? trimmed : null;
  } catch (error) {
    await serverLogger.error(
      "Failed to resolve referred signup country",
      error instanceof Error ? error : new Error(String(error)),
      { referredUserId: referredUserId.toHexString() },
    );
    return null;
  }
}

export async function runReferralFraudChecks(
  db: Db,
  input: {
    referrer: ReferrerContext;
    referredUserId: ObjectId;
    referredEmail: string;
    ipAddress: string | null;
    fingerprintHash: string;
    deviceId: string | null;
  },
): Promise<FraudCheckResult> {
  const flags: FraudCheckResult["flags"] = [];

  if (input.referrer.userId.equals(input.referredUserId)) {
    return {
      blocked: true,
      status: "rejected",
      flags: [
        {
          flagType: "self_referral",
          description: "Referrer and referred user are the same account.",
        },
      ],
    };
  }

  if (input.referrer.email === normalizeReferralEmail(input.referredEmail)) {
    return {
      blocked: true,
      status: "rejected",
      flags: [
        {
          flagType: "self_referral",
          description: "Referrer email matches referred signup email.",
        },
      ],
    };
  }

  try {
    const emailValidation = await validateEmailDomain(
      normalizeReferralEmail(input.referredEmail),
      false,
    );
    if (!emailValidation.isValid) {
      const description =
        emailValidation.reason ||
        "Temporary or disposable email addresses are not eligible for referral rewards.";
      await serverLogger.securityEvent(
        "Referral attribution blocked: invalid or disposable email",
        {
          referredEmail: normalizeReferralEmail(input.referredEmail),
          isDisposable: emailValidation.isDisposable,
          validationMethod: emailValidation.validationMethod,
        },
      );
      return {
        blocked: true,
        status: "rejected",
        flags: [
          {
            flagType: emailValidation.isDisposable
              ? "disposable_email"
              : "manual",
            description,
          },
        ],
      };
    }
  } catch (error) {
    await serverLogger.error(
      "Referral fraud check failed; holding signup for review (manual - email validation unavailable)",
      error instanceof Error ? error : new Error(String(error)),
      { referredEmail: input.referredEmail },
    );
    flags.push({
      flagType: "manual",
      description:
        "Unable to verify referred user email domain (validation error); held for fraud review.",
    });
  }

  if (input.ipAddress) {
    try {
      const since = new Date(Date.now() - DUPLICATE_IP_WINDOW_MS);
      const ipSignupCount = await countReferredSignupsByIp(
        db,
        input.ipAddress,
        since,
      );
      if (ipSignupCount >= DUPLICATE_IP_SIGNUP_LIMIT) {
        flags.push({
          flagType: "duplicate_ip",
          description: `More than ${DUPLICATE_IP_SIGNUP_LIMIT} referral signups from IP ${input.ipAddress} within 24h.`,
        });
      }
    } catch (error) {
      await serverLogger.error(
        "Referral fraud check failed; holding signup for review (manual - IP check unavailable)",
        error instanceof Error ? error : new Error(String(error)),
        { ipAddress: input.ipAddress },
      );
      flags.push({
        flagType: "manual",
        description:
          "Unable to verify referral signup volume for this IP (database error); held for fraud review.",
      });
    }
  }

  if (input.deviceId) {
    try {
      const sameDeviceReferral = await findSameDeviceReferralFromReferrer(
        db,
        input.referrer,
        input.deviceId,
        input.referredUserId,
      );
      if (sameDeviceReferral) {
        flags.push({
          flagType: "same_device",
          description:
            "Referral signup uses the same trial device id as another referral from this referrer.",
        });
      }
    } catch (error) {
      await serverLogger.error(
        "Referral fraud check failed; holding signup for review (manual - referrer bundle device check unavailable)",
        error instanceof Error ? error : new Error(String(error)),
        { deviceId: input.deviceId },
      );
      flags.push({
        flagType: "manual",
        description:
          "Unable to verify device history for this referrer (database error); held for fraud review.",
      });
    }

    try {
      const referrerUsedDevice = await findReferrerUsedDevice(
        db,
        input.referrer.userId,
        input.deviceId,
      );
      if (referrerUsedDevice) {
        flags.push({
          flagType: "same_device",
          description:
            "Referred user device matches a device previously used by the referrer.",
        });
      }
    } catch (error) {
      await serverLogger.error(
        "Referral fraud check failed; holding signup for review (manual - referrer device history unavailable)",
        error instanceof Error ? error : new Error(String(error)),
        { deviceId: input.deviceId },
      );
      flags.push({
        flagType: "manual",
        description:
          "Unable to verify referrer device history (database error); held for fraud review.",
      });
    }
  }

  const hardBlock = flags.some(
    (f) => f.flagType === "self_referral" || f.flagType === "disposable_email",
  );
  const fraudReview = flags.length > 0;

  return {
    blocked: hardBlock,
    status: hardBlock ? "rejected" : fraudReview ? "fraud" : "signed_up",
    flags,
  };
}

function toFraudFlagEntries(
  flags: FraudCheckResult["flags"],
): ReferralFraudFlagEntry[] {
  const now = new Date();
  return flags.map((flag) => ({
    flagType: flag.flagType,
    description: flag.description,
    autoFlagged: true,
    reviewedBy: null,
    resolvedAt: null,
    createdAt: now,
  }));
}

class ReferredByConflictError extends Error {
  override name = "ReferredByConflictError";

  constructor(
    readonly currentCode: string,
    readonly requestedCode: string,
  ) {
    super("referred_by_conflict");
  }
}

function normalizeRefCode(refCode: string): string {
  return refCode.trim().toUpperCase();
}

function isCustomerNotFoundError(error: unknown): boolean {
  return (
    error instanceof Error && error.message.startsWith("customer_not_found:")
  );
}

function isCustomerReferredByNotSetError(error: unknown): boolean {
  return (
    error instanceof Error &&
    error.message.startsWith("customer_referred_by_not_set:")
  );
}

/** Stable pending lastError for customer referredBy sync failures. */
function resolveCustomerSyncQueueReason(error: unknown): string {
  if (isCustomerNotFoundError(error)) {
    return "customer_not_found";
  }
  if (isCustomerReferredByNotSetError(error)) {
    return "customer_referred_by_not_set";
  }
  return "customer_referred_by_sync_failed";
}

async function rollbackOrphanReferralBundleEntry(
  db: Db,
  referredEntryId: ObjectId,
  refCode: string,
): Promise<void> {
  try {
    const removed = await removeReferredUserEntryById(db, referredEntryId);
    if (!removed) {
      await serverLogger.warn(
        "Referral attribution rollback: referred bundle entry not found",
        {
          refCode,
          referralEntryId: referredEntryId.toHexString(),
        },
      );
    }
  } catch (error) {
    await serverLogger.error(
      "Referral attribution rollback failed; orphan bundle entry may remain",
      error instanceof Error ? error : new Error(String(error)),
      {
        refCode,
        referralEntryId: referredEntryId.toHexString(),
      },
    );
  }
}

async function readCustomerReferredByCode(
  db: Db,
  referredUserId: ObjectId,
): Promise<string | null> {
  const customer = await db
    .collection("customers")
    .findOne({ _id: referredUserId }, { projection: { referredBy: 1 } });
  if (!customer) {
    throw new Error(`customer_not_found:${referredUserId.toHexString()}`);
  }
  if (typeof customer.referredBy !== "string") {
    return null;
  }
  const trimmed = customer.referredBy.trim();
  return trimmed ? trimmed.toUpperCase() : null;
}

/** Ensures signup ref can be assigned without overwriting a different existing code. */
async function assertCustomerReferredByAssignable(
  db: Db,
  referredUserId: ObjectId,
  refCode: string,
): Promise<void> {
  const code = normalizeRefCode(refCode);
  const current = await readCustomerReferredByCode(db, referredUserId);
  if (current && current !== code) {
    throw new ReferredByConflictError(current, code);
  }
}

async function ensureCustomerReferredByField(
  db: Db,
  referredUserId: ObjectId,
  refCode: string,
): Promise<void> {
  const code = normalizeRefCode(refCode);
  const current = await readCustomerReferredByCode(db, referredUserId);

  if (current === code) {
    return;
  }

  if (current) {
    throw new ReferredByConflictError(current, code);
  }

  const result = await db.collection("customers").updateOne(
    {
      _id: referredUserId,
      $or: [
        { referredBy: { $exists: false } },
        { referredBy: null },
        { referredBy: "" },
      ],
    },
    { $set: { referredBy: code } },
  );

  if (result.matchedCount === 0) {
    const now = await readCustomerReferredByCode(db, referredUserId);
    if (now === code) {
      return;
    }
    if (now) {
      throw new ReferredByConflictError(now, code);
    }
    throw new Error(
      `customer_referred_by_not_set:${referredUserId.toHexString()}`,
    );
  }
}

function shouldConvertClickForEntry(
  entry: {
    click?: { converted?: boolean };
    clickId?: ObjectId | null;
  },
  recentClickId: ObjectId,
): boolean {
  if (entry.click?.converted) {
    return false;
  }
  if (!entry.clickId) {
    return true;
  }
  return entry.clickId.equals(recentClickId);
}

async function tryConvertReferralClick(
  db: Db,
  referrerEmail: string,
  referralEntryId: ObjectId,
  clickId: ObjectId,
  refCode: string,
): Promise<boolean> {
  try {
    await markReferralClickConverted(db, referrerEmail, clickId);
    await updateFlatReferralByEntryId(db, referralEntryId, {
      "click.converted": true,
    });
    return true;
  } catch (error) {
    await serverLogger.warn(
      "Referral click conversion failed; referral row kept",
      {
        refCode,
        referralEntryId: referralEntryId.toHexString(),
        clickId: clickId.toHexString(),
        error: error instanceof Error ? error.message : String(error),
      },
    );
    return false;
  }
}

async function tryIncrementReferrerSignupStat(
  db: Db,
  referrerUserId: ObjectId,
  fraud: FraudCheckResult,
  refCode: string,
): Promise<void> {
  if (fraud.blocked || fraud.status === "fraud") {
    return;
  }
  try {
    await incrementCustomerReferralStat(db, referrerUserId, {
      totalSignups: 1,
    });
  } catch (error) {
    await serverLogger.warn(
      "Referral referrer signup stat increment failed; referral row kept",
      {
        refCode,
        referrerUserId: referrerUserId.toHexString(),
        error: error instanceof Error ? error.message : String(error),
      },
    );
  }
}

async function queueSignupAttributionFailure(
  db: Db,
  input: SignupAttributionInput,
  lastError: string,
): Promise<void> {
  if (!input.refCode?.trim()) return;

  const { queuePendingReferralAttribution } =
    await import("@/lib/referral/pendingAttribution");
  await queuePendingReferralAttribution(
    db,
    {
      referredUserId: input.referredUserId,
      referredEmail: normalizeReferralEmail(input.referredEmail),
      signupPlan: input.signupPlan,
      refCode: input.refCode.trim().toUpperCase(),
      ipAddress: input.ipAddress,
      fingerprintHash: input.fingerprintHash,
      deviceId: input.deviceId,
    },
    lastError,
  );
  await serverLogger.warn("Queued referral signup attribution for retry", {
    referredUserId: input.referredUserId.toHexString(),
    lastError,
  });
}

export async function attachReferralOnSignup(
  db: Db,
  input: SignupAttributionInput,
): Promise<AttachReferralOnSignupResult> {
  if (!input.refCode) {
    return { attached: false, skipRetry: true, reason: "missing_ref_code" };
  }

  const { getReferrerByCode } =
    await import("@/lib/referral/consolidated/customerReferral");

  let referrer: ReferrerContext | null = null;
  try {
    referrer = await getReferrerByCode(db, input.refCode);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await serverLogger.error(
      "Referral attribution skipped: getReferrerByCode failed",
      error instanceof Error ? error : new Error(message),
      { refCode: input.refCode },
    );
    await queueSignupAttributionFailure(db, input, "referrer_lookup_failed");
    return { attached: false, reason: "referrer_lookup_failed" };
  }
  if (!referrer) {
    await serverLogger.warn(
      "Unknown referral code; skipping attribution and retry",
      {
        refCode: input.refCode.trim().toUpperCase(),
      },
    );
    return {
      attached: false,
      skipRetry: true,
      reason: "invalid_ref_code",
    };
  }

  try {
    const { ensureCustomerReferralProfile } =
      await import("@/lib/referral/consolidated/customerReferral");
    await ensureCustomerReferralProfile(
      db,
      referrer.userId,
      referrer.email,
      referrer.code,
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await serverLogger.error(
      "Referral attribution skipped: ensureCustomerReferralProfile failed",
      error instanceof Error ? error : new Error(message),
      { refCode: referrer.code },
    );
    await queueSignupAttributionFailure(
      db,
      input,
      "referrer_profile_ensure_failed",
    );
    return { attached: false, reason: "referrer_profile_ensure_failed" };
  }

  const referredEmail = normalizeReferralEmail(input.referredEmail);

  let recentClick: Awaited<ReturnType<typeof findLatestUnconvertedClick>> =
    null;
  try {
    // Bug 1 fix: pass deviceId as a fallback so attribution succeeds even
    // when the trial_device_id cookie wasn't received in time for the signup
    // request (cookie set during the /r/[code] redirect, not yet flushed).
    recentClick = await findLatestUnconvertedClick(
      db,
      referrer.code,
      input.fingerprintHash,
      input.deviceId,
    );
  } catch (error) {
    await serverLogger.error(
      "Referral attribution skipped: findLatestUnconvertedClick failed",
      error instanceof Error ? error : new Error(String(error)),
      { refCode: referrer.code },
    );
    await queueSignupAttributionFailure(db, input, "click_lookup_failed");
    return { attached: false, reason: "click_lookup_failed" };
  }

  let existing: Awaited<ReturnType<typeof findFlatReferralByReferredUserId>> =
    null;
  try {
    existing =
      (await findFlatReferralByReferredUserId(db, input.referredUserId)) ??
      (await findFlatReferralByReferredEmail(db, referredEmail));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await serverLogger.error(
      "Referral attribution skipped: existing referral lookup failed",
      error instanceof Error ? error : new Error(message),
      { referredUserId: input.referredUserId.toHexString() },
    );
    await queueSignupAttributionFailure(
      db,
      input,
      "existing_referral_lookup_failed",
    );
    return { attached: false, reason: "existing_referral_lookup_failed" };
  }
  if (existing?._id) {
    try {
      await ensureCustomerReferredByField(
        db,
        input.referredUserId,
        input.refCode,
      );
    } catch (error) {
      if (error instanceof ReferredByConflictError) {
        await serverLogger.warn(
          "Referral attribution: existing referral but customer referredBy conflicts with signup ref",
          {
            referredUserId: input.referredUserId.toHexString(),
            current: error.currentCode,
            requested: error.requestedCode,
          },
        );
        return {
          attached: false,
          skipRetry: true,
          reason: "referred_by_conflict",
        };
      }
      const queueReason = resolveCustomerSyncQueueReason(error);
      await serverLogger.error(
        "Referral attribution: existing referral found but customer referredBy sync failed",
        error instanceof Error ? error : new Error(String(error)),
        {
          referredUserId: input.referredUserId.toHexString(),
          queueReason,
        },
      );
      await queueSignupAttributionFailure(db, input, queueReason);
      return { attached: false, reason: queueReason };
    }
    if (
      recentClick?._id &&
      shouldConvertClickForEntry(existing, recentClick._id)
    ) {
      await tryConvertReferralClick(
        db,
        referrer.email,
        existing._id,
        recentClick._id,
        referrer.code,
      );
    }

    return {
      attached: true,
      referralId: existing._id,
      status: existing.status,
    };
  }

  if (!recentClick?._id) {
    await serverLogger.warn(
      "Referral attribution blocked: signup without a tracked referral link click",
      {
        refCode: referrer.code,
        referredUserId: input.referredUserId.toHexString(),
        referredEmail,
      },
    );
    return {
      attached: false,
      skipRetry: true,
      reason: "no_matching_click",
    };
  }

  const now = new Date();

  const fraud = await runReferralFraudChecks(db, {
    referrer,
    referredUserId: input.referredUserId,
    referredEmail,
    ipAddress: input.ipAddress,
    fingerprintHash: input.fingerprintHash,
    deviceId: input.deviceId,
  });

  try {
    await assertCustomerReferredByAssignable(
      db,
      input.referredUserId,
      input.refCode,
    );
  } catch (error) {
    if (error instanceof ReferredByConflictError) {
      await serverLogger.warn(
        "Referral attribution blocked: customer referredBy conflicts with signup ref",
        {
          referredUserId: input.referredUserId.toHexString(),
          current: error.currentCode,
          requested: error.requestedCode,
        },
      );
      return {
        attached: false,
        skipRetry: true,
        reason: "referred_by_conflict",
      };
    }
    // assertCustomerReferredByAssignable only reads customer + conflict check;
    // customer_referred_by_not_set is raised later by ensureCustomerReferredByField.
    if (isCustomerNotFoundError(error)) {
      await serverLogger.error(
        "Referral attribution: customer missing before bundle write",
        error instanceof Error ? error : new Error(String(error)),
        { referredUserId: input.referredUserId.toHexString() },
      );
      await queueSignupAttributionFailure(db, input, "customer_not_found");
      return { attached: false, reason: "customer_not_found" };
    }
    throw error;
  }

  const referredSignupCountry = await resolveReferredSignupCountry(
    db,
    input.referredUserId,
  );

  const fraudFlags = toFraudFlagEntries(fraud.flags);
  const clickSnapshot = {
    fingerprintHash: input.fingerprintHash,
    ipAddress: input.ipAddress || "",
    deviceId: input.deviceId,
    converted: false,
  };

  const referredEntryId = new ObjectId();
  const referredEntry: ReferredUserEntry = {
    _id: referredEntryId,
    referredEmail,
    referredUserId: input.referredUserId,
    status: fraud.status,
    signupPlan: input.signupPlan,
    clickedAt: recentClick.clickedAt,
    signedUpAt: now,
    verifiedAt: null,
    rewardedAt: null,
    click: clickSnapshot,
    rewards: [],
    jobs: [],
    fraudFlags,
    ipAddress: input.ipAddress,
    fingerprintHash: input.fingerprintHash,
    deviceId: input.deviceId,
    clickId: recentClick._id,
    country: referredSignupCountry,
  };

  try {
    await pushReferredUserEntry(db, referrer, referredEntry);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await serverLogger.error(
      "Referral attribution bundle write failed; queued for retry",
      error instanceof Error ? error : new Error(message),
      { referredUserId: input.referredUserId.toHexString() },
    );
    await queueSignupAttributionFailure(db, input, "referral_write_failed");
    return { attached: false, reason: "referral_write_failed" };
  }

  try {
    await ensureCustomerReferredByField(
      db,
      input.referredUserId,
      input.refCode,
    );
  } catch (error) {
    if (error instanceof ReferredByConflictError) {
      await serverLogger.warn(
        "Referral attribution: bundle row exists but customer referredBy conflicts with signup ref",
        {
          referredUserId: input.referredUserId.toHexString(),
          referralEntryId: referredEntryId.toHexString(),
          current: error.currentCode,
          requested: error.requestedCode,
        },
      );
      await rollbackOrphanReferralBundleEntry(
        db,
        referredEntryId,
        referrer.code,
      );
      return {
        attached: false,
        skipRetry: true,
        reason: "referred_by_conflict",
      };
    }
    // Keep bundle row for pending retry (existing-referral path completes sync on drain).
    const queueReason = resolveCustomerSyncQueueReason(error);
    await serverLogger.error(
      "Referral attribution: bundle write succeeded but customer referredBy sync failed",
      error instanceof Error ? error : new Error(String(error)),
      {
        referredUserId: input.referredUserId.toHexString(),
        referralEntryId: referredEntryId.toHexString(),
        queueReason,
      },
    );
    await queueSignupAttributionFailure(db, input, queueReason);
    return { attached: false, reason: queueReason };
  }

  if (recentClick._id) {
    await tryConvertReferralClick(
      db,
      referrer.email,
      referredEntryId,
      recentClick._id,
      referrer.code,
    );
  }

  await tryIncrementReferrerSignupStat(
    db,
    referrer.userId,
    fraud,
    referrer.code,
  );

  return {
    attached: true,
    referralId: referredEntryId,
    status: fraud.status,
  };
}
