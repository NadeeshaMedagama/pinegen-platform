/**
 * Drain referral_pending_attributions locally (same logic as admin POST
 * /api/admin/referrals/process-pending).
 * Usage: npx tsx scripts/process-pending-referral-attributions.ts [limit]
 */
import path from "path";
import { config as loadEnv } from "dotenv";
import { connectToDatabase } from "../lib/mongodb";
import { processAllPendingReferralAttributions } from "../lib/referral/pendingAttribution";

const root = process.cwd();
loadEnv({ path: path.resolve(root, ".env") });
loadEnv({ path: path.resolve(root, ".env.local"), override: true });

async function main() {
  const limitArg = Number(process.argv[2] || 50);
  const limit = Number.isFinite(limitArg) ? limitArg : 50;

  const { db } = await connectToDatabase();
  const result = await processAllPendingReferralAttributions(db, { limit });

  console.log(JSON.stringify(result, null, 2));
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
