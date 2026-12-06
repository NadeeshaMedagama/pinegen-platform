/**
 * Rebuild customers.referral.stats from referrals + rewards nested data.
 * Usage: npx tsx scripts/rebuild-referral-stats.ts
 */
import path from "path";
import { config as loadEnv } from "dotenv";
import { ObjectId } from "mongodb";
import { connectToDatabase } from "../lib/mongodb";
import { refreshReferralStatsForUser } from "../lib/referral/refreshReferralStats";

const root = process.cwd();
loadEnv({ path: path.resolve(root, ".env") });
loadEnv({ path: path.resolve(root, ".env.local"), override: true });

async function main() {
  const { db } = await connectToDatabase();
  const referrers = await db
    .collection("customers")
    .find({ "referral.code": { $exists: true } }, { projection: { _id: 1 } })
    .toArray();

  let count = 0;
  for (const row of referrers) {
    await refreshReferralStatsForUser(db, row._id as ObjectId);
    count++;
  }

  console.log(`Rebuilt customers.referral.stats for ${count} referrers.`);
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
