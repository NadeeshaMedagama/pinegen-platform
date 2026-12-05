import {
  SEO_EN_HREFLANG,
  SEO_INDEXABLE_REGIONS,
  SEO_REGION_ENTRIES,
  SEO_X_DEFAULT_HREFLANG,
  type SeoIndexableRegion,
} from "@/config/seoConfig";
import type { RegionCode } from "@/config/regions";
import {
  buildCanonicalUrl,
  buildLanguageAlternates,
  getCountryCodesForRegion,
  getLocaleForRegion,
  normalizeSeoPath,
} from "@/lib/seo/seo-utils";import type { SeoValidationIssue, SeoValidationResult } from "@/lib/seo/types";

const VALID_HREFLANG_LOCALE = /^[a-z]{2}(-[A-Za-z]{2,4})?$/;

/**
 * Validate hreflang cluster completeness and locale-country consistency.
 */
export function validateHreflangCluster(
  globalPath: string,
  origin?: string,
): SeoValidationResult {
  const issues: SeoValidationIssue[] = [];
  const path = normalizeSeoPath(globalPath);
  const alternates = buildLanguageAlternates(path, origin ? { origin } : undefined);

  if (!(SEO_X_DEFAULT_HREFLANG in alternates)) {
    issues.push({
      code: "MISSING_X_DEFAULT",
      message: `Missing ${SEO_X_DEFAULT_HREFLANG} alternate for ${path}`,
    });
  }

  for (const region of SEO_INDEXABLE_REGIONS) {
    if (region === "ar" && path !== "/") continue;
    const hreflang = SEO_REGION_ENTRIES[region].hreflang;
    if (!(hreflang in alternates)) {
      issues.push({
        code: "MISSING_REGION_ALTERNATE",
        message: `Missing hreflang ${hreflang} for region ${region} on ${path}`,
        context: { region, hreflang, path },
      });
    }
  }

  for (const [hreflang, url] of Object.entries(alternates)) {
    if (
      hreflang !== SEO_X_DEFAULT_HREFLANG &&
      hreflang !== SEO_EN_HREFLANG &&
      !VALID_HREFLANG_LOCALE.test(hreflang) &&
      hreflang !== "ar"
    ) {
      issues.push({
        code: "INVALID_LOCALE_COUNTRY",
        message: `Invalid hreflang token: ${hreflang}`,
        context: { hreflang, url },
      });
    }
  }

  return { valid: issues.length === 0, issues };
}

/**
 * Detect duplicate canonical URLs across a set of regional route definitions.
 */
export function validateCanonicalUniqueness(
  routes: ReadonlyArray<{ region: RegionCode; globalPath: string }>,
  origin?: string,
): SeoValidationResult {
  const issues: SeoValidationIssue[] = [];
  const seen = new Map<string, string>();

  for (const { region, globalPath } of routes) {
    const { absoluteUrl } = buildCanonicalUrl(region, globalPath, origin ? { origin } : undefined);
    const key = seen.get(absoluteUrl);
    if (key) {
      issues.push({
        code: "DUPLICATE_CANONICAL",
        message: `Duplicate canonical ${absoluteUrl} for ${region}${globalPath} (also used by ${key})`,
        context: { canonical: absoluteUrl, region, globalPath, other: key },
      });
    } else {
      seen.set(absoluteUrl, `${region}:${globalPath}`);
    }
  }

  return { valid: issues.length === 0, issues };
}

/**
 * Ensure every indexable region has at least one ISO country mapping.
 */
export function validateRegionCountryMappings(): SeoValidationResult {
  const issues: SeoValidationIssue[] = [];

  for (const region of SEO_INDEXABLE_REGIONS) {
    const countries = getCountryCodesForRegion(region);
    const locale = getLocaleForRegion(region);
    if (countries.length === 0) {
      issues.push({
        code: "INVALID_LOCALE_COUNTRY",
        message: `Region ${region} has no ISO country codes mapped`,
        context: { region, locale },
      });
    }
  }

  return { valid: issues.length === 0, issues };
}

/**
 * Ensure absolute SEO URLs follow the site-wide trailing-slash policy.
 */
export function validateCanonicalUrlFormat(origin?: string): SeoValidationResult {
  const issues: SeoValidationIssue[] = [];
  const resolvedOrigin = origin ?? "https://www.pinegen.ai";
  const routes: Array<{ region: RegionCode; globalPath: string }> = [
    { region: "global", globalPath: "/" },
    { region: "uk", globalPath: "/" },
    { region: "uk", globalPath: "/pricing" },
    { region: "us", globalPath: "/" },
    { region: "ar", globalPath: "/" },
    { region: "global", globalPath: "/pricing" },
    { region: "global", globalPath: "/resources" },
  ];

  for (const { region, globalPath } of routes) {
    const { absoluteUrl } = buildCanonicalUrl(region, globalPath, {
      origin: resolvedOrigin,
    });
    const isRoot = absoluteUrl === `${resolvedOrigin}/`;
    if (!isRoot && absoluteUrl.endsWith("/")) {
      issues.push({
        code: "DUPLICATE_CANONICAL",
        message: `Non-root canonical must not end with /: ${absoluteUrl}`,
        context: { region, globalPath, absoluteUrl },
      });
    }
  }

  const alternates = buildLanguageAlternates("/", { origin: resolvedOrigin });
  for (const [hreflang, url] of Object.entries(alternates)) {
    const isRoot = url === `${resolvedOrigin}/`;
    if (isRoot && !url.endsWith("/")) {
      issues.push({
        code: "DUPLICATE_CANONICAL",
        message: `Root hreflang URL must end with /: ${hreflang}=${url}`,
        context: { hreflang, url },
      });
    }
    if (!isRoot && url.endsWith("/")) {
      issues.push({
        code: "DUPLICATE_CANONICAL",
        message: `Non-root hreflang URL must not end with /: ${hreflang}=${url}`,
        context: { hreflang, url },
      });
    }
  }

  const faqAlternates = buildLanguageAlternates("/faq", {
    origin: resolvedOrigin,
  });
  if (faqAlternates[SEO_X_DEFAULT_HREFLANG]?.endsWith("/")) {
    issues.push({
      code: "DUPLICATE_CANONICAL",
      message: `x-default /faq hreflang must not end with /: ${faqAlternates[SEO_X_DEFAULT_HREFLANG]}`,
    });
  }

  return { valid: issues.length === 0, issues };
}

/**
 * Run all SEO config validations (intended for CI / dev startup).
 */
export function validateSeoConfig(origin?: string): SeoValidationResult {
  const paths = ["/", "/pricing", "/faq", "/contact-us", "/manual", "/resources"];
  const clusterResults = paths.map((p) => validateHreflangCluster(p, origin));

  const canonicalRoutes: Array<{ region: RegionCode; globalPath: string }> = [];
  for (const globalPath of paths) {
    canonicalRoutes.push(
      { region: "global", globalPath },
      { region: "us", globalPath },
      { region: "uk", globalPath },
      { region: "au", globalPath },
      { region: "sg", globalPath },
      { region: "ar", globalPath },
    );
  }

  const results = [
    validateRegionCountryMappings(),
    validateCanonicalUniqueness(canonicalRoutes, origin),
    validateCanonicalUrlFormat(origin),
    ...clusterResults,
  ];

  const issues = results.flatMap((r) => r.issues);
  return { valid: issues.length === 0, issues };
}

/** Dev-only assertion helper. */
export function assertSeoConfigValid(origin?: string): void {
  if (process.env.NODE_ENV === "production") return;
  const result = validateSeoConfig(origin);
  if (!result.valid) {
    console.warn("[seoConfig] validation issues:", result.issues);
  }
}
