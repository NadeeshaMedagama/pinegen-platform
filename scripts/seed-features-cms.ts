/**
 * Seeds Features CMS rows in Supabase from lib/cms/seed-features-defaults.ts
 *
 * Usage:
 *   CMS_ENV=both npm run cms:seed-features # seed prod + prod__preview
 *
 * Requires SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY in .env.local
 */

import path from "path";
import { config as loadEnv } from "dotenv";
import { cmsSeedLocalesForPage } from "../lib/cms/seed-locales";
import { seedFeaturesDefaults } from "../lib/cms/seed-features-defaults";
import { SupabaseCmsRepository } from "../lib/cms/repository/SupabaseCmsRepository";
import { resolveCmsSeedEnvKeys } from "../lib/cms/seed-env";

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

/** Locales with a live Features page. */
const FEATURES_SEED_LOCALES = cmsSeedLocalesForPage("features");

async function main(): Promise<void> {
  const payload = seedFeaturesDefaults();
  if (!payload || typeof payload !== "object") {
    console.error("\nInvalid export file: missing payload\n");
    process.exit(1);
  }

  const repo = new SupabaseCmsRepository();
  const envKeys = resolveCmsSeedEnvKeys();
  const editor =
    process.env.CMS_SEED_EDITOR_EMAIL?.trim() ||
    process.env.CMS_EDITOR_EMAIL?.trim() ||
    "features-migration@pinegen.ai";

  const sectionsCount = payload.sections?.length ?? 0;

  console.log("\nSeeding Features CMS rows …");
  console.log(`  Sections    : ${sectionsCount}`);
  console.log(`  Locales     : ${FEATURES_SEED_LOCALES.join(", ")}`);
  console.log(`  Environments: ${envKeys.join(", ")}`);
  console.log(`  Updated by  : ${editor}\n`);

  let written = 0;
  for (const envKey of envKeys) {
    console.log(`── ${envKey} ──`);
    for (const locale of FEATURES_SEED_LOCALES) {
      process.stdout.write(`  → features_${locale.padEnd(3)} … `);
      await repo.savePage({
        page: "features",
        locale,
        data: payload,
        editorEmail: editor,
        envKey,
      });
      console.log("ok");
      written++;
    }
  }

  console.log(`\nDone. Wrote ${written} Features rows (${envKeys.length} envs × ${FEATURES_SEED_LOCALES.length} locales).\n`);
}

main().catch((e: unknown) => {
  console.error("\nFeatures seed failed:", e);
  process.exit(1);
});
