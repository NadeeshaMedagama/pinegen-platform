/**
 * Seeds Contact CMS rows (including FAQ accordion) for every contact locale.
 *
 * Usage:
 *   CMS_ENV=all npm run cms:seed-contact
 *   CMS_ENV=both npm run cms:seed-contact
 *
 * Requires SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY in .env.local
 */

import path from "path";
import { config as loadEnv } from "dotenv";
import { CONTACT_SEED_LOCALES } from "../lib/cms/contact-faq-defaults";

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
  const { SupabaseCmsRepository } = await import(
    "../lib/cms/repository/SupabaseCmsRepository"
  );
  const { seedContactFromMessages } = await import(
    "../lib/cms/seed-from-messages"
  );
  const { resolveCmsSeedEnvKeys } = await import("../lib/cms/seed-env");

  const repo = new SupabaseCmsRepository();
  const envKeys = resolveCmsSeedEnvKeys();
  const editor =
    process.env.CMS_SEED_EDITOR_EMAIL?.trim() ||
    process.env.CMS_EDITOR_EMAIL?.trim() ||
    "contact-migration@pinegen.ai";

  console.log("\nSeeding Contact CMS rows …");
  console.log(`  Locales     : ${CONTACT_SEED_LOCALES.join(", ")}`);
  console.log(`  Environments: ${envKeys.join(", ")}`);
  console.log(`  Updated by  : ${editor}\n`);

  let written = 0;
  for (const envKey of envKeys) {
    console.log(`── ${envKey} ──`);
    for (const locale of CONTACT_SEED_LOCALES) {
      const payload = seedContactFromMessages(locale) as Record<string, unknown>;
      const faqCount = (payload.faqItems as unknown[])?.length ?? 0;
      process.stdout.write(
        `  → contact_${locale.padEnd(3)} (${faqCount} FAQs) … `,
      );
      await repo.savePage({
        page: "contact",
        locale,
        data: payload,
        editorEmail: editor,
        envKey,
      });
      console.log("ok");
      written++;
    }
  }

  console.log(
    `\nDone. Wrote ${written} contact rows (${envKeys.length} envs × ${CONTACT_SEED_LOCALES.length} locales).\n`,
  );
}

main().catch((e: unknown) => {
  console.error("\nContact seed failed:", e);
  process.exit(1);
});
