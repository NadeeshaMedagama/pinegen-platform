/**
 * @deprecated Ensures customers.referral from legacy referralCode field.
 * Usage: npx tsx scripts/migrate-referral-codes.ts
 */
import path from "path";
import { config as loadEnv } from "dotenv";
import { ObjectId } from "mongodb";
import { connectToDatabase } from "../lib/mongodb";
import { ensureCustomerReferralProfile } from "../lib/referral/consolidated/customerReferral";
import { ensureReferralIndexes } from "../lib/referral/indexes";
import { generateReferralCode } from "../lib/referral/generateReferralCode";

const root = process.cwd();
loadEnv({ path: path.resolve(root, ".env") });
loadEnv({ path: path.resolve(root, ".env.local"), override: true });

async function main() {
  const { db } = await connectToDatabase();
  await ensureReferralIndexes(db);

  const customers = await db
    .collection("customers")
    .find({
      $or: [
        { referralCode: { $exists: true, $nin: [null, ""] } },
        { "referral.code": { $exists: true } },
      ],
    })
    .project({
      _id: 1,
      email: 1,
      referralCode: 1,
      referral: 1,
    })
    .toArray();

  let migrated = 0;
  let skipped = 0;

  for (const customer of customers) {
    const userId = customer._id as ObjectId;
    const email = String(customer.email || "").toLowerCase();
    if (!email) continue;

    if (customer.referral?.code) {
      skipped++;
      continue;
    }

    const legacyCode = customer.referralCode
      ? String(customer.referralCode).trim().toUpperCase()
      : generateReferralCode(userId, email);

    const collision = await db.collection("customers").findOne({
      "referral.code": legacyCode,
      _id: { $ne: userId },
    });
    const code = collision
      ? generateReferralCode(userId, email)
      : legacyCode;

    await ensureCustomerReferralProfile(db, userId, email, code);
    migrated++;
  }

  console.log(`Migration complete. migrated=${migrated} skipped=${skipped}`);
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
