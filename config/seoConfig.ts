/**
 * Central SEO & geo-targeting configuration - single source of truth.
 *
 * All hreflang tags, canonical rules, alternate URLs, locale/country mappings,
 * and regional URL structures must be derived from this file.
 *
 * Region metadata (names, currencies, base paths) lives in `config/regions.ts`.
 * This module adds search-engine indexing rules on top of that registry.
 */

import {
  GEO_REGION_CODES,
  REGION_PAGES,
  regions,
  type RegionCode,
  type RegionPageSlug,
} from "@/config/regions";
import { CF_COUNTRY_TO_REGION } from "@/lib/geo/geo-constants";

// ─── Core constants ───────────────────────────────────────────────────────────

export const SEO_SITE_NAME = "PineGen AI" as const;

/** BCP 47 / HTML hreflang token for the global default experience. */
export const SEO_X_DEFAULT_HREFLANG = "x-default" as const;

/** Default region when no geo prefix or country is detected. */
export const SEO_DEFAULT_REGION: RegionCode = "global";

/** Default content locale for the global experience. */
export const SEO_DEFAULT_LOCALE = "en" as const;

/** Generic English hreflang token (global unprefixed URLs). */
export const SEO_EN_HREFLANG = SEO_DEFAULT_LOCALE;

/**
 * Hreflang tokens that always use a trailing slash in alternate URLs.
 * Site-wide canonicals use no trailing slash on sub-pages, so this is empty.
 */
export const SEO_ENGLISH_HREFLANGS = [] as const;
export type SeoEnglishHreflang = (typeof SEO_ENGLISH_HREFLANGS)[number];

/** Canonical landing URL path for GCC / Arabic alternate tags. */
export const SEO_GCC_ARABIC_ALTERNATE_PATH = "/ar" as const;

/** GCC country-specific Arabic hreflang tokens. */
export const SEO_GCC_ARABIC_HREFLANGS = [
  "ar-SA",
  "ar-AE",
  "ar-KW",
  "ar-QA",
  "ar-BH",
  "ar-OM",
] as const;
export type SeoGccArabicHreflang = (typeof SEO_GCC_ARABIC_HREFLANGS)[number];

/** Active geo regions included in hreflang alternates and sitemaps. */
export const SEO_INDEXABLE_REGIONS = [...GEO_REGION_CODES] as const;
export type SeoIndexableRegion = (typeof SEO_INDEXABLE_REGIONS)[number];

/**
 * English geo regions whose marketing sub-pages are indexed at regional URLs
 * (e.g. `/uk/pricing`) with full cross-region hreflang clusters.
 */
export const SEO_INDEXED_GEO_REGIONS = [
  "us",
  "uk",
  "au",
  "sg",
  "tr",
  "ca",
  "sa",
  "ae",
  "za",
  "ph",
  "th",
  "pl",
  "nl",
  "fr",
] as const;
export type SeoIndexedGeoRegion = (typeof SEO_INDEXED_GEO_REGIONS)[number];

/**
 * @deprecated US shared marketing sub-pages are now indexed at regional URLs.
 * Kept only for legacy imports that check old mirrored-path behavior.
 */
export const SEO_MIRRORED_REGION = "us" as const;

/** Marketing sub-pages duplicated under each geo region prefix. */
export const SEO_REGION_SHARED_PAGES = [...REGION_PAGES] as const;
export type SeoRegionSharedPage = RegionPageSlug;

/** Global legal / policy pages - one canonical URL for every country. */
export const SEO_GLOBAL_POLICY_PATHS = [
  "/privacy",
  "/refund",
  "/terms",
  "/terms-and-conditions",
  "/terms-of-service",
] as const;

/** Routes that never receive a regional URL prefix in SEO output. */
export const SEO_GLOBAL_ONLY_PATHS = [
  "/trial",
  "/resources",
  "/blog",
  "/learn-in-depth",
  "/status",
  "/login",
  "/signup",
  "/app",
  ...SEO_GLOBAL_POLICY_PATHS,
] as const;

// ─── Per-region SEO entry (derived from regions.ts) ───────────────────────────

export interface SeoRegionEntry {
  readonly region: SeoIndexableRegion;
  readonly hreflang: string;
  readonly locale: string;
  readonly openGraphLocale: string;
  readonly basePath: string;
  readonly countryCodes: readonly string[];
  readonly indexingStrategy: "indexed" | "mirrored" | "indexed-home-only";
}

function toOpenGraphLocale(locale: string): string {
  return locale.includes("-") ? locale.replace("-", "_") : locale;
}

function buildCountryCodesByRegion(): Record<SeoIndexableRegion, string[]> {
  const map: Record<string, string[]> = {};
  for (const region of SEO_INDEXABLE_REGIONS) {
    map[region] = [];
  }
  for (const [country, region] of Object.entries(CF_COUNTRY_TO_REGION)) {
    if (region in map) {
      map[region].push(country);
    }
  }
  for (const region of SEO_INDEXABLE_REGIONS) {
    map[region].sort();
  }
  return map as Record<SeoIndexableRegion, string[]>;
}

const COUNTRY_CODES_BY_REGION = buildCountryCodesByRegion();

function indexingStrategyFor(
  region: SeoIndexableRegion,
): SeoRegionEntry["indexingStrategy"] {
  if (region === "ar") return "indexed-home-only";
  return "indexed";
}

/** Canonical SEO registry for every indexable geo region. */
export const SEO_REGION_ENTRIES = SEO_INDEXABLE_REGIONS.reduce(
  (acc, region) => {
    const cfg = regions[region];
    acc[region] = {
      region,
      hreflang: cfg.hreflang,
      locale: cfg.locale,
      openGraphLocale: toOpenGraphLocale(cfg.locale),
      basePath: cfg.basePath,
      countryCodes: COUNTRY_CODES_BY_REGION[region],
      indexingStrategy: indexingStrategyFor(region),
    };
    return acc;
  },
  {} as Record<SeoIndexableRegion, SeoRegionEntry>,
);

/** Global region SEO entry (x-default target). */
export const SEO_GLOBAL_ENTRY = {
  region: SEO_DEFAULT_REGION,
  hreflang: SEO_X_DEFAULT_HREFLANG,
  locale: regions.global.locale,
  openGraphLocale: "en_US",
  basePath: regions.global.basePath,
} as const;

/** hreflang token → region code (excludes x-default). */
export const SEO_HREFLANG_TO_REGION: Readonly<
  Record<string, SeoIndexableRegion>
> = Object.fromEntries(
  SEO_INDEXABLE_REGIONS.map((r) => [SEO_REGION_ENTRIES[r].hreflang, r]),
);

/** ISO country code → region code for geo SEO. */
export const SEO_COUNTRY_TO_REGION: Readonly<Record<string, RegionCode>> =
  Object.fromEntries(
    Object.entries(CF_COUNTRY_TO_REGION).map(([country, region]) => [
      country,
      region as RegionCode,
    ]),
  );

/** region code → primary locale string. */
export const SEO_REGION_TO_LOCALE: Readonly<
  Record<SeoIndexableRegion, string>
> = Object.fromEntries(
  SEO_INDEXABLE_REGIONS.map((r) => [r, SEO_REGION_ENTRIES[r].locale]),
) as Record<SeoIndexableRegion, string>;

/** locale / hreflang → region (where applicable). */
export const SEO_LOCALE_TO_REGION: Readonly<
  Record<string, SeoIndexableRegion | typeof SEO_DEFAULT_REGION>
> = {
  [SEO_DEFAULT_LOCALE]: SEO_DEFAULT_REGION,
  ...Object.fromEntries(
    SEO_INDEXABLE_REGIONS.map((r) => [SEO_REGION_ENTRIES[r].locale, r]),
  ),
  ...Object.fromEntries(
    SEO_INDEXABLE_REGIONS.map((r) => [SEO_REGION_ENTRIES[r].hreflang, r]),
  ),
};

export const SEO_INDEXABLE_ROBOTS = {
  index: true,
  follow: true,
} as const;

export const SEO_NOINDEX_FOLLOW_ROBOTS = {
  index: false,
  follow: true,
} as const;
