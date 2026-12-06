import type { Db } from "mongodb";
import { ObjectId } from "mongodb";
import {
  CLICK_DEDUP_WINDOW_MS,
  REFERRAL_COLLECTIONS,
} from "@/lib/referral/constants";
import type {
  PlanKey,
  ReferralClickDoc,
  ReferralDoc,
  ReferralFraudFlagEntry,
  ReferralJobEntry,
  ReferralRewardEntry,
  ReferralStatus,
} from "@/lib/referral/collections";
import type {
  ReferralClickSnapshot,
  ReferrerContext,
} from "@/lib/referral/consolidated/types";
import { normalizeReferralEmail } from "@/lib/referral/consolidated/types";
import type { RequestIdentity } from "@/lib/referral/collections";

function isMongoDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code: number }).code === 11000
  );
}

/** Winner's bundle may not be visible immediately after a duplicate-key race. */
async function refetchBundleAfterDuplicateKey<T extends { _id?: ObjectId }>(
  fetch: () => Promise<T | null>,
): Promise<T & { _id: ObjectId }> {
  const retryDelaysMs = [0, 25, 75];
  for (const delayMs of retryDelaysMs) {
    if (delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
    const doc = await fetch();
    if (doc?._id) {
      return doc as T & { _id: ObjectId };
    }
  }
  const err = new Error("Referrer bundle not found after duplicate key insert");
  const { serverLogger } = await import("@/lib/serverLogger");
  await serverLogger.error(err.message, err);
  throw err;
}

export interface ReferralClickEntry {
  _id: ObjectId;
  ipAddress: string;
  userAgent: string;
  fingerprintHash: string;
  deviceId: string | null;
  clickedAt: Date;
  converted: boolean;
}

export interface ReferrerClicksBundleDoc {
  _id?: ObjectId;
  referrerId: ObjectId;
  referrerEmail: string;
  refCode: string;
  lastClickAt?: Date;
  clicks: ReferralClickEntry[];
}

export interface ReferredUserEntry {
  _id: ObjectId;
  referredUserId: ObjectId;
  referredEmail: string;
  status: ReferralStatus;
  signupPlan: PlanKey | null;
  clickedAt: Date;
  signedUpAt: Date | null;
  verifiedAt: Date | null;
  rewardedAt: Date | null;
  click: ReferralClickSnapshot;
  rewards: ReferralRewardEntry[];
  fraudFlags: ReferralFraudFlagEntry[];
  jobs?: ReferralJobEntry[];
  ipAddress?: string | null;
  fingerprintHash?: string | null;
  deviceId?: string | null;
  clickId?: ObjectId | null;
  /** Signup-time country from customers.locations[0] */
  country?: string | null;
}

export interface ReferrerReferralsBundleDoc {
  _id?: ObjectId;
  referrerId: ObjectId;
  referrerEmail: string;
  refCode: string;
  updatedAt?: Date;
  referred: ReferredUserEntry[];
}

export type FlatReferralView = ReferralDoc & {
  _id: ObjectId;
  referrerId: ObjectId;
  referrerEmail: string;
  refCode: string;
};

function asObjectId(value: unknown): ObjectId | null {
  if (!value) return null;
  try {
    return new ObjectId(String(value));
  } catch {
    return null;
  }
}

export function isReferrerClicksBundle(
  doc: Record<string, unknown> | null | undefined,
): boolean {
  return Array.isArray(doc?.clicks);
}

export function isReferrerReferralsBundle(
  doc: Record<string, unknown> | null | undefined,
): boolean {
  return Array.isArray(doc?.referred);
}

export function isLegacyFlatReferralDoc(
  doc: Record<string, unknown> | null | undefined,
): boolean {
  return !!doc?.referredEmail && !isReferrerReferralsBundle(doc);
}

export function flattenReferredEntry(
  bundle: Pick<
    ReferrerReferralsBundleDoc,
    "referrerId" | "referrerEmail" | "refCode"
  >,
  entry: ReferredUserEntry,
): FlatReferralView {
  return {
    _id: entry._id,
    referrerId: bundle.referrerId,
    referrerEmail: bundle.referrerEmail,
    refCode: bundle.refCode,
    referredEmail: entry.referredEmail,
    referredUserId: entry.referredUserId,
    status: entry.status,
    signupPlan: entry.signupPlan,
    clickedAt: entry.clickedAt,
    signedUpAt: entry.signedUpAt,
    verifiedAt: entry.verifiedAt,
    rewardedAt: entry.rewardedAt,
    click: entry.click,
    rewards: entry.rewards,
    fraudFlags: entry.fraudFlags,
    jobs: entry.jobs,
    ipAddress: entry.ipAddress,
    fingerprintHash: entry.fingerprintHash,
    deviceId: entry.deviceId,
    clickId: entry.clickId,
  };
}

export function flattenLegacyReferral(
  doc: Record<string, unknown>,
): FlatReferralView {
  return doc as unknown as FlatReferralView;
}

export async function findReferrerClicksBundle(
  db: Db,
  referrerEmail: string,
): Promise<ReferrerClicksBundleDoc | null> {
  const email = normalizeReferralEmail(referrerEmail);
  const doc = await db.collection(REFERRAL_COLLECTIONS.clicks).findOne({
    referrerEmail: email,
  });
  return doc as ReferrerClicksBundleDoc | null;
}

export async function findReferrerReferralsBundle(
  db: Db,
  referrerEmail: string,
): Promise<ReferrerReferralsBundleDoc | null> {
  const email = normalizeReferralEmail(referrerEmail);
  const doc = await db.collection(REFERRAL_COLLECTIONS.referrals).findOne({
    referrerEmail: email,
    referred: { $exists: true },
  });
  return doc as ReferrerReferralsBundleDoc | null;
}

export async function findFlatReferralByReferredEmail(
  db: Db,
  referredEmail: string,
): Promise<FlatReferralView | null> {
  const email = normalizeReferralEmail(referredEmail);

  const bundle = await db.collection(REFERRAL_COLLECTIONS.referrals).findOne({
    "referred.referredEmail": email,
  });
  if (bundle && isReferrerReferralsBundle(bundle as Record<string, unknown>)) {
    const b = bundle as ReferrerReferralsBundleDoc;
    const entry = (b.referred ?? []).find(
      (r) => normalizeReferralEmail(r.referredEmail) === email,
    );
    if (entry) return flattenReferredEntry(b, entry);
  }

  const legacy = await db.collection(REFERRAL_COLLECTIONS.referrals).findOne({
    referredEmail: email,
  });
  if (legacy && isLegacyFlatReferralDoc(legacy as Record<string, unknown>)) {
    return flattenLegacyReferral(legacy as Record<string, unknown>);
  }

  return null;
}

export async function findFlatReferralByReferredUserId(
  db: Db,
  referredUserId: ObjectId,
): Promise<FlatReferralView | null> {
  const bundle = await db.collection(REFERRAL_COLLECTIONS.referrals).findOne({
    "referred.referredUserId": referredUserId,
  });
  if (bundle && isReferrerReferralsBundle(bundle as Record<string, unknown>)) {
    const b = bundle as ReferrerReferralsBundleDoc;
    const entry = (b.referred ?? []).find((r) =>
      asObjectId(r.referredUserId)?.equals(referredUserId),
    );
    if (entry) return flattenReferredEntry(b, entry);
  }

  const legacy = await db.collection(REFERRAL_COLLECTIONS.referrals).findOne({
    referredUserId,
  });
  if (legacy && isLegacyFlatReferralDoc(legacy as Record<string, unknown>)) {
    return flattenLegacyReferral(legacy as Record<string, unknown>);
  }

  return null;
}

export async function findFlatReferralByEntryId(
  db: Db,
  referredEntryId: ObjectId,
): Promise<FlatReferralView | null> {
  const bundle = await db.collection(REFERRAL_COLLECTIONS.referrals).findOne({
    "referred._id": referredEntryId,
  });
  if (bundle && isReferrerReferralsBundle(bundle as Record<string, unknown>)) {
    const b = bundle as ReferrerReferralsBundleDoc;
    const entry = (b.referred ?? []).find((r) =>
      asObjectId(r._id)?.equals(referredEntryId),
    );
    if (entry) return flattenReferredEntry(b, entry);
  }

  const legacy = await db.collection(REFERRAL_COLLECTIONS.referrals).findOne({
    _id: referredEntryId,
    referredEmail: { $exists: true },
  });
  if (legacy && isLegacyFlatReferralDoc(legacy as Record<string, unknown>)) {
    return flattenLegacyReferral(legacy as Record<string, unknown>);
  }

  return null;
}

export async function findReferredEntryIdByJobId(
  db: Db,
  jobId: ObjectId,
): Promise<ObjectId | null> {
  const bundle = await db
    .collection(REFERRAL_COLLECTIONS.referrals)
    .findOne({ "referred.jobs._id": jobId }, { projection: { referred: 1 } });
  if (bundle && isReferrerReferralsBundle(bundle as Record<string, unknown>)) {
    for (const entry of (bundle as ReferrerReferralsBundleDoc).referred ?? []) {
      if ((entry.jobs ?? []).some((j) => asObjectId(j._id)?.equals(jobId))) {
        return asObjectId(entry._id);
      }
    }
  }

  const legacy = await db
    .collection(REFERRAL_COLLECTIONS.referrals)
    .findOne({ "jobs._id": jobId }, { projection: { _id: 1 } });
  return legacy?._id ? (legacy._id as ObjectId) : null;
}

function findRecentClickInBundle(
  bundle: ReferrerClicksBundleDoc,
  fingerprintHash: string,
  ipAddress: string,
  windowStart: Date,
): ReferralClickEntry | null {
  const clicks = [...(bundle.clicks ?? [])].sort(
    (a, b) => b.clickedAt.getTime() - a.clickedAt.getTime(),
  );
  return (
    clicks.find(
      (c) =>
        c.fingerprintHash === fingerprintHash &&
        (c.ipAddress || "") === (ipAddress || "") &&
        c.clickedAt >= windowStart,
    ) ?? null
  );
}

/**
 * Bug fix: now returns the existing click's _id when deduped so the caller
 * can reuse the original clickId for conversion marking instead of creating
 * a new (phantom) ObjectId.
 */
export async function findRecentDuplicateClick(
  db: Db,
  referrer: ReferrerContext,
  identity: RequestIdentity,
): Promise<{ deduped: boolean; existingClickId?: ObjectId }> {
  const windowStart = new Date(Date.now() - CLICK_DEDUP_WINDOW_MS);
  const bundle = await findReferrerClicksBundle(db, referrer.email);
  if (bundle) {
    const hit = findRecentClickInBundle(
      bundle,
      identity.fingerprintHash,
      identity.ipAddress || "",
      windowStart,
    );
    return { deduped: !!hit, existingClickId: hit?._id };
  }

  const legacy = await db.collection(REFERRAL_COLLECTIONS.clicks).findOne({
    refCode: referrer.code,
    fingerprintHash: identity.fingerprintHash,
    clickedAt: { $gte: windowStart },
    ipAddress: identity.ipAddress || "",
  });
  return {
    deduped: !!legacy,
    existingClickId: legacy?._id ? (legacy._id as ObjectId) : undefined,
  };
}

function legacyClickDocToEntry(
  doc: Record<string, unknown>,
): ReferralClickEntry | null {
  if (!doc._id || !doc.clickedAt) return null;
  return {
    _id: doc._id as ObjectId,
    ipAddress: String(doc.ipAddress ?? ""),
    userAgent: String(doc.userAgent ?? ""),
    fingerprintHash: String(doc.fingerprintHash ?? ""),
    deviceId: (doc.deviceId as string | null) ?? null,
    clickedAt: doc.clickedAt as Date,
    converted: !!doc.converted,
  };
}

async function loadLegacyFlatClicksForReferrer(
  db: Db,
  referrerEmail: string,
  refCode: string,
): Promise<ReferralClickEntry[]> {
  const email = normalizeReferralEmail(referrerEmail);
  const legacy = await db
    .collection(REFERRAL_COLLECTIONS.clicks)
    .find({
      $or: [{ referrerEmail: email }, { refCode }],
      clickedAt: { $exists: true },
      clicks: { $exists: false },
    })
    .toArray();

  return legacy
    .map((doc) => legacyClickDocToEntry(doc as Record<string, unknown>))
    .filter((c): c is ReferralClickEntry => !!c);
}

async function ensureReferrerClicksBundle(
  db: Db,
  referrer: ReferrerContext,
): Promise<ReferrerClicksBundleDoc & { _id: ObjectId }> {
  const existing = await findReferrerClicksBundle(db, referrer.email);
  if (existing?._id) {
    return existing as ReferrerClicksBundleDoc & { _id: ObjectId };
  }

  const now = new Date();
  const legacyClicks = await loadLegacyFlatClicksForReferrer(
    db,
    referrer.email,
    referrer.code,
  );

  const doc = {
    referrerId: referrer.userId,
    referrerEmail: referrer.email,
    refCode: referrer.code,
    lastClickAt: legacyClicks[0]?.clickedAt ?? now,
    clicks: legacyClicks,
  };

  try {
    const insert = await db
      .collection(REFERRAL_COLLECTIONS.clicks)
      .insertOne(doc);

    if (legacyClicks.length) {
      await db.collection(REFERRAL_COLLECTIONS.clicks).deleteMany({
        _id: { $in: legacyClicks.map((c) => c._id) },
        clicks: { $exists: false },
      });
    }

    return {
      _id: insert.insertedId,
      ...doc,
    };
  } catch (error) {
    if (isMongoDuplicateKeyError(error)) {
      return refetchBundleAfterDuplicateKey(() =>
        findReferrerClicksBundle(db, referrer.email),
      );
    }
    throw error;
  }
}

export async function appendReferralClick(
  db: Db,
  referrer: ReferrerContext,
  identity: RequestIdentity,
): Promise<{ clickId: ObjectId; deduped: boolean }> {
  const { deduped, existingClickId } = await findRecentDuplicateClick(
    db,
    referrer,
    identity,
  );

  // Bug fix (Bug 7): When a click from this device/fingerprint was already
  // recorded within the dedup window, return the existing click's ID and skip
  // the $push. Previously a new entry was always written regardless, causing
  // unbounded bundle growth and potentially returning the wrong clickId for
  // conversion marking.
  if (deduped && existingClickId) {
    return { clickId: existingClickId, deduped: true };
  }

  const now = new Date();
  const clickId = new ObjectId();
  const entry: ReferralClickEntry = {
    _id: clickId,
    ipAddress: identity.ipAddress || "",
    userAgent: identity.userAgent,
    fingerprintHash: identity.fingerprintHash,
    deviceId: identity.deviceId,
    clickedAt: now,
    converted: false,
  };

  const bundle = await ensureReferrerClicksBundle(db, referrer);

  await db
    .collection(REFERRAL_COLLECTIONS.clicks)
    .updateOne({ _id: bundle._id }, {
      $push: { clicks: entry },
      $set: { lastClickAt: now, refCode: referrer.code },
    } as Record<string, unknown>);

  return { clickId, deduped: false };
}

export async function findLatestUnconvertedClick(
  db: Db,
  refCode: string,
  fingerprintHash: string,
  deviceId?: string | null,
): Promise<{ _id: ObjectId; clickedAt: Date } | null> {
  const code = refCode.trim().toUpperCase();

  // Primary match: fingerprintHash (SHA-256 of deviceId|ipAddress) - most
  // precise, used when the device cookie was delivered before the signup call.
  const bundle = await db.collection(REFERRAL_COLLECTIONS.clicks).findOne({
    refCode: code,
    clicks: {
      $elemMatch: { fingerprintHash, converted: false },
    },
  });
  if (bundle && isReferrerClicksBundle(bundle as Record<string, unknown>)) {
    const clicks = [...((bundle as ReferrerClicksBundleDoc).clicks ?? [])]
      .filter((c) => c.fingerprintHash === fingerprintHash && !c.converted)
      .sort((a, b) => b.clickedAt.getTime() - a.clickedAt.getTime());
    if (clicks[0]?._id) {
      return { _id: clicks[0]._id, clickedAt: clicks[0].clickedAt };
    }
  }

  const legacy = (await db
    .collection(REFERRAL_COLLECTIONS.clicks)
    .findOne(
      { refCode: code, fingerprintHash, converted: false },
      { sort: { clickedAt: -1 } },
    )) as ReferralClickDoc | null;
  if (legacy?._id) {
    return { _id: legacy._id as ObjectId, clickedAt: legacy.clickedAt };
  }

  // Bug 1 fallback: when fingerprintHash does not match (the trial_device_id
  // cookie was set during the /r/[code] redirect but was not yet sent by the
  // browser on the subsequent /api/auth/register request), try matching by
  // deviceId alone. The device token is a long random string (≥8 chars) so
  // false-positive matches across different users are negligibly unlikely.
  if (deviceId) {
    const bundleByDevice = await db
      .collection(REFERRAL_COLLECTIONS.clicks)
      .findOne({
        refCode: code,
        clicks: {
          $elemMatch: { deviceId, converted: false },
        },
      });
    if (
      bundleByDevice &&
      isReferrerClicksBundle(bundleByDevice as Record<string, unknown>)
    ) {
      const clicks = [
        ...((bundleByDevice as ReferrerClicksBundleDoc).clicks ?? []),
      ]
        .filter((c) => c.deviceId === deviceId && !c.converted)
        .sort((a, b) => b.clickedAt.getTime() - a.clickedAt.getTime());
      if (clicks[0]?._id) {
        return { _id: clicks[0]._id, clickedAt: clicks[0].clickedAt };
      }
    }

    const legacyByDevice = (await db
      .collection(REFERRAL_COLLECTIONS.clicks)
      .findOne(
        { refCode: code, deviceId, converted: false },
        { sort: { clickedAt: -1 } },
      )) as (ReferralClickDoc & { deviceId?: string | null }) | null;
    if (legacyByDevice?._id) {
      return {
        _id: legacyByDevice._id as ObjectId,
        clickedAt: legacyByDevice.clickedAt,
      };
    }
  }

  return null;
}

export async function markReferralClickConverted(
  db: Db,
  referrerEmail: string,
  clickId: ObjectId,
): Promise<void> {
  const email = normalizeReferralEmail(referrerEmail);
  const bundle = await findReferrerClicksBundle(db, email);
  if (bundle?._id) {
    await db
      .collection(REFERRAL_COLLECTIONS.clicks)
      .updateOne(
        { _id: bundle._id, "clicks._id": clickId },
        { $set: { "clicks.$[c].converted": true } },
        { arrayFilters: [{ "c._id": clickId }] },
      );
    return;
  }

  await db
    .collection(REFERRAL_COLLECTIONS.clicks)
    .updateOne({ _id: clickId }, { $set: { converted: true } });
}

function legacyDocToReferredEntry(
  doc: Record<string, unknown>,
): ReferredUserEntry | null {
  if (!doc.referredEmail || !doc._id) return null;
  return {
    _id: doc._id as ObjectId,
    referredUserId: (doc.referredUserId as ObjectId) ?? new ObjectId(),
    referredEmail: normalizeReferralEmail(String(doc.referredEmail)),
    status: doc.status as ReferralStatus,
    signupPlan: (doc.signupPlan as PlanKey | null) ?? null,
    clickedAt: (doc.clickedAt as Date) ?? new Date(),
    signedUpAt: (doc.signedUpAt as Date | null) ?? null,
    verifiedAt: (doc.verifiedAt as Date | null) ?? null,
    rewardedAt: (doc.rewardedAt as Date | null) ?? null,
    click: (doc.click as ReferralClickSnapshot) ?? {
      fingerprintHash: String(doc.fingerprintHash ?? ""),
      ipAddress: String(doc.ipAddress ?? ""),
      deviceId: (doc.deviceId as string | null) ?? null,
      converted: !!doc.clickId,
    },
    rewards: (doc.rewards as ReferralRewardEntry[]) ?? [],
    fraudFlags: (doc.fraudFlags as ReferralFraudFlagEntry[]) ?? [],
    jobs: (doc.jobs as ReferralJobEntry[]) ?? [],
    ipAddress: (doc.ipAddress as string | null) ?? null,
    fingerprintHash: (doc.fingerprintHash as string | null) ?? null,
    deviceId: (doc.deviceId as string | null) ?? null,
    clickId: (doc.clickId as ObjectId | null) ?? null,
  };
}

async function loadLegacyFlatReferralsForReferrer(
  db: Db,
  referrerEmail: string,
  referrerId: ObjectId,
): Promise<ReferredUserEntry[]> {
  const email = normalizeReferralEmail(referrerEmail);
  const legacy = await db
    .collection(REFERRAL_COLLECTIONS.referrals)
    .find({
      $or: [{ referrerEmail: email }, { referrerId }],
      referredEmail: { $exists: true },
      referred: { $exists: false },
    })
    .toArray();

  return legacy
    .map((doc) => legacyDocToReferredEntry(doc as Record<string, unknown>))
    .filter((e): e is ReferredUserEntry => !!e);
}

async function ensureReferrerReferralsBundle(
  db: Db,
  referrer: ReferrerContext,
): Promise<ReferrerReferralsBundleDoc & { _id: ObjectId }> {
  const existing = await findReferrerReferralsBundle(db, referrer.email);
  if (existing?._id) {
    return existing as ReferrerReferralsBundleDoc & { _id: ObjectId };
  }

  const now = new Date();
  const legacyEntries = await loadLegacyFlatReferralsForReferrer(
    db,
    referrer.email,
    referrer.userId,
  );

  const doc = {
    referrerId: referrer.userId,
    referrerEmail: referrer.email,
    refCode: referrer.code,
    updatedAt: now,
    referred: legacyEntries,
  };

  try {
    const insert = await db
      .collection(REFERRAL_COLLECTIONS.referrals)
      .insertOne(doc);

    if (legacyEntries.length) {
      const legacyIds = legacyEntries.map((e) => e._id);
      await db.collection(REFERRAL_COLLECTIONS.referrals).deleteMany({
        _id: { $in: legacyIds },
        referred: { $exists: false },
      });
    }

    return {
      _id: insert.insertedId,
      ...doc,
    };
  } catch (error) {
    if (isMongoDuplicateKeyError(error)) {
      return refetchBundleAfterDuplicateKey(() =>
        findReferrerReferralsBundle(db, referrer.email),
      );
    }
    throw error;
  }
}

export async function pushReferredUserEntry(
  db: Db,
  referrer: ReferrerContext,
  entry: ReferredUserEntry,
): Promise<ObjectId> {
  const now = new Date();
  const bundle = await ensureReferrerReferralsBundle(db, referrer);

  const duplicate = (bundle.referred ?? []).some(
    (r) =>
      normalizeReferralEmail(r.referredEmail) === entry.referredEmail ||
      asObjectId(r.referredUserId)?.equals(entry.referredUserId),
  );
  if (duplicate) {
    return entry._id;
  }

  await db
    .collection(REFERRAL_COLLECTIONS.referrals)
    .updateOne({ _id: bundle._id }, {
      $push: { referred: entry },
      $set: { updatedAt: now, refCode: referrer.code },
    } as Record<string, unknown>);
  return entry._id;
}

/** Removes a nested referred entry (e.g. rollback after terminal attribution failure). */
export async function removeReferredUserEntryById(
  db: Db,
  referredEntryId: ObjectId,
): Promise<boolean> {
  const result = await db
    .collection(REFERRAL_COLLECTIONS.referrals)
    .updateOne({ "referred._id": referredEntryId }, {
      $pull: { referred: { _id: referredEntryId } },
      $set: { updatedAt: new Date() },
    } as Record<string, unknown>);
  return result.modifiedCount > 0;
}

export async function updateFlatReferralByEntryId(
  db: Db,
  referredEntryId: ObjectId,
  update: Record<string, unknown>,
  options?: { push?: Record<string, unknown> },
): Promise<boolean> {
  const bundle = await db.collection(REFERRAL_COLLECTIONS.referrals).findOne({
    "referred._id": referredEntryId,
  });

  if (
    bundle?._id &&
    isReferrerReferralsBundle(bundle as Record<string, unknown>)
  ) {
    const setFields: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(update)) {
      setFields[`referred.$[r].${key}`] = value;
    }

    const ops: Record<string, unknown> = {};
    if (Object.keys(setFields).length) ops.$set = setFields;
    if (options?.push) {
      const pushFields: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(options.push)) {
        pushFields[`referred.$[r].${key}`] = value;
      }
      ops.$push = pushFields;
    }

    const result = await db
      .collection(REFERRAL_COLLECTIONS.referrals)
      .updateOne({ _id: bundle._id }, ops, {
        arrayFilters: [{ "r._id": referredEntryId }],
      });
    await db
      .collection(REFERRAL_COLLECTIONS.referrals)
      .updateOne({ _id: bundle._id }, { $set: { updatedAt: new Date() } });
    return result.modifiedCount > 0 || result.matchedCount > 0;
  }

  const ops: Record<string, unknown> = { $set: update };
  if (options?.push) ops.$push = options.push;

  const result = await db
    .collection(REFERRAL_COLLECTIONS.referrals)
    .updateOne({ _id: referredEntryId }, ops);
  return result.modifiedCount > 0 || result.matchedCount > 0;
}

export async function pushReferredEntryJob(
  db: Db,
  referredEntryId: ObjectId,
  job: ReferralJobEntry,
): Promise<void> {
  const bundle = await db.collection(REFERRAL_COLLECTIONS.referrals).findOne({
    "referred._id": referredEntryId,
  });

  if (
    bundle?._id &&
    isReferrerReferralsBundle(bundle as Record<string, unknown>)
  ) {
    await db
      .collection(REFERRAL_COLLECTIONS.referrals)
      .updateOne(
        { _id: bundle._id },
        { $push: { "referred.$[r].jobs": job } } as Record<string, unknown>,
        { arrayFilters: [{ "r._id": referredEntryId }] },
      );
    return;
  }

  await db
    .collection(REFERRAL_COLLECTIONS.referrals)
    .updateOne({ _id: referredEntryId }, { $push: { jobs: job } } as Record<
      string,
      unknown
    >);
}

export async function updateReferredEntryJob(
  db: Db,
  referredEntryId: ObjectId,
  jobId: ObjectId,
  fields: Record<string, unknown>,
): Promise<void> {
  const bundle = await db.collection(REFERRAL_COLLECTIONS.referrals).findOne({
    "referred._id": referredEntryId,
  });

  const setPayload: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(fields)) {
    setPayload[`jobs.$[j].${key}`] = value;
  }

  if (
    bundle?._id &&
    isReferrerReferralsBundle(bundle as Record<string, unknown>)
  ) {
    const nestedSet: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(fields)) {
      nestedSet[`referred.$[r].jobs.$[j].${key}`] = value;
    }
    await db.collection(REFERRAL_COLLECTIONS.referrals).updateOne(
      { _id: bundle._id },
      { $set: nestedSet },
      {
        arrayFilters: [{ "r._id": referredEntryId }, { "j._id": jobId }],
      },
    );
    return;
  }

  await db
    .collection(REFERRAL_COLLECTIONS.referrals)
    .updateOne(
      { _id: referredEntryId },
      { $set: setPayload },
      { arrayFilters: [{ "j._id": jobId }] },
    );
}

export async function countReferredSignupsByIp(
  db: Db,
  ipAddress: string,
  since: Date,
): Promise<number> {
  const statuses = ["signed_up", "verified", "rewarded"];
  const [nested, legacy] = await Promise.all([
    db
      .collection(REFERRAL_COLLECTIONS.referrals)
      .aggregate<{ n: number }>([
        { $match: { referred: { $exists: true, $type: "array" } } },
        { $unwind: "$referred" },
        {
          $match: {
            $or: [
              { "referred.ipAddress": ipAddress },
              { "referred.click.ipAddress": ipAddress },
            ],
            "referred.signedUpAt": { $gte: since },
            "referred.status": { $in: statuses },
          },
        },
        { $count: "n" },
      ])
      .toArray(),
    db.collection(REFERRAL_COLLECTIONS.referrals).countDocuments({
      referredEmail: { $exists: true },
      referred: { $exists: false },
      $or: [{ ipAddress }, { "click.ipAddress": ipAddress }],
      signedUpAt: { $gte: since },
      status: { $in: statuses },
    }),
  ]);
  return (nested[0]?.n ?? 0) + legacy;
}

export async function findSameDeviceReferralFromReferrer(
  db: Db,
  referrer: ReferrerContext,
  deviceId: string,
  excludeReferredUserId: ObjectId,
): Promise<boolean> {
  const statuses = ["signed_up", "verified", "rewarded"];
  const [nested, legacy] = await Promise.all([
    db.collection(REFERRAL_COLLECTIONS.referrals).findOne({
      referrerEmail: referrer.email,
      referred: {
        $elemMatch: {
          deviceId,
          referredUserId: { $ne: excludeReferredUserId },
          status: { $in: statuses },
        },
      },
    }),
    db.collection(REFERRAL_COLLECTIONS.referrals).findOne({
      $or: [{ referrerEmail: referrer.email }, { referrerId: referrer.userId }],
      referred: { $exists: false },
      deviceId,
      referredUserId: { $ne: excludeReferredUserId },
      status: { $in: statuses },
    }),
  ]);
  return !!(nested || legacy);
}

export async function findReferrerUsedDevice(
  db: Db,
  referrerUserId: ObjectId,
  deviceId: string,
): Promise<boolean> {
  const [nested, legacy] = await Promise.all([
    db.collection(REFERRAL_COLLECTIONS.referrals).findOne({
      referred: {
        $elemMatch: {
          referredUserId: referrerUserId,
          deviceId: deviceId,
        },
      },
    }),
    db.collection(REFERRAL_COLLECTIONS.referrals).findOne({
      referredUserId: referrerUserId,
      deviceId,
      referred: { $exists: false },
    }),
  ]);
  return !!(nested || legacy);
}

function paginateBundleReferredInMemory(
  bundle: Pick<
    ReferrerReferralsBundleDoc,
    "referrerId" | "referrerEmail" | "refCode" | "referred"
  >,
  options: { skip: number; limit: number; statuses: ReferralStatus[] },
): { entries: FlatReferralView[]; total: number } {
  const filtered = (bundle.referred ?? [])
    .filter((r) => r.referredUserId && options.statuses.includes(r.status))
    .sort(
      (a, b) => (b.signedUpAt?.getTime() ?? 0) - (a.signedUpAt?.getTime() ?? 0),
    );
  const total = filtered.length;
  const page = filtered.slice(options.skip, options.skip + options.limit);
  return {
    entries: page.map((e) => flattenReferredEntry(bundle, e)),
    total,
  };
}

async function listBundleReferralsViaAggregation(
  db: Db,
  email: string,
  options: { skip: number; limit: number; statuses: ReferralStatus[] },
): Promise<{ entries: FlatReferralView[]; total: number } | null> {
  const bundleAgg = await db
    .collection(REFERRAL_COLLECTIONS.referrals)
    .aggregate<{
      referrerId: ObjectId;
      referrerEmail: string;
      refCode: string;
      total: number;
      page: ReferredUserEntry[];
    }>([
      {
        $match: {
          referrerEmail: email,
          referred: { $exists: true, $type: "array" },
        },
      },
      {
        $project: {
          referrerId: 1,
          referrerEmail: 1,
          refCode: 1,
          filtered: {
            $filter: {
              input: { $ifNull: ["$referred", []] },
              as: "r",
              cond: {
                $and: [
                  { $ne: ["$$r.referredUserId", null] },
                  { $in: ["$$r.status", options.statuses] },
                ],
              },
            },
          },
        },
      },
      {
        $project: {
          referrerId: 1,
          referrerEmail: 1,
          refCode: 1,
          sorted: {
            $sortArray: {
              input: "$filtered",
              sortBy: { signedUpAt: -1 },
            },
          },
        },
      },
      {
        $project: {
          referrerId: 1,
          referrerEmail: 1,
          refCode: 1,
          total: { $size: "$sorted" },
          page: { $slice: ["$sorted", options.skip, options.limit] },
        },
      },
    ])
    .toArray();

  const bundleRow = bundleAgg[0];
  if (!bundleRow) return null;

  const bundleMeta = {
    referrerId: bundleRow.referrerId,
    referrerEmail: bundleRow.referrerEmail,
    refCode: bundleRow.refCode,
  };
  return {
    entries: (bundleRow.page ?? []).map((e) =>
      flattenReferredEntry(bundleMeta, e as ReferredUserEntry),
    ),
    total: bundleRow.total ?? 0,
  };
}

export async function listFlatReferralsForReferrer(
  db: Db,
  referrerEmail: string,
  referrerId: ObjectId,
  options: { skip: number; limit: number; statuses: ReferralStatus[] },
): Promise<{ entries: FlatReferralView[]; total: number }> {
  const email = normalizeReferralEmail(referrerEmail);

  try {
    const aggregated = await listBundleReferralsViaAggregation(
      db,
      email,
      options,
    );
    if (aggregated) {
      return aggregated;
    }
  } catch (error) {
    const { serverLogger } = await import("@/lib/serverLogger");
    await serverLogger.warn(
      "Bundle referral aggregation failed; using in-memory pagination fallback",
      {
        referrerEmail: email,
        error: error instanceof Error ? error.message : String(error),
      },
    );
  }

  const bundle = await findReferrerReferralsBundle(db, email);
  if (bundle) {
    return paginateBundleReferredInMemory(bundle, options);
  }

  const filter = {
    $or: [{ referrerEmail: email }, { referrerId }],
    referred: { $exists: false },
    referredUserId: { $ne: null },
    status: { $in: options.statuses },
  };

  const [legacyRows, total] = await Promise.all([
    db
      .collection(REFERRAL_COLLECTIONS.referrals)
      .find(filter)
      .sort({ signedUpAt: -1 })
      .skip(options.skip)
      .limit(options.limit)
      .toArray(),
    db.collection(REFERRAL_COLLECTIONS.referrals).countDocuments(filter),
  ]);

  return {
    entries: legacyRows.map((r) =>
      flattenLegacyReferral(r as Record<string, unknown>),
    ),
    total,
  };
}

function referredEntryMatches(
  entry: ReferredUserEntry,
  match: Record<string, unknown>,
): boolean {
  for (const [key, value] of Object.entries(match)) {
    const field = (entry as unknown as Record<string, unknown>)[key];
    if (Array.isArray(value)) {
      if (!value.includes(field)) return false;
    } else if (field !== value) {
      return false;
    }
  }
  return true;
}

export async function countReferredForReferrer(
  db: Db,
  referrerEmail: string,
  referrerId: ObjectId,
  match: Record<string, unknown>,
): Promise<number> {
  const email = normalizeReferralEmail(referrerEmail);
  const bundle = await findReferrerReferralsBundle(db, email);

  // Bug fix (Bug 8): When a bundle document exists, count only from the
  // bundle's embedded `referred` array. Previously the legacy flat-doc query
  // always ran in addition, causing double-counting for referrers whose flat
  // docs were migrated into a bundle but not deleted.
  if (bundle) {
    return (bundle.referred ?? []).filter((r) => referredEntryMatches(r, match))
      .length;
  }

  // No bundle found - fall back to legacy flat documents.
  const legacyFilter: Record<string, unknown> = {
    $or: [{ referrerEmail: email }, { referrerId }],
    referred: { $exists: false },
  };
  for (const [key, value] of Object.entries(match)) {
    legacyFilter[key] = value;
  }

  return db
    .collection(REFERRAL_COLLECTIONS.referrals)
    .countDocuments(legacyFilter);
}

export interface AdminReferralsPageResult {
  entries: FlatReferralView[];
  total: number;
  page: number;
  pageSize: number;
}

function mapAggregatedAdminRow(row: Record<string, unknown>): FlatReferralView {
  const referrerId = asObjectId(row.referrerId) ?? new ObjectId();
  return {
    _id: asObjectId(row._id) ?? new ObjectId(),
    referrerId,
    referrerEmail: String(row.referrerEmail ?? ""),
    refCode: String(row.refCode ?? ""),
    referredEmail: String(row.referredEmail ?? ""),
    referredUserId: asObjectId(row.referredUserId) ?? new ObjectId(),
    status: row.status as FlatReferralView["status"],
    signupPlan: (row.signupPlan as FlatReferralView["signupPlan"]) ?? null,
    clickedAt: row.clickedAt as Date,
    signedUpAt: (row.signedUpAt as Date | null) ?? null,
    verifiedAt: (row.verifiedAt as Date | null) ?? null,
    rewardedAt: (row.rewardedAt as Date | null) ?? null,
    click: row.click as FlatReferralView["click"],
    rewards: (row.rewards as FlatReferralView["rewards"]) ?? [],
    fraudFlags: (row.fraudFlags as FlatReferralView["fraudFlags"]) ?? [],
    jobs: row.jobs as FlatReferralView["jobs"],
    ipAddress: row.ipAddress as string | null | undefined,
    fingerprintHash: row.fingerprintHash as string | null | undefined,
    deviceId: row.deviceId as string | null | undefined,
    clickId: asObjectId(row.clickId),
  };
}

const ADMIN_FLAT_REFERRAL_PROJECT = {
  _id: 1,
  referrerId: 1,
  referrerEmail: 1,
  refCode: 1,
  referredEmail: 1,
  referredUserId: 1,
  status: 1,
  signupPlan: 1,
  clickedAt: 1,
  signedUpAt: 1,
  verifiedAt: 1,
  rewardedAt: 1,
  click: 1,
  rewards: 1,
  fraudFlags: 1,
  jobs: 1,
  ipAddress: 1,
  fingerprintHash: 1,
  deviceId: 1,
  clickId: 1,
  sortAt: 1,
} as const;

/** Paginated admin list: stream nested + legacy via $unionWith (no in-memory concat).
 * Requires MongoDB ≥ 4.4 ($unionWith operator). */
export async function listFlatReferralsForAdminPage(
  db: Db,
  page: number,
  pageSize: number,
): Promise<AdminReferralsPageResult> {
  const safePage = Math.max(1, Math.floor(page));
  const safeSize = Math.max(1, Math.min(200, Math.floor(pageSize)));
  const skip = (safePage - 1) * safeSize;

  const legacyMatch = {
    referredEmail: { $exists: true },
    $or: [{ referred: { $exists: false } }, { referred: null }],
  };

  const nestedMatch = {
    referred: { $type: "array", $ne: [] },
  };

  const collection = REFERRAL_COLLECTIONS.referrals;

  const [facetResult] = await db
    .collection(collection)
    .aggregate(
      [
        { $match: nestedMatch },
        { $unwind: "$referred" },
        {
          $project: {
            _id: "$referred._id",
            referrerId: 1,
            referrerEmail: 1,
            refCode: 1,
            referredEmail: "$referred.referredEmail",
            referredUserId: "$referred.referredUserId",
            status: "$referred.status",
            signupPlan: "$referred.signupPlan",
            clickedAt: "$referred.clickedAt",
            signedUpAt: "$referred.signedUpAt",
            verifiedAt: "$referred.verifiedAt",
            rewardedAt: "$referred.rewardedAt",
            click: "$referred.click",
            rewards: "$referred.rewards",
            fraudFlags: "$referred.fraudFlags",
            jobs: "$referred.jobs",
            ipAddress: "$referred.ipAddress",
            fingerprintHash: "$referred.fingerprintHash",
            deviceId: "$referred.deviceId",
            clickId: "$referred.clickId",
            sortAt: {
              $ifNull: ["$referred.signedUpAt", "$referred.clickedAt"],
            },
          },
        },
        {
          $unionWith: {
            coll: collection,
            pipeline: [
              { $match: legacyMatch },
              {
                $project: {
                  ...ADMIN_FLAT_REFERRAL_PROJECT,
                  sortAt: { $ifNull: ["$signedUpAt", "$clickedAt"] },
                },
              },
            ],
          },
        },
        { $sort: { sortAt: -1 } },
        {
          $facet: {
            page: [{ $skip: skip }, { $limit: safeSize }],
            meta: [{ $count: "total" }],
          },
        },
      ],
      { allowDiskUse: true, maxTimeMS: 60_000 },
    )
    .toArray();

  const bucket = facetResult as
    | {
        page?: Record<string, unknown>[];
        meta?: { total: number }[];
      }
    | undefined;

  const rows = bucket?.page ?? [];
  const total = bucket?.meta?.[0]?.total ?? 0;

  return {
    entries: rows.map((row) => mapAggregatedAdminRow(row)),
    total,
    page: safePage,
    pageSize: safeSize,
  };
}

/** @deprecated Prefer listFlatReferralsForAdminPage for pagination. */
export async function listFlatReferralsForAdmin(
  db: Db,
  limit: number,
): Promise<FlatReferralView[]> {
  const { entries } = await listFlatReferralsForAdminPage(db, 1, limit);
  return entries;
}

export async function aggregateRewardsForReferrer(
  db: Db,
  referrerEmail: string,
  referrerId: ObjectId,
  rewardStatus: "applied" | "pending",
): Promise<number> {
  const email = normalizeReferralEmail(referrerEmail);

  const [nested, legacy] = await Promise.all([
    db
      .collection(REFERRAL_COLLECTIONS.referrals)
      .aggregate<{ total: number }>([
        {
          $match: {
            referrerEmail: email,
            referred: { $exists: true, $type: "array" },
          },
        },
        { $unwind: "$referred" },
        { $unwind: "$referred.rewards" },
        {
          $match: {
            "referred.rewards.status": rewardStatus,
          },
        },
        {
          $group: {
            _id: null,
            total: { $sum: "$referred.rewards.creditsAwarded" },
          },
        },
      ])
      .toArray(),
    db
      .collection(REFERRAL_COLLECTIONS.referrals)
      .aggregate<{ total: number }>([
        {
          $match: {
            $or: [{ referrerEmail: email }, { referrerId }],
            referredEmail: { $exists: true },
            referred: { $exists: false },
          },
        },
        { $unwind: "$rewards" },
        { $match: { "rewards.status": rewardStatus } },
        {
          $group: {
            _id: null,
            total: { $sum: "$rewards.creditsAwarded" },
          },
        },
      ])
      .toArray(),
  ]);

  return (nested[0]?.total ?? 0) + (legacy[0]?.total ?? 0);
}
