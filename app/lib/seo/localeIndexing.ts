/**
 * @deprecated Import from `@/lib/seo` instead.
 * Re-exports preserved for backward compatibility during migration.
 */

import {
  SEO_INDEXABLE_REGIONS,
  SEO_INDEXED_GEO_REGIONS,
  SEO_INDEXABLE_ROBOTS,
} from "@/config/seoConfig";
import {
  buildAbsoluteUrl,
  buildAlternateUrlForRegion,
  buildCanonicalUrl,
  buildLanguageAlternates,
  isMirroredUsPath,
} from "@/lib/seo/seo-utils";

export const INDEXABLE_LOCALES = SEO_INDEXABLE_REGIONS;
export type IndexableLocale = (typeof INDEXABLE_LOCALES)[number];

/** @deprecated No active geo locale prefixes are mirrored. */
export const MIRRORED_LOCALE_PREFIXES = [] as const;

export const GEO_REGION_LOCALES = [...SEO_INDEXED_GEO_REGIONS] as const;
export type GeoRegionLocale = (typeof GEO_REGION_LOCALES)[number];

export { SEO_INDEXABLE_ROBOTS as INDEXABLE_ROBOTS };

export function buildCanonicalForPath(path: string): string {
  return buildAbsoluteUrl(path);
}

export function buildLocaleCanonical(locale: IndexableLocale, path = ""): string {
  const normalized = path === "" ? "" : path.startsWith("/") ? path : `/${path}`;
  return buildAlternateUrlForRegion(locale, normalized || "/");
}

export { buildLanguageAlternates };

export function isMirroredLocalePath(path: string): boolean {
  return isMirroredUsPath(path);
}

export { canonicalPathForMirroredLocalePath } from "@/lib/seo/seo-utils";

export {
  buildCanonicalUrl,
  buildAlternateUrls,
  getHreflangForRegion,
  getLocaleForRegion,
  getRegionForCountry,
} from "@/lib/seo";
