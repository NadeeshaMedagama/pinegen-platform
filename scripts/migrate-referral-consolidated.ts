/**
 * Group flat referral_clicks / referrals rows into per-referrer bundle documents.
 * Usage: npx tsx scripts/migrate-referral-consolidated.ts
 */
import path from "path";
import { ObjectId } from "mongodb";
import { config as loadEnv } from "dotenv";
import { connectToDatabase } from "../lib/mongodb";
import { REFERRAL_COLLECTIONS } from "../lib/referral/constants";
import { ensureCustomerReferralProfile } from "../lib/referral/consolidated/customerReferral";
import type {
  ReferralClickEntry,
  ReferredUserEntry,
} from "../lib/referral/consolidated/referrerBundleStorage";
import { normalizeReferralEmail } from "../lib/referral/consolidated/types";
import { ensureReferralIndexes } from "../lib/referral/indexes";

const root = process.cwd();
loadEnv({ path: path.resolve(root, ".env") });
loadEnv({ path: path.resolve(root, ".env.local"), override: true });

async function main() {
  const { db } = await connectToDatabase();
  await ensureReferralIndexes(db);

  const customers = await db
    .collection("customers")
    .find({ "referral.code": { $exists: true } })
    .project({ _id: 1, email: 1, referral: 1, referralCode: 1 })
    .toArray();

  for (const customer of customers) {
    if (!customer.email || !customer.referral?.code) continue;
    await ensureCustomerReferralProfile(
      db,
      customer._id,
      normalizeReferralEmail(String(customer.email)),
      String(customer.referral.code),
    );
  }

  const flatClicks = await db
    .collection(REFERRAL_COLLECTIONS.clicks)
    .find({ clicks: { $exists: false }, clickedAt: { $exists: true } })
    .toArray();

  const clicksByReferrer = new Map<string, ReferralClickEntry[]>();
  for (const doc of flatClicks) {
    const email = normalizeReferralEmail(
      String(doc.referrerEmail ?? ""),
    );
    if (!email) continue;
    const entry: ReferralClickEntry = {
      _id: doc._id as ObjectId,
      ipAddress: String(doc.ipAddress ?? ""),
      userAgent: String(doc.userAgent ?? ""),
      fingerprintHash: String(doc.fingerprintHash ?? ""),
      deviceId: (doc.deviceId as string | null) ?? null,
      clickedAt: doc.clickedAt as Date,
      converted: !!doc.converted,
    };
    const list = clicksByReferrer.get(email) ?? [];
    list.push(entry);
    clicksByReferrer.set(email, list);
  }

  let clickBundles = 0;
  for (const [referrerEmail, clicks] of clicksByReferrer) {
    const sortedClicks = [...clicks].sort(
      (a, b) => b.clickedAt.getTime() - a.clickedAt.getTime(),
    );
    const latestClickAt = sortedClicks[0]?.clickedAt;

    const existing = await db.collection(REFERRAL_COLLECTIONS.clicks).findOne({
      referrerEmail,
      clicks: { $exists: true },
    });
    if (existing?._id) {
      await db.collection(REFERRAL_COLLECTIONS.clicks).updateOne(
        { _id: existing._id },
        {
          $push: { clicks: { $each: sortedClicks } },
          $set: {
            lastClickAt: latestClickAt,
          },
        },
      );
    } else {
      const sample = flatClicks.find(
        (c) => normalizeReferralEmail(String(c.referrerEmail)) === referrerEmail,
      );
      await db.collection(REFERRAL_COLLECTIONS.clicks).insertOne({
        referrerId: sample?.referrerId,
        referrerEmail,
        refCode: String(sample?.refCode ?? ""),
        lastClickAt: latestClickAt,
        clicks: sortedClicks,
      });
      clickBundles += 1;
    }
    await db.collection(REFERRAL_COLLECTIONS.clicks).deleteMany({
      _id: { $in: clicks.map((c) => c._id) },
      clicks: { $exists: false },
    });
  }

  const flatReferrals = await db
    .collection(REFERRAL_COLLECTIONS.referrals)
    .find({ referredEmail: { $exists: true }, referred: { $exists: false } })
    .toArray();

  const referredByReferrer = new Map<string, ReferredUserEntry[]>();
  for (const doc of flatReferrals) {
    const email = normalizeReferralEmail(String(doc.referrerEmail ?? ""));
    if (!email) continue;
    const entry: ReferredUserEntry = {
      _id: doc._id as ObjectId,
      referredUserId: doc.referredUserId as ObjectId,
      referredEmail: normalizeReferralEmail(String(doc.referredEmail)),
      status: doc.status,
      signupPlan: doc.signupPlan ?? null,
      clickedAt: doc.clickedAt as Date,
      signedUpAt: (doc.signedUpAt as Date | null) ?? null,
      verifiedAt: (doc.verifiedAt as Date | null) ?? null,
      rewardedAt: (doc.rewardedAt as Date | null) ?? null,
      click: doc.click ?? {
        fingerprintHash: String(doc.fingerprintHash ?? ""),
        ipAddress: String(doc.ipAddress ?? ""),
        deviceId: (doc.deviceId as string | null) ?? null,
        converted: !!doc.clickId,
      },
      rewards: doc.rewards ?? [],
      fraudFlags: doc.fraudFlags ?? [],
      jobs: doc.jobs ?? [],
      ipAddress: doc.ipAddress ?? null,
      fingerprintHash: doc.fingerprintHash ?? null,
      deviceId: doc.deviceId ?? null,
      clickId: doc.clickId ?? null,
    };
    const list = referredByReferrer.get(email) ?? [];
    list.push(entry);
    referredByReferrer.set(email, list);
  }

  let referralBundles = 0;
  for (const [referrerEmail, referred] of referredByReferrer) {
    const existing = await db.collection(REFERRAL_COLLECTIONS.referrals).findOne({
      referrerEmail,
      referred: { $exists: true },
    });
    if (existing?._id) {
      await db.collection(REFERRAL_COLLECTIONS.referrals).updateOne(
        { _id: existing._id },
        { $push: { referred: { $each: referred } }, $set: { updatedAt: new Date() } },
      );
    } else {
      const sample = flatReferrals.find(
        (r) => normalizeReferralEmail(String(r.referrerEmail)) === referrerEmail,
      );
      await db.collection(REFERRAL_COLLECTIONS.referrals).insertOne({
        referrerId: sample?.referrerId,
        referrerEmail,
        refCode: String(sample?.refCode ?? ""),
        updatedAt: new Date(),
        referred,
      });
      referralBundles += 1;
    }
    await db.collection(REFERRAL_COLLECTIONS.referrals).deleteMany({
      _id: { $in: referred.map((r) => r._id) },
      referred: { $exists: false },
    });
  }

  const remainingClicks = await db
    .collection(REFERRAL_COLLECTIONS.clicks)
    .countDocuments({ clicks: { $exists: false }, clickedAt: { $exists: true } });
  const remainingReferrals = await db
    .collection(REFERRAL_COLLECTIONS.referrals)
    .countDocuments({
      referredEmail: { $exists: true },
      referred: { $exists: false },
    });

  console.log(
    `Bundle migration done: ${clickBundles} click bundles, ${referralBundles} referral bundles, ${flatClicks.length} clicks merged, ${flatReferrals.length} referrals merged. Remaining flat clicks=${remainingClicks}, flat referrals=${remainingReferrals}.`,
  );
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
