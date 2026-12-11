/**
 * Shared metadata extraction and lookup helper for CMS page loaders (spec: A6.5 · A9 · N23).
 *
 * Preserves the exact fallback order of the existing page loaders while returning
 * `{ requestedLocale, servedLocale, updatedAt, isFallback }` from `CMS_STORAGE_META_KEYS` rows
 * so the schema platform knows the real language and modification date of what rendered.
 */
import { getCmsCacheService } from "@/lib/cms/cache/cms-cache";
import { CMS_STORAGE_META_KEYS } from "@/lib/cms/history-store";
import {
  cmsPreviewRowMatchesOwner,
  resolveCmsStorageContext,
  type CmsStorageContext,
} from "@/lib/cms/resolve-cms-preview";
import type { CmsPageKey } from "@/lib/cms/types";

export interface CmsLoadMeta {
  readonly requestedLocale: string;
  readonly servedLocale: string;
  readonly publishedAt?: string;
  readonly updatedAt?: string;
  readonly isFallback: boolean;
}

export interface CmsPayloadWithMeta<TPayload> {
  readonly payload: TPayload;
  readonly meta: CmsLoadMeta;
}

export interface CmsCacheReader {
  findPage(
    page: CmsPageKey,
    locale: string,
    envKey: string,
  ): Promise<Record<string, unknown> | null>;
}

export interface CmsRowLookupDeps {
  readonly getCache?: () => CmsCacheReader;
  readonly getStorageContext?: () => Promise<CmsStorageContext>;
}

export interface CmsRowLookupResult<TShape extends Record<string, unknown>> {
  readonly row: Record<string, unknown> | null;
  readonly payload: TShape | null;
  readonly meta: CmsLoadMeta;
}

/** Locales that have dedicated message JSON files in `lib/cms/seed-from-messages.ts`. */
export const MESSAGE_SEEDED_LOCALES = new Set([
  "en",
  "us",
  "ar",
  "fr",
  "de",
  "hi",
  "it",
  "zh",
]);

export function normalizeCmsLocale(locale: string | undefined): string {
  return (locale || "en").trim().toLowerCase() || "en";
}

/** Strip internal storage keys (`CMS_STORAGE_META_KEYS`) from a raw CMS row. */
export function stripCmsStorageMeta<TShape extends Record<string, unknown>>(
  row: Record<string, unknown>,
): TShape {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    if (!CMS_STORAGE_META_KEYS.has(k)) {
      out[k] = v;
    }
  }
  return out as TShape;
}

function parseRowTimestamp(
  raw: unknown,
  rawMs?: unknown,
): string | undefined {
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return undefined;
    const ms = Date.parse(trimmed);
    return Number.isFinite(ms) ? trimmed : undefined;
  }
  if (raw instanceof Date && Number.isFinite(raw.getTime())) {
    return raw.toISOString();
  }
  if (
    raw !== null &&
    typeof raw === "object" &&
    "toDate" in raw &&
    typeof (raw as { toDate?: unknown }).toDate === "function"
  ) {
    const converted = (raw as { toDate: () => Date }).toDate();
    if (converted instanceof Date && Number.isFinite(converted.getTime())) {
      return converted.toISOString();
    }
  }
  if (typeof rawMs === "number" && Number.isFinite(rawMs) && rawMs > 0) {
    return new Date(rawMs).toISOString();
  }
  return undefined;
}

/**
 * Normalize an `updatedAt` value from a CMS row into a valid ISO string, or `undefined`.
 * Never falls back to the current time (spec: N23).
 */
export function extractCmsUpdatedAt(row: Record<string, unknown>): string | undefined {
  return parseRowTimestamp(row.updatedAt, row.updatedAtMs);
}

/**
 * Normalize a `publishedAt` (else `createdAt`, per D16) timestamp from a CMS row into a valid ISO string,
 * or `undefined` when neither is present (spec: v8 · Q5 · D16 · N23).
 */
export function extractCmsPublishedAt(row: Record<string, unknown>): string | undefined {
  return (
    parseRowTimestamp(row.publishedAt, row.publishedAtMs) ??
    parseRowTimestamp(row.createdAt, row.createdAtMs)
  );
}

function readRowLocale(row: Record<string, unknown>, fallbackLocale: string): string {
  if (typeof row.locale === "string" && row.locale.trim() !== "") {
    return row.locale.trim().toLowerCase();
  }
  return fallbackLocale;
}

async function findMatchingRow(
  cache: CmsCacheReader,
  storage: CmsStorageContext,
  page: CmsPageKey,
  locale: string,
): Promise<Record<string, unknown> | null> {
  let row = await cache.findPage(page, locale, storage.envKey);
  if (!cmsPreviewRowMatchesOwner(row, storage.previewOwnerId)) {
    row = await cache.findPage(page, locale, storage.liveEnvKey);
  }
  return row;
}

/**
 * Fetch a CMS row for `page`, trying `requestedLocale` first and then `fallbackLocales` in order,
 * preserving storage metadata alongside the stripped payload (spec: N23).
 */
export async function loadCmsRowWithMeta<TShape extends Record<string, unknown>>(
  page: CmsPageKey,
  locale: string,
  fallbackLocales: readonly string[] = ["en"],
  deps: CmsRowLookupDeps = {},
): Promise<CmsRowLookupResult<TShape>> {
  const requestedLocale = normalizeCmsLocale(locale);
  const storage = await (deps.getStorageContext ?? resolveCmsStorageContext)();
  const cache = (deps.getCache ?? getCmsCacheService)();

  const directRow = await findMatchingRow(cache, storage, page, requestedLocale);
  if (directRow) {
    const servedLocale = readRowLocale(directRow, requestedLocale);
    return {
      row: directRow,
      payload: stripCmsStorageMeta<TShape>(directRow),
      meta: {
        requestedLocale,
        servedLocale,
        publishedAt: extractCmsPublishedAt(directRow),
        updatedAt: extractCmsUpdatedAt(directRow),
        isFallback: servedLocale !== requestedLocale,
      },
    };
  }

  for (const fallback of fallbackLocales) {
    const fbLocale = normalizeCmsLocale(fallback);
    if (fbLocale === requestedLocale) continue;
    const fbRow = await findMatchingRow(cache, storage, page, fbLocale);
    if (fbRow) {
      const servedLocale = readRowLocale(fbRow, fbLocale);
      return {
        row: fbRow,
        payload: stripCmsStorageMeta<TShape>(fbRow),
        meta: {
          requestedLocale,
          servedLocale,
          publishedAt: extractCmsPublishedAt(fbRow),
          updatedAt: extractCmsUpdatedAt(fbRow),
          isFallback: true,
        },
      };
    }
  }

  return {
    row: null,
    payload: null,
    meta: {
      requestedLocale,
      servedLocale: requestedLocale,
      publishedAt: undefined,
      updatedAt: undefined,
      isFallback: false,
    },
  };
}
