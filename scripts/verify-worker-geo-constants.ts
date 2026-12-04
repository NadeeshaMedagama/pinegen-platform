/**
 * CI guard: Worker inlined constants must match lib/geo/geo-constants.ts.
 * Run: npx tsx scripts/verify-worker-geo-constants.ts
 */
import fs from "node:fs";
import path from "node:path";
import {
  CF_COUNTRY_TO_REGION,
  GCC_ARABIC_LANDING_PATH,
  REGION_BASE_PATHS,
  REGION_SHARED_PAGES,
  REGIONAL_SUPPORT_REGIONS,
  US_ONLY_SUBPATHS,
} from "../lib/geo/geo-constants";

const WORKER_PATH = path.join(
  process.cwd(),
  "cloudflare-workers/geo-router/src/index.ts",
);

function extractObjectLiteral(
  source: string,
  constName: string,
): Record<string, string> {
  const re = new RegExp(
    `const ${constName}[^=]*=\\s*\\{([\\s\\S]*?)\\n\\};`,
    "m",
  );
  const match = source.match(re);
  if (!match) {
    throw new Error(`Could not find ${constName} in Worker source`);
  }
  const body = match[1];
  const entries: Record<string, string> = {};
  for (const line of body.split("\n")) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*):\s*"([^"]+)"/);
    if (m) entries[m[1]] = m[2];
  }
  return entries;
}

function extractStringArray(source: string, constName: string): string[] {
  const re = new RegExp(
    `const ${constName}\\s*=\\s*\\[([\\s\\S]*?)\\];`,
    "m",
  );
  const match = source.match(re);
  if (!match) {
    throw new Error(`Could not find ${constName} array in Worker source`);
  }
  return [...match[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
}

function extractStringConst(source: string, constName: string): string {
  const re = new RegExp(`const ${constName}\\s*=\\s*"([^"]+)"`, "m");
  const match = source.match(re);
  if (!match) {
    throw new Error(`Could not find ${constName} string in Worker source`);
  }
  return match[1];
}

function extractSet(source: string, constName: string): string[] {
  const re = new RegExp(
    `const ${constName}\\s*=\\s*new Set\\(\\[([\\s\\S]*?)\\]\\)`,
    "m",
  );
  const match = source.match(re);
  if (!match) {
    throw new Error(`Could not find ${constName} Set in Worker source`);
  }
  return [...match[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
}

function assertEqual<T>(label: string, a: T, b: T): void {
  const sa = JSON.stringify(a);
  const sb = JSON.stringify(b);
  if (sa !== sb) {
    console.error(`Mismatch: ${label}`);
    console.error("  canonical:", sa);
    console.error("  worker:   ", sb);
    process.exitCode = 1;
  }
}

function main(): void {
  const workerSrc = fs.readFileSync(WORKER_PATH, "utf8");

  assertEqual(
    "CF_COUNTRY_TO_REGION",
    CF_COUNTRY_TO_REGION,
    extractObjectLiteral(workerSrc, "CF_COUNTRY_TO_REGION"),
  );

  assertEqual(
    "REGION_BASE",
    REGION_BASE_PATHS,
    extractObjectLiteral(workerSrc, "REGION_BASE"),
  );

  assertEqual(
    "GCC_ARABIC_LANDING_PATH",
    GCC_ARABIC_LANDING_PATH,
    extractStringConst(workerSrc, "GCC_ARABIC_LANDING_PATH"),
  );

  assertEqual(
    "REGION_PAGES",
    [...REGION_SHARED_PAGES],
    extractStringArray(workerSrc, "REGION_PAGES"),
  );

  assertEqual(
    "REGIONAL_SUPPORT",
    [...REGIONAL_SUPPORT_REGIONS].sort(),
    extractSet(workerSrc, "REGIONAL_SUPPORT").sort(),
  );

  assertEqual(
    "US_ONLY",
    [...US_ONLY_SUBPATHS].sort(),
    extractSet(workerSrc, "US_ONLY").sort(),
  );

  if (process.exitCode) {
    console.error(
      "\nWorker geo constants are out of sync with lib/geo/geo-constants.ts",
    );
    process.exit(1);
  }

  console.log("Worker geo constants are in sync with lib/geo/geo-constants.ts");
}

main();
