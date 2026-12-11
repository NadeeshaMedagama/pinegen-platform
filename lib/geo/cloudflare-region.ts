/**
 * Geo-routing core logic - shared by Next.js proxy (proxy.ts) and
 * used as the reference implementation for the Cloudflare Worker.
 *
 * Architecture:
 *   config/regions.ts          ← region metadata (name, currency, basePath …)
 *   lib/geo/geo-constants.ts   ← routing constants (country map, cookie names …)
 *   lib/geo/cloudflare-region.ts (this file) ← routing decision engine
 *   proxy.ts                   ← origin-side middleware, calls resolveGeoRouting()
 *   cloudflare-workers/geo-router/src/index.ts ← edge Worker (self-contained copy)
 *
 * Active geo regions:  us | uk | au | sg | ar
 * Legacy locales archived under archive/legacy-locale-pages/ (de/fr/hi/it/zh)
 */

import type { RegionCode } from "@/config/regions";
import { getRegionFromPath, regions } from "@/config/regions";
import {
  CF_COUNTRY_TO_REGION,
  GEO_OPTOUT_COOKIE,
  GEO_OPTOUT_QUERY,
  REGION_MANUAL_COOKIE,
  GEO_REGION_CODES,
  GEO_SKIP_EXACT_HUBS,
  GEO_SKIP_EXACT_PATHS,
  GEO_SKIP_PREFIXES,
  GCC_ARABIC_LANDING_PATH,
  REGION_BASE_PATHS,
  REGION_COOKIE_MAX_AGE,
  REGION_COOKIE_NAME,
  REGION_SHARED_PAGES,
  REGIONAL_SUPPORT_REGIONS,
  REGIONS_WITH_USER_MANUAL,
  REGIONS_WITH_FEATURES,
  US_ONLY_SUBPATHS,
} from "@/lib/geo/geo-constants";

export {
  CF_COUNTRY_TO_REGION,
  GEO_OPTOUT_COOKIE,
  GEO_OPTOUT_QUERY,
  REGION_MANUAL_COOKIE,
  REGION_COOKIE_NAME,
  REGION_COOKIE_MAX_AGE,
};

/** Prevent shared caches from storing geo-personalized 302 responses. */
export const GEO_REDIRECT_CACHE_CONTROL =
  "private, no-store, max-age=0" as const;

const GEO_REGION_SET = new Set<string>(GEO_REGION_CODES);

// ─── Types ────────────────────────────────────────────────────────────────────

export type GeoRoutingInput = {
  pathname: string;
  search: string;
  cookieHeader: string;
  cfCountry: string | null;
  /** Dev/test override via ?cf_country=GB */
  devCountryOverride?: string | null;
  hostname?: string;
  geoEnabled?: boolean;
};

export type GeoRoutingResult =
  | { action: "pass" }
  | {
      action: "redirect";
      url: string;
      setCookie: RegionCode | null;
      /** Sticky manual selection from switcher or ?region= */
      setManualCookie?: boolean;
      clearManualCookie?: boolean;
      setOptOutCookie?: boolean;
      clearOptOutCookie?: boolean;
    }
  | {
      action: "set_cookie";
      region: RegionCode;
      setManualCookie?: boolean;
      clearManualCookie?: boolean;
      setOptOutCookie?: boolean;
      clearOptOutCookie?: boolean;
    };

export type RegionalUnavailablePathFallback = {
  region: Exclude<RegionCode, "global">;
  target: string;
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function normalizePath(pathname: string): string {
  if (!pathname) return "/";
  if (pathname.length > 1 && pathname.endsWith("/")) {
    return pathname.slice(0, -1);
  }
  return pathname;
}

export function readCfCountry(
  headers: { get(name: string): string | null },
  devOverride?: string | null,
): string | null {
  const override = devOverride?.trim().toUpperCase();
  if (override) return override;

  // Require cf-ray so spoofed CF-IPCountry cannot be sent directly to origin.
  if (!headers.get("cf-ray")) return null;

  const raw =
    headers.get("cf-ipcountry") ||
    headers.get("CF-IPCountry") ||
    headers.get("x-cf-ipcountry");
  const country = raw?.trim().toUpperCase();
  return country && country !== "XX" && country !== "T1" ? country : null;
}

/** Parse a single cookie value from a raw Cookie header (exact name match). */
export function getCookieValue(
  cookieHeader: string,
  name: string,
): string | null {
  if (!cookieHeader) return null;
  const prefix = `${name}=`;
  for (const part of cookieHeader.split(";")) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      return trimmed.slice(prefix.length).trim() || null;
    }
  }
  return null;
}

/** Strip consumed geo params from redirect destinations (UTM etc. are preserved). */
export function sanitizeGeoRedirectSearch(search: string): string {
  if (!search) return "";
  try {
    const params = new URLSearchParams(
      search.startsWith("?") ? search.slice(1) : search,
    );
    params.delete("cf_country");
    params.delete(GEO_OPTOUT_QUERY);
    const serialized = params.toString();
    return serialized ? `?${serialized}` : "";
  } catch {
    return "";
  }
}

export function countryToRegion(country: string | null): RegionCode {
  if (!country) return "global";
  return (CF_COUNTRY_TO_REGION[country] as RegionCode) ?? "global";
}

export function isGeoRegionCode(value: string): value is RegionCode {
  return value in regions && GEO_REGION_SET.has(value);
}

// ─── Skip rules ───────────────────────────────────────────────────────────────

export function shouldSkipGeoRouting(pathname: string): boolean {
  const path = normalizePath(pathname);

  for (const prefix of GEO_SKIP_PREFIXES) {
    if (path.startsWith(prefix)) return true;
  }
  if (GEO_SKIP_EXACT_PATHS.has(path)) return true;
  if (GEO_SKIP_EXACT_HUBS.has(path)) return true;

  return false;
}

// ─── Regional equivalent path ─────────────────────────────────────────────────

/**
 * Given an active region code and a global (unprefixed) pathname, return the
 * equivalent regional path, or null if no regional variant exists.
 *
 * Examples:
 *   regionalEquivalentPath("uk", "/")         → "/uk"
 *   regionalEquivalentPath("uk", "/pricing")  → "/uk/pricing"
 *   regionalEquivalentPath("ar", "/pricing") → "/ar" (GCC landing-only)
 *   regionalEquivalentPath("us", "/trial")    → null   (trial is global-only at /trial)
 *   regionalEquivalentPath("uk", "/trial")    → null
 */
export function regionalEquivalentPath(
  region: RegionCode,
  pathname: string,
): string | null {
  if (region === "global") return null;

  const path = normalizePath(pathname);
  const base = REGION_BASE_PATHS[region as keyof typeof REGION_BASE_PATHS];
  if (!base) return null;

  if (path === "/") {
    return region === "ar" ? GCC_ARABIC_LANDING_PATH : base;
  }

  const sub = path.replace(/^\//, "");
  if ((REGION_SHARED_PAGES as readonly string[]).includes(sub)) {
    // GCC has no regional sub-pages - send users to the Arabic landing slug.
    if (region === "ar") return GCC_ARABIC_LANDING_PATH;
    return `${base}/${sub}`;
  }

  if (
    sub === "support" &&
    (REGIONAL_SUPPORT_REGIONS as readonly string[]).includes(region)
  ) {
    return `${base}/support`;
  }

  if (
    REGIONS_WITH_USER_MANUAL.has(region) &&
    (sub === "user-manual" || sub === "help-center/user-manual")
  ) {
    return `${base}/user-manual`;
  }

  if (REGIONS_WITH_FEATURES.has(region) && sub === "features") {
    return `${base}/features`;
  }

  if (region === "us" && US_ONLY_SUBPATHS.has(sub)) {
    return `/us/${sub}`;
  }

  return null;
}

/**
 * Regional URL prefixes are intentionally sparse. If a user reaches a regional
 * path that has no page for that region, send them back to the best regional
 * landing page instead of letting Next render a 404.
 */
export function regionalUnavailablePathFallback(
  pathname: string,
): RegionalUnavailablePathFallback | null {
  const path = normalizePath(pathname);
  const region = getRegionFromPath(path);
  if (region === "global") return null;

  if (region === "ar") {
    return path === GCC_ARABIC_LANDING_PATH
      ? null
      : { region, target: GCC_ARABIC_LANDING_PATH };
  }

  const base = REGION_BASE_PATHS[region];
  if (!base) return null;
  if (path === base) return null;

  const subpath = path.slice(base.length).replace(/^\/+/, "");
  if (!subpath) return null;

  const segments = subpath.split("/").filter(Boolean);
  const firstSegment = segments[0] ?? "";

  if (
    segments.length === 1 &&
    (REGION_SHARED_PAGES as readonly string[]).includes(firstSegment)
  ) {
    return null;
  }

  if (
    firstSegment === "support" &&
    (REGIONAL_SUPPORT_REGIONS as readonly string[]).includes(region)
  ) {
    return null;
  }

  if (
    REGIONS_WITH_USER_MANUAL.has(region) &&
    firstSegment === "user-manual" &&
    segments.length <= 2
  ) {
    return null;
  }

  if (
    REGIONS_WITH_FEATURES.has(region) &&
    firstSegment === "features" &&
    segments.length === 1
  ) {
    return null;
  }

  if (
    region === "us" &&
    firstSegment &&
    US_ONLY_SUBPATHS.has(firstSegment) &&
    segments.length <= 2
  ) {
    return null;
  }

  return { region, target: base };
}

// ─── Opt-out detection ────────────────────────────────────────────────────────

export function isManualRegionSelection(cookieHeader: string): boolean {
  return getCookieValue(cookieHeader, REGION_MANUAL_COOKIE) === "1";
}

export function getSavedGeoRegionFromCookie(
  cookieHeader: string,
): RegionCode | null {
  const value = getCookieValue(cookieHeader, REGION_COOKIE_NAME);
  if (!value || value === "global" || !isGeoRegionCode(value)) {
    return null;
  }
  return value;
}

export function isExplicitGlobalOptOut(
  search: string,
  cookieHeader: string,
): boolean {
  try {
    const params = new URLSearchParams(
      search.startsWith("?") ? search.slice(1) : search,
    );
    const q = params.get(GEO_OPTOUT_QUERY)?.trim().toLowerCase();
    if (q === "global") return true;
  } catch {
    // ignore
  }

  if (getCookieValue(cookieHeader, GEO_OPTOUT_COOKIE) === "1") {
    return true;
  }

  // Country switcher → Global sets pinegen_region=global (legacy + defense in depth).
  return getCookieValue(cookieHeader, REGION_COOKIE_NAME) === "global";
}

export function parseRegionQueryOverride(search: string): RegionCode | null {
  try {
    const params = new URLSearchParams(
      search.startsWith("?") ? search.slice(1) : search,
    );
    const q = params.get(GEO_OPTOUT_QUERY)?.trim().toLowerCase();
    if (!q) return null;
    if (q === "global") return "global";
    if (q in regions) return q as RegionCode;
  } catch {
    // ignore
  }
  return null;
}

// ─── Core routing decision ────────────────────────────────────────────────────

/**
 * Resolves the geo routing action for an incoming request.
 * Used by proxy.ts (origin fallback) and mirrored in the Cloudflare Worker.
 *
 * Priority order:
 *  1. geoEnabled=false or skip-list → pass
 *  2. ?region=global or opt-out cookie → pass
 *  3. Already on a regional URL → sync cookie
 *  4. ?region=<code> manual override → redirect (sets sticky manual cookie)
 *  5. Sticky manual region cookie (country switcher) → redirect
 *  6. CF-IPCountry detection → redirect
 */
export function resolveGeoRouting(input: GeoRoutingInput): GeoRoutingResult {
  const path = normalizePath(input.pathname);

  if (input.geoEnabled === false || shouldSkipGeoRouting(path)) {
    return { action: "pass" };
  }

  const pathRegion = getRegionFromPath(path);
  const queryRegion = parseRegionQueryOverride(input.search);

  if (
    queryRegion === "global" ||
    isExplicitGlobalOptOut(input.search, input.cookieHeader)
  ) {
    return { action: "pass" };
  }

  // Already on a regional URL - sync cookie; do not override sticky manual pick via deep link
  if (pathRegion !== "global") {
    if (isManualRegionSelection(input.cookieHeader)) {
      const savedRegion = getSavedGeoRegionFromCookie(input.cookieHeader);
      if (savedRegion && savedRegion !== pathRegion) {
        return { action: "set_cookie", region: savedRegion };
      }
    }
    return { action: "set_cookie", region: pathRegion };
  }

  // Manual ?region=<code> override on a global path
  if (queryRegion) {
    const target =
      regionalEquivalentPath(queryRegion, path) ??
      regions[queryRegion].basePath;
    if (target && target !== path) {
      return {
        action: "redirect",
        url: target + sanitizeGeoRedirectSearch(input.search),
        setCookie: queryRegion,
        setManualCookie: true,
        clearOptOutCookie: true,
      };
    }
    return {
      action: "set_cookie",
      region: queryRegion,
      setManualCookie: true,
      clearOptOutCookie: true,
    };
  }

  // Sticky manual selection (country switcher) - honored until Global opt-out
  if (isManualRegionSelection(input.cookieHeader)) {
    const savedRegion = getSavedGeoRegionFromCookie(input.cookieHeader);
    if (savedRegion) {
      const target =
        regionalEquivalentPath(savedRegion, path) ??
        regions[savedRegion].basePath;
      if (target && target !== path) {
        return {
          action: "redirect",
          url: target + sanitizeGeoRedirectSearch(input.search),
          setCookie: savedRegion,
        };
      }
      return { action: "set_cookie", region: savedRegion };
    }
  }

  // CF-IPCountry detection
  const cfCountry = input.devCountryOverride
    ? input.devCountryOverride.trim().toUpperCase()
    : input.cfCountry;
  const detected = countryToRegion(cfCountry);
  if (detected === "global") {
    return { action: "pass" };
  }

  const target = regionalEquivalentPath(detected, path);
  if (!target || target === path) {
    return { action: "pass" };
  }

  return {
    action: "redirect",
    url: target + sanitizeGeoRedirectSearch(input.search),
    setCookie: detected,
  };
}

// ─── Cookie builder (server-side) ────────────────────────────────────────────

export function buildGeoOptOutSetCookieHeader(enabled: boolean): string {
  const secure =
    typeof process !== "undefined" && process.env.NODE_ENV === "production"
      ? "; Secure"
      : "";
  if (enabled) {
    return `${GEO_OPTOUT_COOKIE}=1; Path=/; Max-Age=${REGION_COOKIE_MAX_AGE}; SameSite=Lax; HttpOnly${secure}`;
  }
  return `${GEO_OPTOUT_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax; HttpOnly${secure}`;
}

export function buildRegionSetCookieHeader(region: RegionCode): string {
  const secure =
    typeof process !== "undefined" && process.env.NODE_ENV === "production"
      ? "; Secure"
      : "";
  return `${REGION_COOKIE_NAME}=${region}; Path=/; Max-Age=${REGION_COOKIE_MAX_AGE}; SameSite=Lax${secure}`;
}

export function buildRegionManualSetCookieHeader(enabled: boolean): string {
  const secure =
    typeof process !== "undefined" && process.env.NODE_ENV === "production"
      ? "; Secure"
      : "";
  if (enabled) {
    return `${REGION_MANUAL_COOKIE}=1; Path=/; Max-Age=${REGION_COOKIE_MAX_AGE}; SameSite=Lax; HttpOnly${secure}`;
  }
  return `${REGION_MANUAL_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax; HttpOnly${secure}`;
}

export function appendGeoPreferenceCookies(
  response: { headers: { append(name: string, value: string): void } },
  result: Extract<GeoRoutingResult, { action: "redirect" | "set_cookie" }>,
): void {
  if (result.setOptOutCookie) {
    response.headers.append("Set-Cookie", buildGeoOptOutSetCookieHeader(true));
  }
  if (result.clearOptOutCookie) {
    response.headers.append("Set-Cookie", buildGeoOptOutSetCookieHeader(false));
  }
  if (result.setManualCookie) {
    response.headers.append(
      "Set-Cookie",
      buildRegionManualSetCookieHeader(true),
    );
  }
  if (result.clearManualCookie) {
    response.headers.append(
      "Set-Cookie",
      buildRegionManualSetCookieHeader(false),
    );
  }
}
