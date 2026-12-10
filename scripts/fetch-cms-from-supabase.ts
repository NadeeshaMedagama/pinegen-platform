/**
 * Fetches the latest published (prod) CMS content from Supabase and
 * synchronises it with the relevant local files to prevent content conflicts.
 *
 * What it does
 * ────────────
 *  1. Queries every row in `cms_pages` where env_key = 'prod'.
 *  2. Writes a full snapshot to  data/cms-snapshot.json  for reference / auditing.
 *  3. If Supabase has a `features/en` row, it back-patches the hardcoded
 *     sections array in  lib/cms/seed-features-defaults.ts  so the local
 *     TypeScript default matches the live CMS content exactly.
 *
 * Requires SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY in .env.local
 *
 * Usage:
 *   npx tsx scripts/fetch-cms-from-supabase.ts
 *   npm run cms:fetch
 */

import path from "path";
import fs from "fs";
import { config as loadEnv } from "dotenv";

const root = process.cwd();
loadEnv({ path: path.resolve(root, ".env") });
loadEnv({ path: path.resolve(root, ".env.local"), override: true });
loadEnv({ path: path.resolve(root, ".env.production.local"), override: true });

// ── Validate env ─────────────────────────────────────────────────────────────
const supabaseUrl = process.env.SUPABASE_URL?.trim();
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

if (!supabaseUrl || !supabaseKey) {
  console.error(
    "\nSupabase is not configured.\n" +
      "Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local\n"
  );
  process.exit(1);
}

// ── Types ────────────────────────────────────────────────────────────────────

type CmsRow = {
  env_key: string;
  page_key: string;
  locale: string;
  payload: Record<string, unknown> | null;
  revision: number | null;
  updated_at: string | null;
  updated_by: string | null;
};

type SnapshotEntry = {
  pageKey: string;
  locale: string;
  revision: number | null;
  updatedAt: string | null;
  updatedBy: string | null;
  payload: Record<string, unknown>;
};

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Normalise a keyed-map object to an array (mirrors normalize-cms-payload.ts). */
function cmsArrayFromKeyedMap<T>(value: unknown): T[] {
  if (value == null) return [];
  if (Array.isArray(value)) return value as T[];
  if (typeof value !== "object") return [];
  const entries = Object.entries(value as Record<string, unknown>);
  if (!entries.length) return [];
  const allNumericKeys = entries.every(([k]) => /^\d+$/.test(k));
  if (allNumericKeys) {
    return entries
      .sort(([a], [b]) => Number(a) - Number(b))
      .map(([, v]) => v as T);
  }
  return entries.map(([key, v]) => {
    if (v && typeof v === "object" && !Array.isArray(v)) {
      const item = { ...(v as Record<string, unknown>) };
      if (typeof item.id !== "string" || !item.id.trim()) item.id = key;
      return item as T;
    }
    return v as T;
  });
}

/** Strip CMS storage meta-keys from a payload before saving locally. */
const META_KEYS = new Set([
  "updatedAt", "updatedAtMs", "updatedBy", "revision", "page", "locale", "cmsEnv",
]);

function stripMeta(row: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    if (!META_KEYS.has(k)) out[k] = v;
  }
  return out;
}

/** Serialize a JS value as a pretty JSON string with 2-space indent. */
function prettyJson(value: unknown): string {
  return JSON.stringify(value, null, 2);
}

/** Write a file only when its content has changed, returns true if written. */
function writeIfChanged(filePath: string, content: string): boolean {
  const existing = fs.existsSync(filePath)
    ? fs.readFileSync(filePath, "utf8")
    : null;
  if (existing === content) return false;
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, "utf8");
  return true;
}

// ── Patch seed-features-defaults.ts ─────────────────────────────────────────

/**
 * Back-patches the FEATURES_SECTIONS export in seed-features-defaults.ts and
 * the seedFeaturesDefaults() return value with the latest CMS data so the
 * local TypeScript default stays in sync with Supabase.
 */
function patchFeaturesDefaults(featuresPayload: Record<string, unknown>): void {
  const defaultsPath = path.join(
    root,
    "lib",
    "cms",
    "seed-features-defaults.ts"
  );

  if (!fs.existsSync(defaultsPath)) {
    console.warn(
      "  ⚠  seed-features-defaults.ts not found – skipping patch."
    );
    return;
  }

  // Extract and normalise the sections array from the CMS payload
  const rawSections = cmsArrayFromKeyedMap<Record<string, unknown>>(
    featuresPayload.sections
  ).map((s) => ({
    ...s,
    isVisible: s.isVisible !== false,
    benefits: Array.isArray(s.benefits)
      ? s.benefits
      : s.benefits
      ? [s.benefits]
      : undefined,
    steps: Array.isArray(s.steps)
      ? s.steps
      : s.steps
      ? [s.steps]
      : undefined,
  }));

  if (!rawSections.length) {
    console.log(
      "  ℹ  Features CMS payload has no sections – leaving seed-features-defaults.ts unchanged."
    );
    return;
  }

  // Meta fields for seedFeaturesDefaults()
  const metaTitle =
    typeof featuresPayload.metaTitle === "string"
      ? featuresPayload.metaTitle
      : "PineGen AI Features | The Best Pine Script Generator";
  const metaDescription =
    typeof featuresPayload.metaDescription === "string"
      ? featuresPayload.metaDescription
      : "Explore all the features of PineGen AI, from instant code generation to real-time compilation, chat memory, and backtesting.";
  const h1 =
    typeof featuresPayload.h1 === "string"
      ? featuresPayload.h1
      : "PineGen AI Features";
  const introText =
    typeof featuresPayload.introText === "string"
      ? featuresPayload.introText
      : "Everything you need to automate your trading strategies faster.";

  // Render the TypeScript file
  const sectionsJson = prettyJson(rawSections);
  // Indent each line of the JSON by 2 spaces to fit inside the const body
  const indentedSections = sectionsJson
    .split("\n")
    .map((line) => `  ${line}`)
    .join("\n");

  const newContent = `import type { FeaturesCmsPayload, FeaturesSectionItem } from "./types";

// AUTO-GENERATED by scripts/fetch-cms-from-supabase.ts
// Last synced: ${new Date().toISOString()}
// Source: Supabase cms_pages (env_key=prod, page_key=features, locale=en)
// Do not edit manually – run \`npm run cms:fetch\` to refresh.

export const FEATURES_SECTIONS: FeaturesSectionItem[] = ${indentedSections};

export function seedFeaturesDefaults(): FeaturesCmsPayload {
  return {
    metaTitle: ${JSON.stringify(metaTitle)},
    metaDescription: ${JSON.stringify(metaDescription)},
    h1: ${JSON.stringify(h1)},
    introText: ${JSON.stringify(introText)},
    sections: FEATURES_SECTIONS,
  };
}
`;

  const changed = writeIfChanged(defaultsPath, newContent);
  if (changed) {
    console.log(
      `  ✔  lib/cms/seed-features-defaults.ts patched (${rawSections.length} sections)`
    );
  } else {
    console.log(
      "  ✔  lib/cms/seed-features-defaults.ts already up to date"
    );
  }
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  const { createClient } = await import("@supabase/supabase-js");

  const db = createClient(supabaseUrl!, supabaseKey!, {
    auth: { persistSession: false },
  });

  console.log(
    `\n── Fetching latest published CMS content from Supabase (env_key=prod) ──\n`
  );

  // Fetch ALL prod rows (paginate in chunks of 1000 to handle large tables)
  const PAGE_SIZE = 1000;
  let allRows: CmsRow[] = [];
  let rangeStart = 0;

  while (true) {
    const { data, error } = await db
      .from("cms_pages")
      .select(
        "env_key, page_key, locale, payload, revision, updated_at, updated_by"
      )
      .eq("env_key", "prod")
      .range(rangeStart, rangeStart + PAGE_SIZE - 1)
      .order("page_key", { ascending: true })
      .order("locale", { ascending: true });

    if (error) {
      console.error("  ✗  Supabase query failed:", error.message);
      process.exit(1);
    }

    if (!data || data.length === 0) break;

    allRows = allRows.concat(data as CmsRow[]);
    console.log(
      `  → Fetched rows ${rangeStart + 1}–${rangeStart + data.length}`
    );

    if (data.length < PAGE_SIZE) break; // last page
    rangeStart += PAGE_SIZE;
  }

  if (allRows.length === 0) {
    console.warn(
      "\n  ⚠  No published rows found (env_key=prod). Nothing to sync.\n"
    );
    return;
  }

  console.log(`\n  Total rows fetched: ${allRows.length}\n`);

  // ── Build snapshot object ─────────────────────────────────────────────────

  const snapshot: Record<string, Record<string, SnapshotEntry>> = {};
  const featuresRows: Record<string, Record<string, unknown>> = {};

  for (const row of allRows) {
    const payload = stripMeta((row.payload ?? {}) as Record<string, unknown>);
    const entry: SnapshotEntry = {
      pageKey: row.page_key,
      locale: row.locale,
      revision: row.revision,
      updatedAt: row.updated_at,
      updatedBy: row.updated_by,
      payload,
    };

    if (!snapshot[row.page_key]) snapshot[row.page_key] = {};
    snapshot[row.page_key]![row.locale] = entry;

    if (row.page_key === "features") {
      featuresRows[row.locale] = payload;
    }
  }

  // ── 1. Write cms-snapshot.json ─────────────────────────────────────────────

  const snapshotPath = path.join(root, "data", "cms-snapshot.json");
  const snapshotContent = prettyJson({
    generatedAt: new Date().toISOString(),
    source: "Supabase cms_pages (env_key=prod)",
    totalRows: allRows.length,
    pages: snapshot,
  });

  const snapshotChanged = writeIfChanged(snapshotPath, snapshotContent);
  console.log(
    snapshotChanged
      ? `  ✔  data/cms-snapshot.json written (${allRows.length} rows)`
      : "  ✔  data/cms-snapshot.json already up to date"
  );

  // ── 2. Write per-page snapshot files ──────────────────────────────────────

  const pageKeys = Object.keys(snapshot).sort();
  for (const pageKey of pageKeys) {
    const pageData = snapshot[pageKey]!;
    const locales = Object.keys(pageData).sort();
    const outPath = path.join(root, "data", `cms-${pageKey}.json`);
    const content = prettyJson({
      generatedAt: new Date().toISOString(),
      source: `Supabase cms_pages (env_key=prod, page_key=${pageKey})`,
      locales,
      data: pageData,
    });
    const changed = writeIfChanged(outPath, content);
    console.log(
      changed
        ? `  ✔  data/cms-${pageKey}.json written (locales: ${locales.join(", ")})`
        : `  ✔  data/cms-${pageKey}.json already up to date`
    );
  }

  // ── 3. Sync features page → seed-features-defaults.ts ─────────────────────

  const featuresEn = featuresRows["en"];
  if (featuresEn) {
    console.log("\n  Syncing features/en → lib/cms/seed-features-defaults.ts");
    patchFeaturesDefaults(featuresEn);
  } else {
    console.log(
      "\n  ℹ  No features/en row in Supabase – seed-features-defaults.ts left unchanged."
    );
  }

  // ── Summary ───────────────────────────────────────────────────────────────

  console.log("\n──────────────────────────────────────────────────────────────");
  console.log(
    `  CMS sync complete. ${allRows.length} row(s) across ${pageKeys.length} page type(s).`
  );
  const outputFiles = [
    "data/cms-snapshot.json",
    ...pageKeys.map((k) => `data/cms-${k}.json`),
    ...(featuresEn ? ["lib/cms/seed-features-defaults.ts"] : []),
  ];
  console.log("\n  Updated files:");
  for (const f of outputFiles) {
    console.log(`    • ${f}`);
  }
  console.log();
}

main().catch((e: unknown) => {
  console.error("\nFetch failed:", e);
  process.exit(1);
});
