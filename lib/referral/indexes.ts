import type { Db } from "mongodb";
import { REFERRAL_COLLECTIONS } from "@/lib/referral/constants";
import { REFERRAL_PENDING_ATTRIBUTIONS_COLLECTION } from "@/lib/referral/pendingAttribution";

let indexesEnsured = false;

export async function ensureReferralIndexes(db: Db): Promise<void> {
  if (indexesEnsured) return;

  await Promise.all([
    db
      .collection("customers")
      .createIndex({ "referral.code": 1 }, { unique: true, sparse: true }),
    db
      .collection(REFERRAL_COLLECTIONS.clicks)
      .createIndex({ referrerEmail: 1 }, { unique: true, sparse: true }),
    db
      .collection(REFERRAL_COLLECTIONS.clicks)
      .createIndex({ refCode: 1 }),
    db
      .collection(REFERRAL_COLLECTIONS.clicks)
      .createIndex({ "clicks.fingerprintHash": 1, "clicks.clickedAt": -1 }),
    db
      .collection(REFERRAL_COLLECTIONS.clicks)
      .createIndex({ "clicks.ipAddress": 1, "clicks.clickedAt": -1 }),
    db
      .collection(REFERRAL_COLLECTIONS.referrals)
      .createIndex({ referrerEmail: 1 }, { unique: true, sparse: true }),
    db
      .collection(REFERRAL_COLLECTIONS.referrals)
      .createIndex({ referrerId: 1 }),
    db
      .collection(REFERRAL_COLLECTIONS.referrals)
      .createIndex(
        { "referred.referredEmail": 1 },
        { unique: true, sparse: true },
      ),
    db
      .collection(REFERRAL_COLLECTIONS.referrals)
      .createIndex(
        { "referred.referredUserId": 1 },
        { unique: true, sparse: true },
      ),
    db
      .collection(REFERRAL_COLLECTIONS.referrals)
      .createIndex({ "referred.jobs._id": 1 }, { sparse: true }),
    db
      .collection(REFERRAL_COLLECTIONS.referrals)
      .createIndex(
        { "referred.status": 1, "referred.signedUpAt": -1 },
        { sparse: true },
      ),
    /** Legacy flat docs (until migrated) */
    db
      .collection(REFERRAL_COLLECTIONS.referrals)
      .createIndex({ referredEmail: 1 }, { unique: true, sparse: true }),
    db
      .collection(REFERRAL_COLLECTIONS.referrals)
      .createIndex(
        { referredUserId: 1 },
        { unique: true, sparse: true },
      ),
    db
      .collection(REFERRAL_PENDING_ATTRIBUTIONS_COLLECTION)
      .createIndex({ referredUserId: 1 }, { unique: true }),
    db
      .collection(REFERRAL_PENDING_ATTRIBUTIONS_COLLECTION)
      .createIndex({ status: 1, updatedAt: 1 }),
    db
      .collection(REFERRAL_PENDING_ATTRIBUTIONS_COLLECTION)
      .createIndex({ status: 1, processingStartedAt: 1 }, { sparse: true }),
    /** Payment requests indexes for idempotency, rate limiting, and dashboard lookups */
    db
      .collection("payment_requests")
      .createIndex({ idempotencyKey: 1 }, { unique: true, sparse: true }),
    db
      .collection("payment_requests")
      .createIndex({ email: 1, createdAt: -1 }),
    db
      .collection("payment_requests")
      .createIndex({ userId: 1, createdAt: -1 }),
    db
      .collection("payment_requests")
      .createIndex({ ip: 1, createdAt: -1 }),
  ]);

  indexesEnsured = true;
}
