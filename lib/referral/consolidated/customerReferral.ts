import type { Db } from "mongodb";
import { ObjectId } from "mongodb";
import {
  EMPTY_REFERRAL_STATS,
  normalizeReferralEmail,
  type CustomerReferralProfile,
  type CustomerReferralStats,
  type ReferrerContext,
} from "@/lib/referral/consolidated/types";

function safeStat(value: unknown, fallback = 0): number {
  if (value === null || value === undefined) return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function statsFromCustomerFields(customer: {
  creditBalance?: number;
  referralCreditsAvailable?: number;
  referralCreditsTotal?: number;
  referralCreditsPending?: number;
  referralLinkClicks?: number;
  referral?: { stats?: Partial<CustomerReferralStats> };
}): CustomerReferralStats {
  const nested = customer.referral?.stats;
  const now = new Date();
  return {
    totalClicks: safeStat(
      nested?.totalClicks ?? customer.referralLinkClicks,
      0,
    ),
    totalSignups: safeStat(nested?.totalSignups, 0),
    verifiedUsers: safeStat(nested?.verifiedUsers, 0),
    proReferrals: safeStat(nested?.proReferrals, 0),
    businessReferrals: safeStat(nested?.businessReferrals, 0),
    totalCreditsEarned: safeStat(
      nested?.totalCreditsEarned ?? customer.referralCreditsTotal,
      0,
    ),
    availableCredits: safeStat(
      nested?.availableCredits ??
        customer.creditBalance ??
        customer.referralCreditsAvailable,
      0,
    ),
    pendingCredits: safeStat(
      nested?.pendingCredits ?? customer.referralCreditsPending,
      0,
    ),
    lastUpdated: nested?.lastUpdated
      ? new Date(nested.lastUpdated)
      : now,
  };
}

export async function getReferrerByCode(
  db: Db,
  rawCode: string,
): Promise<ReferrerContext | null> {
  const trimmed = rawCode.trim();
  if (!trimmed) return null;
  const upperCode = trimmed.toUpperCase();
  const lowerCode = trimmed.toLowerCase();
  const candidates = Array.from(new Set([upperCode, lowerCode, trimmed]));

  const fromCustomer = await db.collection("customers").findOne(
    {
      $or: [
        { "referral.code": { $in: candidates } },
        { referralCode: { $in: candidates } },
        { affiliateCode: { $in: candidates } },
      ],
      "referral.isActive": { $ne: false },
      isDeleted: { $ne: true },
    },
    { projection: { _id: 1, email: 1, referral: 1, referralCode: 1, affiliateCode: 1 } },
  );

  if (fromCustomer?.email) {
    return {
      userId: fromCustomer._id as ObjectId,
      email: normalizeReferralEmail(String(fromCustomer.email)),
      code: upperCode,
      isActive: fromCustomer.referral?.isActive !== false,
    };
  }

  // Check if candidate matches a customer's email username prefix (e.g. /r/udula or /r/john)
  const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const byEmailPrefix = await db.collection("customers").findOne(
    {
      email: { $regex: new RegExp(`^${escaped}@`, "i") },
      isDeleted: { $ne: true },
    },
    { projection: { _id: 1, email: 1, referral: 1, referralCode: 1 } },
  );

  if (byEmailPrefix?.email) {
    const effectiveCode = String(byEmailPrefix.referral?.code || byEmailPrefix.referralCode || upperCode);
    return {
      userId: byEmailPrefix._id as ObjectId,
      email: normalizeReferralEmail(String(byEmailPrefix.email)),
      code: effectiveCode,
      isActive: true,
    };
  }

  return null;
}

export async function ensureCustomerReferralProfile(
  db: Db,
  userId: ObjectId,
  email: string,
  code: string,
): Promise<CustomerReferralProfile> {
  const normalizedEmail = normalizeReferralEmail(email);
  const now = new Date();

  const customer = await db.collection("customers").findOne(
    { _id: userId },
    {
      projection: {
        referral: 1,
        creditBalance: 1,
        referralCreditsAvailable: 1,
        referralCreditsTotal: 1,
        referralCreditsPending: 1,
        referralLinkClicks: 1,
      },
    },
  );

  const existing = customer?.referral as CustomerReferralProfile | undefined;
  if (existing?.code) {
    const stats = statsFromCustomerFields(
      (customer ?? {}) as Parameters<typeof statsFromCustomerFields>[0],
    );
    await db.collection("customers").updateOne(
      { _id: userId },
      {
        $set: {
          "referral.stats": stats,
          referralCode: existing.code,
        },
      },
    );
    return { ...existing, stats };
  }

  const stats = statsFromCustomerFields(
    (customer ?? {}) as Parameters<typeof statsFromCustomerFields>[0],
  );
  const profile: CustomerReferralProfile = {
    code,
    isActive: true,
    createdAt: now,
    stats,
  };

  await db.collection("customers").updateOne(
    { _id: userId },
    {
      $set: {
        referral: profile,
        referralCode: code,
        referralCodeCreatedAt: now,
      },
    },
  );

  await db.collection("customers").updateOne(
    { _id: userId, creditBalance: { $exists: false } },
    { $set: { creditBalance: 0 } },
  );

  return profile;
}

export async function incrementCustomerReferralClicks(
  db: Db,
  referrer: ReferrerContext,
): Promise<void> {
  const now = new Date();
  // Bug 2 fix: use atomic $inc instead of read-then-write ($set) to avoid
  // lost updates when two simultaneous clicks both read the same value and
  // then both write the same incremented result (one increment is lost).
  await db.collection("customers").updateOne(
    { _id: referrer.userId },
    {
      $inc: { "referral.stats.totalClicks": 1 },
      $set: { "referral.stats.lastUpdated": now },
    },
  );

  // Also increment totalClicks in partnership_dashboard if this referrer is an affiliate partner
  try {
    const cleanUpper = (referrer.code || "").trim().toUpperCase();
    const cleanLower = (referrer.code || "").trim().toLowerCase();
    const candidates = Array.from(new Set([cleanUpper, cleanLower, referrer.code]));
    await db.collection("partnership_dashboard").updateOne(
      {
        $or: [
          { _id: referrer.userId },
          { email: referrer.email },
          { referralCode: { $in: candidates } },
          { affiliateCode: { $in: candidates } },
          { slug: { $in: candidates } },
          { code: { $in: candidates } },
        ],
      },
      {
        $inc: { totalClicks: 1 },
        $set: { lastActiveAt: now, updatedAt: now },
      },
    );
  } catch {
    // Non-blocking partner dashboard update
  }
}


export async function incrementCustomerReferralStat(
  db: Db,
  userId: ObjectId,
  fields: Partial<
    Record<
      | "totalSignups"
      | "verifiedUsers"
      | "proReferrals"
      | "businessReferrals"
      | "totalCreditsEarned"
      | "availableCredits"
      | "pendingCredits",
      number
    >
  >,
): Promise<void> {
  const $inc: Record<string, number> = {};
  for (const [key, val] of Object.entries(fields)) {
    if (typeof val === "number") $inc[`referral.stats.${key}`] = val;
  }
  if (Object.keys($inc).length === 0) return;

  const now = new Date();
  await db.collection("customers").updateOne(
    { _id: userId },
    { $inc, $set: { "referral.stats.lastUpdated": now } },
  );
}

export async function getCustomerReferralStats(
  db: Db,
  userId: ObjectId,
): Promise<CustomerReferralStats> {
  const customer = await db.collection("customers").findOne(
    { _id: userId },
    {
      projection: {
        referral: 1,
        creditBalance: 1,
        referralCreditsAvailable: 1,
        referralCreditsTotal: 1,
        referralCreditsPending: 1,
        referralLinkClicks: 1,
      },
    },
  );

  if (customer?.referral?.stats) {
    const stats = statsFromCustomerFields(
      customer as Parameters<typeof statsFromCustomerFields>[0],
    );
    stats.availableCredits =
      Number(customer.creditBalance ?? customer.referralCreditsAvailable) ||
      stats.availableCredits;
    return stats;
  }

  return { ...EMPTY_REFERRAL_STATS, lastUpdated: new Date() };
}
