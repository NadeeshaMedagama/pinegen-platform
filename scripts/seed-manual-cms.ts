/**
 * Seeds Manual CMS rows in Supabase from data/manual-export.json.
 *
 * Usage:
 *   npm run cms:export-manual
 *   CMS_ENV=all npm run cms:seed-manual
 *
 * Requires SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY in .env.local
 */

import fs from "fs";
import path from "path";
import { config as loadEnv } from "dotenv";
import { MANUAL_SEED_LOCALES } from "../lib/cms/manual-page-manifest";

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

async function main(): Promise<void> {
  const exportPath = path.resolve(root, "data/manual-export.json");
  if (!fs.existsSync(exportPath)) {
    console.error(
      `\nMissing ${exportPath}\nRun: npm run cms:export-manual\n`,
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
    "manual-migration@pinegen.ai";

  const pages = (payload.pages as unknown[])?.length ?? 0;
  console.log(
    `\nSeeding manual CMS (${pages} pages) → locales [${MANUAL_SEED_LOCALES.join(", ")}] × envs [${envKeys.join(", ")}]\n`,
  );

  for (const envKey of envKeys) {
    for (const locale of MANUAL_SEED_LOCALES) {
      const data = locale === "us"
        ? { ...payload, h1: "PineGen AI Manual" }
        : payload;
      await repo.savePage({
        page: "manual",
        locale,
        data,
        editorEmail: editor,
        envKey,
      });
      console.log(`  ✓ manual_${locale} (${envKey})`);
    }
  }

  console.log("\nManual CMS seed complete.\n");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
