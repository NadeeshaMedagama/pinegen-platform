/**
 * Geo-routing constants - canonical single source of truth.
 *
 * Imported by:
 *   - lib/geo/cloudflare-region.ts   (Next.js server / proxy)
 *
 * The Cloudflare Worker (cloudflare-workers/geo-router/src/index.ts) CANNOT
 * import from the Next.js app at build time, so its constants are inlined with
 * a comment pointing back here. Keep both in sync when making changes.
 *
 * Active geo regions (have live app/<region>/ route folders):
 *   us | uk | au | sg | ar (GCC/Arabic)
 *
 * Legacy language locales (de/fr/hi/it/zh) are archived under
 *   archive/legacy-locale-pages/ and 301-redirect to their global equivalents.
 *
 * Legacy geo sub-pages (regional support/resources mirrors, GCC sub-pages, etc.)
 * are archived under archive/legacy-geo-pages/.
 */

/** Cookie name that records the user's current or detected region. */
export const REGION_COOKIE_NAME = "pinegen_region" as const;

/** Cookie lifetime - 1 year in seconds. */
export const REGION_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/** Cookie set when user explicitly opts out of geo auto-routing. */
export const GEO_OPTOUT_COOKIE = "pinegen_geo_optout" as const;

/**
 * HttpOnly flag set when the user picks a region in the country switcher.
 * While present, saved `pinegen_region` wins over CF-IPCountry on global paths.
 */
export const REGION_MANUAL_COOKIE = "pinegen_region_manual" as const;

/** Query-param key that carries a manual region override (?region=uk). */
export const GEO_OPTOUT_QUERY = "region" as const;

/**
 * ISO 3166-1 alpha-2 Cloudflare CF-IPCountry header values → marketing region code.
 *
 * Add / remove mappings here only. The Worker and proxy both derive their
 * routing decisions from this table.
 */
export const CF_COUNTRY_TO_REGION: Readonly<Record<string, string>> = {
  // English-language geo regions
  US: "us",
  GB: "uk",
  UK: "uk",
  IE: "uk",
  AU: "au",
  NZ: "au",
  SG: "sg",
  CA: "ca",
  ZA: "za",
  PH: "ph",
  TR: "tr",
  TH: "th",
  PL: "pl",
  NL: "nl",
  FR: "fr",
  // GCC / Arabic region - Gulf Cooperation Council countries only
  AE: "ar",
  SA: "ar",
  QA: "ar",
  KW: "ar",
  BH: "ar",
  OM: "ar",
} as const;

/**
 * All active geo region codes (excludes "global").
 * Mirrors GEO_REGION_CODES in config/regions.ts.
 */
export const GEO_REGION_CODES = [
  "us",
  "uk",
  "au",
  "sg",
  "ar",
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
export type GeoRegionCode = (typeof GEO_REGION_CODES)[number];

/** Base URL path for each active geo region. */
export const REGION_BASE_PATHS: Readonly<Record<GeoRegionCode, string>> = {
  us: "/us",
  uk: "/uk",
  au: "/au",
  sg: "/sg",
  ar: "/ar",
  tr: "/tr",
  ca: "/ca",
  sa: "/sa",
  ae: "/ae",
  za: "/za",
  ph: "/ph",
  th: "/th",
  pl: "/pl",
  nl: "/nl",
  fr: "/fr",
} as const;

/** Public Arabic/GCC landing page. /ar is the active GCC Arabic landing path. */
export const GCC_ARABIC_LANDING_PATH = "/ar" as const;

export const REGION_SHARED_PAGES = [
  "pricing",
  "frequently-asked-questions",
  "contact-us",
  "features",
] as const;

export const NEW_GEO_REGIONS = [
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

export const REGIONS_WITH_USER_MANUAL: ReadonlySet<string> = new Set([
  "us",
  ...NEW_GEO_REGIONS,
]);

export const REGIONS_WITH_FEATURES: ReadonlySet<string> = new Set([
  "us",
  "uk",
  "au",
  "sg",
  ...NEW_GEO_REGIONS,
]);

export const US_ONLY_SUBPATHS: ReadonlySet<string> = new Set(["user-manual"]);

/**
 * Geo regions with a live `app/<region>/support/` route.
 * Regional support pages are archived; all visitors use global `/support`.
 */
export const REGIONAL_SUPPORT_REGIONS = [] as const;

/**
 * URL path prefixes that should never be geo-redirected.
 * Add new global-only hubs here as the site grows.
 */
export const GEO_SKIP_EXACT_PATHS: ReadonlySet<string> = new Set([
  "/login",
  "/signup",
  "/signup/success",
  "/payment-success",
  "/payment/success",
  "/paddle-checkout",
  "/sitemap.xml",
  "/robots.txt",
  "/trial",
  // Global legal pages - same content for all countries, no geo redirect
  "/privacy",
  "/refund",
  "/terms",
  "/terms-and-conditions",
  "/terms-of-service",
]);

/** Path prefixes that are global-only (not duplicated per geo region). */
export const GEO_SKIP_PREFIXES = [
  "/api/",
  "/app",
  "/_next/",
  "/cms-editor-space",
  "/admin",
  "/blog/",
  "/learn-in-depth/",
  "/resources",
  "/help-center/",
] as const;

/** Exact paths that are also global-only hubs (checked before prefix matching). */
export const GEO_SKIP_EXACT_HUBS: ReadonlySet<string> = new Set([
  "/blog",
  "/learn-in-depth",
  "/ar",
  "/status",
  "/resources",
  "/help-center",
]);
