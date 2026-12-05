/**
 * Seeds GCC homepage pricing plan boxes into Supabase CMS.
 *
 * GCC does not have a standalone pricing page, so the homepage pricing section
 * is stored on the `home_ar` CMS row as `planOverrides`.
 *
 * Usage:
 *   CMS_ENV=both npm run cms:seed-gcc-home-pricing
 *
 * Requires SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY in .env.local
 */

import path from "path";
import { config as loadEnv } from "dotenv";

const root = process.cwd();
loadEnv({ path: path.resolve(root, ".env") });
loadEnv({ path: path.resolve(root, ".env.local"), override: true });
loadEnv({ path: path.resolve(root, ".env.production.local"), override: true });

const supabaseUrl = process.env.SUPABASE_URL?.trim();
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

if (!supabaseUrl || !supabaseKey) {
  console.error(
    "\nSupabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local\n",
  );
  process.exit(1);
}

async function main(): Promise<void> {
  const { SupabaseCmsRepository } = await import(
    "../lib/cms/repository/SupabaseCmsRepository"
  );
  const { resolveCmsSeedEnvKeys } = await import("../lib/cms/seed-env");
  const { seedPricingFromMessages } = await import("../lib/cms/seed-from-messages");

  const pricingSeed = seedPricingFromMessages("ar");
  const planOverrides = pricingSeed.planOverrides ?? [];
  if (!planOverrides.length) {
    throw new Error("Arabic pricing seed did not produce any plan overrides.");
  }

  const repo = new SupabaseCmsRepository();
  const envKeys = resolveCmsSeedEnvKeys();
  const editor =
    process.env.CMS_SEED_EDITOR_EMAIL?.trim() ||
    process.env.CMS_EDITOR_EMAIL?.trim() ||
    "gcc-home-pricing-seed@pinegen.ai";

  console.log("\nSeeding GCC homepage pricing plan boxes …");
  console.log("  Target row   : home_ar");
  console.log(`  Environments : ${envKeys.join(", ")}`);
  console.log(`  Plans        : ${planOverrides.map((p) => p.id).join(", ")}`);
  console.log(`  Updated by   : ${editor}\n`);

  let written = 0;
  for (const envKey of envKeys) {
    process.stdout.write(`  → ${envKey} home_ar planOverrides … `);
    await repo.savePage({
      page: "home",
      locale: "ar",
      data: { planOverrides },
      editorEmail: editor,
      envKey,
    });
    console.log("ok");
    written++;
  }

  console.log(`\nDone. Updated ${written} home_ar row(s).\n`);
}

main().catch((e: unknown) => {
  console.error("\nGCC homepage pricing seed failed:", e);
  process.exit(1);
});
