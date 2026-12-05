/**
 * Create referral MongoDB indexes.
 * Usage: npx tsx scripts/setup-referral-indexes.ts
 */
import path from "path";
import { config as loadEnv } from "dotenv";
import { connectToDatabase } from "../lib/mongodb";
import { ensureReferralIndexes } from "../lib/referral/indexes";

const root = process.cwd();
loadEnv({ path: path.resolve(root, ".env") });
loadEnv({ path: path.resolve(root, ".env.local"), override: true });

async function main() {
  const { db } = await connectToDatabase();
  await ensureReferralIndexes(db);
  console.log("Referral indexes ensured.");
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
