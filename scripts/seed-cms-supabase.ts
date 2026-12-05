/**
 * Seeds Supabase `cms_pages` with initial content from `messages/*.json`.
 *
 * Seeds all CMS page types allowed per locale (home, pricing, faq, contact,
 * manual, resources) for:
 *   en  – Global English (default fallback for all other locales)
 *   us  – United States (English variant)
 *   ar  – GCC / Arabic region (home only)
 *
 * Other active geo locales (uk, au, sg) fall back to the `en` row at runtime
 * until an editor publishes locale-specific content.
 *
 * Requires in .env.local:
 *   SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 *
 * Usage:
 *   npx tsx scripts/seed-cms-supabase.ts
 *   npm run cms:seed:supabase
 *
 * Optional env overrides:
 *   CMS_ENV              – prod (default), prod__preview, or "both" (prod + preview)
 *   CMS_SEED_EDITOR_EMAIL – stored as updatedBy
 */

import path from "path";
import { config as loadEnv } from "dotenv";

const root = process.cwd();
loadEnv({ path: path.resolve(root, ".env") });
loadEnv({ path: path.resolve(root, ".env.local"), override: true });
loadEnv({ path: path.resolve(root, ".env.production.local"), override: true });

// ── Validate Supabase config before importing anything else ──────────────────
const supabaseUrl = process.env.SUPABASE_URL?.trim();
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

if (
  !supabaseUrl ||
  supabaseUrl === "https://<ref>.supabase.co" ||
  !supabaseKey ||
  supabaseKey === "<service-role-secret>"
) {
  console.error(
    "\nSupabase is not configured.\n" +
    "Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local\n" +
    "  SUPABASE_URL=https://<your-ref>.supabase.co\n" +
    "  SUPABASE_SERVICE_ROLE_KEY=eyJ...\n",
  );
  process.exit(1);
}

// ── Seed targets ─────────────────────────────────────────────────────────────

/**
 * Only these three locales get their own content rows.
 * All other locales fall back to "en" at runtime via the CMS loaders.
 */
const SEED_LOCALES = ["en", "us", "ar"] as const;
type SeedLocale = (typeof SEED_LOCALES)[number];

// ── Main ─────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  const { SupabaseCmsRepository } = await import(
    "../lib/cms/repository/SupabaseCmsRepository"
  );
  const { seedCmsPageFromMessages } = await import(
    "../lib/cms/seed-from-messages"
  );
  const { CMS_PAGES_BY_LOCALE } = await import(
    "../lib/cms/region-page-config"
  );
  const { resolveCmsSeedEnvKeys } = await import("../lib/cms/seed-env");

  const repo = new SupabaseCmsRepository();
  const envKeys = resolveCmsSeedEnvKeys();
  const editor =
    process.env.CMS_SEED_EDITOR_EMAIL?.trim() ||
    process.env.CMS_EDITOR_EMAIL?.trim() ||
    "seed-script@pinegen.ai";

  console.log("\nSeeding Supabase cms_pages …");
  console.log(`  Environments: ${envKeys.join(", ")}`);
  console.log(`  Locales     : ${SEED_LOCALES.join(", ")}`);
  console.log(`  Updated by  : ${editor}`);
  console.log(
    `  Fallback    : all other locales fall back to "en" at runtime\n`,
  );

  let written = 0;

  for (const envKey of envKeys) {
    console.log(`\n── ${envKey} ──`);
    const requestedPage = process.env.CMS_PAGE?.trim();
    for (const locale of SEED_LOCALES) {
      const allPages = CMS_PAGES_BY_LOCALE[locale as SeedLocale] ?? ["home"];
      const pages = requestedPage
        ? allPages.filter((p) => p === requestedPage)
        : allPages;
      for (const page of pages) {
        const data = seedCmsPageFromMessages(page, locale);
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
