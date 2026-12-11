import type { Db } from "mongodb";
import { ObjectId } from "mongodb";
import { connectToDatabase } from "@/lib/mongodb";
import {
  ensureCustomerReferralProfile,
  getCustomerReferralStats,
  getReferrerByCode,
} from "@/lib/referral/consolidated/customerReferral";
import { ensureReferralIndexes } from "@/lib/referral/indexes";
import { generateReferralCode } from "@/lib/referral/generateReferralCode";
import { normalizeReferralEmail } from "@/lib/referral/consolidated/types";

function isMongoDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code: number }).code === 11000
  );
}

/** @deprecated Use getCustomerReferralStats. */
export async function ensureReferralStatsRow(
  db: Db,
  userId: ObjectId,
): Promise<void> {
  await getCustomerReferralStats(db, userId);
}

export async function ensureReferralCodeForEmail(
  email: string,
): Promise<string> {
  const normalizedEmail = normalizeReferralEmail(email);
  const { db } = await connectToDatabase();
  await ensureReferralIndexes(db);

  const customer = await db
    .collection("customers")
    .findOne(
      { email: normalizedEmail },
      { projection: { _id: 1, email: 1, referral: 1, referralCode: 1 } },
    );
  if (!customer?._id) {
    throw new Error("Customer not found for referral code");
  }

  const userId = customer._id as ObjectId;

  if (customer.referral?.code) {
    await ensureCustomerReferralProfile(
      db,
      userId,
      normalizedEmail,
      String(customer.referral.code),
    );
    return String(customer.referral.code);
  }

  const legacyCode = customer.referralCode
    ? String(customer.referralCode).trim().toUpperCase()
    : undefined;

  let useLegacyCode = !!legacyCode;

  for (let attempt = 0; attempt < 10; attempt++) {
    const code = useLegacyCode
      ? legacyCode!
      : generateReferralCode(userId, normalizedEmail);

    const collision = await db
      .collection("customers")
      .findOne(
        { "referral.code": code, _id: { $ne: userId } },
        { projection: { _id: 1 } },
      );
    if (collision) {
      useLegacyCode = false;
      continue;
    }

    try {
      await ensureCustomerReferralProfile(db, userId, normalizedEmail, code);
      return code;
    } catch (error) {
      if (isMongoDuplicateKeyError(error)) {
        useLegacyCode = false;
        continue;
      }
      throw error;
    }
  }

  // All 10 attempts hit duplicate-key collisions on the profile insert. Another
  // concurrent writer may have already created the profile - try a final read
  // before throwing so callers get the winning code rather than an error.
  const winner = await db
    .collection("customers")
    .findOne(
      { email: normalizedEmail },
      { projection: { "referral.code": 1 } },
    );
  if (winner?.referral?.code) {
    return String(winner.referral.code);
  }

  throw new Error("Unable to generate unique referral code");
}

export async function getReferralCodeDocByCode(code: string) {
  const { db } = await connectToDatabase();
  await ensureReferralIndexes(db);

  const referrer = await getReferrerByCode(db, code);
  if (!referrer) return null;

  return {
    _id: referrer.userId,
    userId: referrer.userId,
    code: referrer.code,
    totalClicks: 0,
    isActive: referrer.isActive,
  };
}
