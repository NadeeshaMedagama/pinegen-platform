/**
 * Map URL path prefixes / next-intl requestLocale tokens to messages/*.json files.
 *
 * Active geo regions:
 *   us  → en-us.json
 *   uk / au / sg → en.json (English, geo-specific copy lives in CMS)
 *   ar  → ar.json
 *
 * Legacy language locales (archived routes, message files retained):
 *   de / fr / hi / it / zh → matching *.json
 */
export const REQUEST_LOCALE_TOKENS = [
  "en",
  "us",
  "uk",
  "au",
  "sg",
  "ar",
  "de",
  "fr",
  "hi",
  "it",
  "zh",
] as const;

export type RequestLocaleToken = (typeof REQUEST_LOCALE_TOKENS)[number];

const REQUEST_LOCALE_SET = new Set<string>(REQUEST_LOCALE_TOKENS);

/** English geo URL prefixes that share global `en.json` translations. */
const ENGLISH_GEO_PREFIXES = new Set([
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
]);

/**
 * Normalize a path prefix or next-intl locale to the messages file stem.
 * Unknown tokens fall back to `en`.
 */
export function resolveMessageLocale(locale: string): string {
  const loc = locale.trim().toLowerCase();
  if (loc === "us") return "us";
  if (loc === "ar") return "ar";
  if (ENGLISH_GEO_PREFIXES.has(loc)) return "en";
  if (loc === "de" || loc === "fr" || loc === "hi" || loc === "it" || loc === "zh") {
    return loc;
  }
  return "en";
}

/** Messages filename for a locale token (e.g. `us` → `en-us.json`). */
export function messageFileForLocale(locale: string): string {
  const stem = resolveMessageLocale(locale);
  return stem === "us" ? "en-us.json" : `${stem}.json`;
}

export function isKnownRequestLocale(locale: string): boolean {
  return REQUEST_LOCALE_SET.has(locale.trim().toLowerCase());
}
