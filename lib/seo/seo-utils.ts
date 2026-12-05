/**
 * Framework-agnostic SEO utilities - consume `config/seoConfig.ts` only.
 */

import {
  SEO_COUNTRY_TO_REGION,
  SEO_DEFAULT_REGION,
  SEO_ENGLISH_HREFLANGS,
  SEO_EN_HREFLANG,
  SEO_GCC_ARABIC_ALTERNATE_PATH,

  SEO_GLOBAL_ENTRY,
  SEO_GLOBAL_ONLY_PATHS,
  SEO_GLOBAL_POLICY_PATHS,
  SEO_INDEXABLE_REGIONS,
  SEO_INDEXABLE_ROBOTS,
  SEO_REGION_ENTRIES,
  SEO_REGION_SHARED_PAGES,
  SEO_REGION_TO_LOCALE,
  SEO_SITE_NAME,
  SEO_X_DEFAULT_HREFLANG,
  type SeoIndexableRegion,
} from "@/config/seoConfig";
import {
  GEO_REGION_CODES,
  getRegionPath,
  regions,
  type RegionCode,
} from "@/config/regions";
import type {
  SeoAlternateMap,
  SeoCanonicalResult,
  SeoPathInput,
  SeoUrlOptions,
} from "@/lib/seo/types";
import {
  formatAbsoluteUrl as formatCanonicalAbsoluteUrl,
  normalizeOrigin,
  normalizePath,
} from "@/lib/urls/normalize";

const REGIONAL_HOME_PATH = new RegExp(`^\\/(${GEO_REGION_CODES.join("|")})$`);

const ENGLISH_HREFLANG_SET = new Set<string>(SEO_ENGLISH_HREFLANGS);

/** Canonical site rules: homepage alternates end with `/`; sub-pages omit trailing slashes. */
function applyHreflangTrailingSlash(url: string, _hreflang?: string): string {
  try {
    const parsed = new URL(url);
    if (parsed.pathname === "/" || parsed.pathname === "") {
      return `${parsed.origin}/`;
    }
    const cleanPath = parsed.pathname.replace(/\/+$/, "");
    return `${parsed.origin}${cleanPath}${parsed.search}${parsed.hash}`;
  } catch {
    return url.replace(/\/+$/, "");
  }
}

// ─── Path normalization ───────────────────────────────────────────────────────

/** @deprecated Use `normalizePath` from `@/lib/urls` - kept for existing imports. */
export function normalizeSeoPath(path: SeoPathInput): string {
  return normalizePath(path);
}

export function isRegionalHomePath(path: string): boolean {
  const normalized = normalizePath(path);
  return normalized === "/" || REGIONAL_HOME_PATH.test(normalized);
}

export function globalSubPathFromRegionalPath(pathname: string): string {
  const normalized = normalizeSeoPath(pathname);
  const segment = normalized.split("/")[1];
  if (segment && segment in regions && segment !== "global") {
    const base = regions[segment as RegionCode].basePath;
    const sub = normalized.replace(new RegExp(`^${base}`), "") || "/";
    return sub;
  }
  return normalized;
}

export function isRegionSharedPage(path: string): boolean {
  const normalized = normalizeSeoPath(path);
  const slug = normalized.replace(/^\//, "");
  return (SEO_REGION_SHARED_PAGES as readonly string[]).includes(slug);
}

export function isGlobalOnlySeoPath(path: string): boolean {
  const normalized = normalizeSeoPath(path);
  if ((SEO_GLOBAL_ONLY_PATHS as readonly string[]).includes(normalized)) {
    return true;
  }
  return (SEO_GLOBAL_POLICY_PATHS as readonly string[]).some(
    (p) => normalized === p || normalized.startsWith(`${p}/`),
  );
}

export function isMirroredUsPath(pathname: string): boolean {
  return false;
}

export function canonicalPathForMirroredLocalePath(path: string): string {
  const normalized = normalizeSeoPath(path);
  if (!isMirroredUsPath(normalized)) return normalized;
  return globalSubPathFromRegionalPath(normalized);
}

// ─── URL builders ─────────────────────────────────────────────────────────────

export function resolveSeoOrigin(origin?: string): string {
  if (origin) return normalizeOrigin(origin);
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const getConfig = require("@/app/utils/config").default as () => {
      MAIN_DOMAIN: string;
    };
    return normalizeOrigin(getConfig().MAIN_DOMAIN);
  } catch {
    return "https://www.pinegen.ai";
  }
}

export function buildAbsoluteUrl(
  path: SeoPathInput,
  options?: SeoUrlOptions,
): string {
  const origin = resolveSeoOrigin(options?.origin);
  return formatCanonicalAbsoluteUrl(normalizePath(path), origin);
}

export function buildRegionalPath(
  region: SeoIndexableRegion | RegionCode,
  globalPath: string,
): string {
  if (region === SEO_DEFAULT_REGION || region === "global") {
    return normalizeSeoPath(globalPath);
  }
  return getRegionPath(region, normalizeSeoPath(globalPath));
}

export function buildAlternateUrlForRegion(
  region: SeoIndexableRegion,
  globalPath: string,
  options?: SeoUrlOptions,
): string {
  const path = normalizeSeoPath(globalPath);
  const origin = resolveSeoOrigin(options?.origin);

  if (region === "ar") {
    return formatCanonicalAbsoluteUrl(SEO_GCC_ARABIC_ALTERNATE_PATH, origin);
  }

  if (path === "/") {
    return formatCanonicalAbsoluteUrl(regions[region].basePath, origin);
  }

  // /help-center/<slug> is the global canonical for pages that also exist
  // regionally (e.g. /us/frequently-asked-questions, /uk/contact-us).
  // Extract the underlying slug so regional hreflang URLs are built correctly.
  const helpCenterMatch = path.match(/^\/help-center\/(.+)$/);
  if (helpCenterMatch) {
    const slug = helpCenterMatch[1];
    if (isRegionSharedPage(`/${slug}`)) {
      return formatCanonicalAbsoluteUrl(
        `${regions[region].basePath}/${slug}`,
        origin,
      );
    }
  }

  if (isRegionSharedPage(path)) {
    return formatCanonicalAbsoluteUrl(
      `${regions[region].basePath}${path}`,
      origin,
    );
  }

  return formatCanonicalAbsoluteUrl(path, origin);
}

// ─── Canonical ────────────────────────────────────────────────────────────────

export function resolveCanonicalPath(
  region: RegionCode,
  globalPath: string,
): string {
  const path = normalizeSeoPath(globalPath);

  if (isGlobalOnlySeoPath(path)) {
    return path;
  }

  if (region === "ar") {
    return path === "/" ? SEO_GCC_ARABIC_ALTERNATE_PATH : path;
  }

  if (region === SEO_DEFAULT_REGION || region === "global") {
    return getRegionPath("global", path);
  }

  return buildRegionalPath(region, path);
}

export function buildCanonicalUrl(
  region: RegionCode,
  globalPath: string,
  options?: SeoUrlOptions,
): SeoCanonicalResult {
  const canonicalPath = resolveCanonicalPath(region, globalPath);
  return {
    path: canonicalPath,
    absoluteUrl: buildAbsoluteUrl(canonicalPath, options),
  };
}

// ─── hreflang / alternates ────────────────────────────────────────────────────

export function getHreflangForRegion(region: SeoIndexableRegion): string {
  return SEO_REGION_ENTRIES[region].hreflang;
}

export function getLocaleForRegion(region: SeoIndexableRegion): string {
  return SEO_REGION_TO_LOCALE[region];
}

export function getOpenGraphLocaleForRegion(
  region: SeoIndexableRegion | typeof SEO_DEFAULT_REGION,
): string | undefined {
  if (region === SEO_DEFAULT_REGION || region === "global") {
    return SEO_GLOBAL_ENTRY.openGraphLocale;
  }
  return SEO_REGION_ENTRIES[region].openGraphLocale;
}

export function shouldEmitHreflang(
  _region: RegionCode,
  _globalPath: string,
): boolean {
  return true;
}

/**
 * Build the full hreflang cluster for a global marketing path.
 * `globalPath` is the unprefixed path (`/`, `/pricing`, `/faq`, …).
 */
export function buildLanguageAlternates(
  globalPath: string,
  options?: SeoUrlOptions,
): SeoAlternateMap {
  const path = normalizeSeoPath(globalPath);
  const origin = resolveSeoOrigin(options?.origin);
  const trueGlobalPath = getRegionPath("global", path);

  const alternates: SeoAlternateMap = {
    [SEO_X_DEFAULT_HREFLANG]: applyHreflangTrailingSlash(
      formatCanonicalAbsoluteUrl(trueGlobalPath, origin),
      SEO_X_DEFAULT_HREFLANG,
    ),
    [SEO_EN_HREFLANG]: applyHreflangTrailingSlash(
      formatCanonicalAbsoluteUrl(trueGlobalPath, origin),
      SEO_EN_HREFLANG,
    ),
  };

  for (const region of SEO_INDEXABLE_REGIONS) {
    if (region === "ar" && path !== "/") continue;
    const hreflang = getHreflangForRegion(region);
    alternates[hreflang] = applyHreflangTrailingSlash(
      buildAlternateUrlForRegion(region, path, options),
      hreflang,
    );
  }



  return alternates;
}

export function buildAlternateUrls(
  globalPath: string,
  options?: SeoUrlOptions,
): SeoAlternateMap {
  return buildLanguageAlternates(globalPath, options);
}

// ─── Region / locale / country lookups ───────────────────────────────────────

export function getRegionForCountry(countryCode: string): RegionCode {
  const code = countryCode.trim().toUpperCase();
  return (SEO_COUNTRY_TO_REGION[code] as RegionCode) ?? SEO_DEFAULT_REGION;
}

export function getCountryCodesForRegion(
  region: SeoIndexableRegion,
): readonly string[] {
  return SEO_REGION_ENTRIES[region].countryCodes;
}

export function getSeoMetadataByRegion(region: SeoIndexableRegion) {
  return SEO_REGION_ENTRIES[region];
}

export function getDefaultRobotsForRoute(
  _region: RegionCode,
  _globalPath: string,
): typeof SEO_INDEXABLE_ROBOTS {
  return SEO_INDEXABLE_ROBOTS;
}

export { SEO_SITE_NAME, SEO_X_DEFAULT_HREFLANG, SEO_EN_HREFLANG };
