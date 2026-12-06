/**
 * Removes legacy CMS namespaces (local, qa, and their preview variants)
 * from Supabase. Production content (prod + prod-preview) is preserved.
 *
 * Usage:
 *   npm run cms:purge-legacy-envs
 *
 * Set CMS_PURGE_ALL=1 to delete ALL rows including production (use before full reseed).
 */

import path from "path";
import { config as loadEnv } from "dotenv";
import {
  CMS_ACTIVE_ENV_KEYS,
  CMS_LEGACY_ENV_KEYS,
  CMS_PRODUCTION_CONTENT_ENV,
  sanitizeCmsEnvironmentKey,
} from "../lib/cms/environment";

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

const CMS_TABLES = ["cms_pages", "cms_route_seo", "cms_page_history"] as const;

async function main(): Promise<void> {
  const { getSupabaseCmsClient } = await import("../lib/supabase/cms-client");

  const purgeAll = process.env.CMS_PURGE_ALL?.trim() === "1";
  const db = getSupabaseCmsClient();

  const legacyKeys = [
    ...CMS_LEGACY_ENV_KEYS,
    ...CMS_LEGACY_ENV_KEYS.map((k) =>
      sanitizeCmsEnvironmentKey(`${k}__preview`),
    ),
    "local",
    "qa",
  ];

  const keysToDelete = purgeAll ? null : [...new Set(legacyKeys)];

  console.log(
    purgeAll
      ? "\nPurging ALL CMS rows from Supabase (full reset) …\n"
      : `\nPurging legacy CMS namespaces: ${keysToDelete!.join(", ")}\n`,
  );
  console.log(
    purgeAll
      ? `Active namespaces after reseed: ${CMS_ACTIVE_ENV_KEYS.join(", ")}\n`
      : `Preserved: ${CMS_PRODUCTION_CONTENT_ENV}, ${sanitizeCmsEnvironmentKey("prod__preview")}\n`,
  );

  for (const table of CMS_TABLES) {
    if (purgeAll) {
      const { error, count } = await db
        .from(table)
        .delete({ count: "exact" })
        .neq("env_key", "__impossible__");
      if (error) {
        console.error(`  ${table}: delete failed - ${error.message}`);
        process.exit(1);
      }
      console.log(`  ${table}: deleted ${count ?? "?"} rows`);
      continue;
    }

    for (const envKey of keysToDelete!) {
      const { error, count } = await db
        .from(table)
        .delete({ count: "exact" })
        .eq("env_key", envKey);
      if (error) {
        console.error(`  ${table} [${envKey}]: ${error.message}`);
        process.exit(1);
      }
      if ((count ?? 0) > 0) {
        console.log(`  ${table} [${envKey}]: deleted ${count} rows`);
      }
    }
  }

  console.log("\nPurge complete.\n");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
