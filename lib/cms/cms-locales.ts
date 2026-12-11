/**
 * Active geo-region CMS locales used by the CMS editor and seed scripts.
 * Language-locale variants (de/fr/hi/it/zh) are kept here as legacy entries
 * so existing CMS content records are not orphaned, but their route folders
 * are archived under `archive/legacy-locale-pages/`.
 */
export const CMS_LOCALES = [
  // ── Active geo regions ───────────────────────────────────────────
  "en",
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
  // ── Legacy language locales (archived routes, CMS content retained) ─
  "de",
  "hi",
  "it",
  "zh",
] as const;
export type CmsLocale = (typeof CMS_LOCALES)[number];

/** Active geo-region locales only (have live app/ route trees). */
export const ACTIVE_GEO_CMS_LOCALES = [
  "en",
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
export type ActiveGeoCmsLocale = (typeof ACTIVE_GEO_CMS_LOCALES)[number];

/** Legacy language-locale CMS keys (route folders archived, content kept). */
export const LEGACY_LANG_CMS_LOCALES = ["de", "hi", "it", "zh"] as const;
export type LegacyLangCmsLocale = (typeof LEGACY_LANG_CMS_LOCALES)[number];

export const CMS_LOCALE_LABELS: Record<CmsLocale, string> = {
  en: "English (Global)",
  us: "United States",
  uk: "United Kingdom",
  au: "Australia",
  sg: "Singapore",
  ar: "GCC (Arabic)",
  tr: "Turkey",
  ca: "Canada",
  sa: "Saudi Arabia",
  ae: "United Arab Emirates",
  za: "South Africa",
  ph: "Philippines",
  th: "Thailand",
  pl: "Poland",
  nl: "Netherlands",
  fr: "France",
  de: "German (legacy)",
  hi: "Hindi (legacy)",
  it: "Italian (legacy)",
  zh: "Chinese (legacy)",
};

/** Active geo URL prefixes (excludes global `en`). */
export const GEO_REGION_LOCALES = [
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
export type GeoRegionLocale = (typeof GEO_REGION_LOCALES)[number];
