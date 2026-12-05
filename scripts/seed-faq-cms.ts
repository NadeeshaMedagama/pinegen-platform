/**
 * Seeds FAQ CMS rows in Supabase from data/faq-strapi-export.json.
 *
 * Seeds the same FAQ content to every FAQ-enabled geo locale so each country
 * can be edited independently after migration.
 *
 * Usage:
 *   npm run cms:export-faq          # first: pull from Strapi
 *   CMS_ENV=both npm run cms:seed-faq # seed prod + prod__preview
 *
 * Requires SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY in .env.local
 */

import fs from "fs";
import path from "path";
import { config as loadEnv } from "dotenv";
import { cmsSeedLocalesForPage } from "../lib/cms/seed-locales";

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

/** Locales with a live FAQ page (active geo only). */
const FAQ_SEED_LOCALES = cmsSeedLocalesForPage("faq");

async function main(): Promise<void> {
  const exportPath = path.resolve(root, "data/faq-strapi-export.json");
  if (!fs.existsSync(exportPath)) {
    console.error(
      `\nMissing ${exportPath}\nRun: npm run cms:export-faq\n`,
    );
    process.exit(1);
  }

  const raw = JSON.parse(fs.readFileSync(exportPath, "utf8")) as {
    payload?: Record<string, unknown>;
  };
  const payload = raw.payload;
  if (!payload || typeof payload !== "object") {
    console.error("\nInvalid export file: missing payload\n");
    process.exit(1);
  }

  const { SupabaseCmsRepository } = await import(
    "../lib/cms/repository/SupabaseCmsRepository"
  );
  const { resolveCmsSeedEnvKeys } = await import("../lib/cms/seed-env");
  const repo = new SupabaseCmsRepository();
  const envKeys = resolveCmsSeedEnvKeys();
  const editor =
    process.env.CMS_SEED_EDITOR_EMAIL?.trim() ||
    process.env.CMS_EDITOR_EMAIL?.trim() ||
    "faq-migration@pinegen.ai";

  const cats = (payload.categories as unknown[])?.length ?? 0;
  const items = (payload.items as unknown[])?.length ?? 0;

  console.log("\nSeeding FAQ CMS rows …");
  console.log(`  Source      : ${exportPath}`);
  console.log(`  Categories  : ${cats}`);
  console.log(`  Items       : ${items}`);
  console.log(`  Locales     : ${FAQ_SEED_LOCALES.join(", ")}`);
  console.log(`  Environments: ${envKeys.join(", ")}`);
  console.log(`  Updated by  : ${editor}\n`);

  let written = 0;
  for (const envKey of envKeys) {
    console.log(`── ${envKey} ──`);
    for (const locale of FAQ_SEED_LOCALES) {
      process.stdout.write(`  → faq_${locale.padEnd(3)} … `);
      await repo.savePage({
        page: "faq",
        locale,
        data: payload,
        editorEmail: editor,
        envKey,
      });
      console.log("ok");
      written++;
    }
  }

  console.log(`\nDone. Wrote ${written} FAQ rows (${envKeys.length} envs × ${FAQ_SEED_LOCALES.length} locales).\n`);
}

main().catch((e: unknown) => {
  console.error("\nFAQ seed failed:", e);
  process.exit(1);
});
