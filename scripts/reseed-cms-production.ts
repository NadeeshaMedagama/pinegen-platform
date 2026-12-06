/**
 * Full CMS reset: purge all Supabase CMS data, then re-seed production dataset.
 *
 * Usage:
 *   npm run cms:reseed-production
 *
 * Requires SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY in .env.local
 */

import { spawnSync } from "child_process";
import path from "path";

const root = process.cwd();
const tsxBin = path.join(
  root,
  "node_modules",
  ".bin",
  process.platform === "win32" ? "tsx.cmd" : "tsx",
);

function run(script: string, extraEnv?: Record<string, string>): void {
  const scriptPath = path.join(root, "scripts", script);
  console.log(`\n▶ ${script}\n`);
  const result = spawnSync(tsxBin, [scriptPath], {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, ...extraEnv },
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

async function main(): Promise<void> {
  console.log("\n══ CMS production reseed ══\n");

  run("purge-cms-legacy-envs.ts", { CMS_PURGE_ALL: "1" });

  const seeds = [
    "seed-cms-supabase.ts",
    "seed-faq-cms.ts",
    "seed-contact-cms.ts",
    "seed-manual-cms.ts",
    "seed-region-seo.ts",
  ];

  for (const seed of seeds) {
    run(seed, { CMS_ENV: "prod" });
  }

  console.log("\n══ CMS production reseed complete ══\n");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
