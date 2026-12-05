/**
 * Seeds Legal Policy CMS rows (terms, privacy, refund) in Supabase.
 *
 * Usage:
 *   npx tsx scripts/seed-legal-cms.ts
 *   npm run cms:seed:legal
 *
 * Requires in .env.local:
 *   SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 */

import path from "path";
import { config as loadEnv } from "dotenv";
import { SupabaseCmsRepository } from "../lib/cms/repository/SupabaseCmsRepository";
import { resolveCmsSeedEnvKeys } from "../lib/cms/seed-env";
import { cmsSeedLocalesForPage } from "../lib/cms/seed-locales";
import termsData from "../data/cms-terms.json";
import privacyData from "../data/cms-privacy.json";
import refundData from "../data/cms-refund.json";
import type { LegalPolicyPageKey } from "../lib/cms/load-legal-policy";

const root = process.cwd();
loadEnv({ path: path.resolve(root, ".env") });
loadEnv({ path: path.resolve(root, ".env.local"), override: true });
loadEnv({ path: path.resolve(root, ".env.production.local"), override: true });

const supabaseUrl = process.env.SUPABASE_URL?.trim();
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

if (!supabaseUrl || !supabaseKey) {
  console.error("\nSupabase is not configured.\n");
  process.exit(1);
}

const POLICY_DATA_MAP: Record<LegalPolicyPageKey, any> = {
  terms: termsData,
  privacy: privacyData,
  refund: refundData,
};

const POLICIES: LegalPolicyPageKey[] = ["terms", "privacy", "refund"];

async function main(): Promise<void> {
  const repo = new SupabaseCmsRepository();
  const envKeys = resolveCmsSeedEnvKeys();
  const editor =
    process.env.CMS_SEED_EDITOR_EMAIL?.trim() ||
    process.env.CMS_EDITOR_EMAIL?.trim() ||
    "system_legal_seed@pinegen.ai";

  console.log("\nSeeding Legal Policy CMS rows …");
  console.log(`  Environments: ${envKeys.join(", ")}`);
  console.log(`  Updated by  : ${editor}\n`);

  let written = 0;

  for (const envKey of envKeys) {
    console.log(`── ${envKey} ──`);
    for (const page of POLICIES) {
      const locales = cmsSeedLocalesForPage(page);
      const data = POLICY_DATA_MAP[page];
      for (const locale of locales) {
        process.stdout.write(`  → ${page}_${locale.padEnd(3)} … `);
        await repo.savePage({
          page,
          locale,
          data,
          editorEmail: editor,
          envKey,
        });
        console.log("ok");
        written++;
      }
    }
  }

  console.log(
    `\nDone. Wrote ${written} rows to Supabase (${envKeys.length} environment(s)).\n`,
  );
}

main().catch((e: unknown) => {
  console.error("\nSeed failed:", e);
  process.exit(1);
});
