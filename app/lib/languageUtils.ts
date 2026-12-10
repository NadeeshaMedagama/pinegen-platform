/**
 * Utility functions for managing language detection and user preferences
 */

import { GCC_ARABIC_LANDING_PATH } from "@/lib/geo/geo-constants";

export const SUPPORTED_LANGUAGES = {
  en: { name: "English", countryCode: "US", nativeName: "English" },
  us: { name: "English (US)", countryCode: "US", nativeName: "English (US)" },
  ar: { name: "العربية", countryCode: "SA", nativeName: "العربية" },
  de: { name: "Deutsch", countryCode: "DE", nativeName: "Deutsch" },
  fr: { name: "Français", countryCode: "FR", nativeName: "Français" },
  hi: { name: "हिन्दी", countryCode: "IN", nativeName: "हिन्दी" },
  it: { name: "Italiano", countryCode: "IT", nativeName: "Italiano" },
  zh: { name: "中文", countryCode: "CN", nativeName: "中文" },
} as const;

export type SupportedLanguage = keyof typeof SUPPORTED_LANGUAGES;

/** GEO regions with dedicated message bundles (us → en-us.json, ar → ar.json). */
export const GEO_MESSAGE_LANGUAGE_CODES = new Set<SupportedLanguage>([
  "us",
  "ar",
]);

/** Legacy UI languages (de/hi/it/zh) - not active GEO URL prefixes. */
export function isLegacyLanguagePreference(
  language: SupportedLanguage,
): boolean {
  return (
    language !== "en" &&
    language !== "fr" &&
    !GEO_MESSAGE_LANGUAGE_CODES.has(language)
  );
}

export const LANGUAGE_PREFERENCE_CHANGED_EVENT =
  "pine:languagePreferenceChanged" as const;

const STORAGE_KEYS = {
  USER_LANGUAGE_PREFERENCE: "userLanguagePreference",
  AUTO_DETECTION_DISABLED: "autoDetectionDisabled",
  LAST_DETECTED_LANGUAGE: "lastDetectedLanguage",
  TRIAL_REGION_PREFERENCE: "trialRegionPreference",
} as const;

/**
 * Get user's preferred language from localStorage
 */
export function getUserLanguagePreference(): SupportedLanguage | null {
  if (typeof window === "undefined") return null;

  try {
    const preference = localStorage.getItem(
      STORAGE_KEYS.USER_LANGUAGE_PREFERENCE,
    );
    if (preference && preference in SUPPORTED_LANGUAGES) {
      return preference as SupportedLanguage;
    }
  } catch (error) {
    // Silently fail - return null if preference cannot be retrieved
  }

  return null;
}

/**
 * Save user's language preference
 */
export function setUserLanguagePreference(language: SupportedLanguage): void {
  if (typeof window === "undefined") return;

  try {
    localStorage.setItem(STORAGE_KEYS.USER_LANGUAGE_PREFERENCE, language);
    window.dispatchEvent(
      new CustomEvent(LANGUAGE_PREFERENCE_CHANGED_EVENT, {
        detail: { language },
      }),
    );
  } catch (error) {
    // Silently fail if localStorage is unavailable
  }
}

/**
 * Check if auto-detection is disabled by user
 */
export function isAutoDetectionDisabled(): boolean {
  if (typeof window === "undefined") return false;

  try {
    return (
      localStorage.getItem(STORAGE_KEYS.AUTO_DETECTION_DISABLED) === "true"
    );
  } catch (error) {
    return false;
  }
}

/**
 * Disable auto-detection (user chose to stay on current language)
 */
export function disableAutoDetection(): void {
  if (typeof window === "undefined") return;

  try {
    localStorage.setItem(STORAGE_KEYS.AUTO_DETECTION_DISABLED, "true");
  } catch (error) {
    // Silently fail if localStorage is unavailable
  }
}

/**
 * Re-enable auto-detection
 */
export function enableAutoDetection(): void {
  if (typeof window === "undefined") return;

  try {
    localStorage.removeItem(STORAGE_KEYS.AUTO_DETECTION_DISABLED);
  } catch (error) {
    // Silently fail if localStorage is unavailable
  }
}

/**
 * Get current language from URL path
 */
export function getCurrentLanguageFromPath(
  pathname: string = "",
): SupportedLanguage {
  if (typeof window !== "undefined" && !pathname) {
    pathname = window.location.pathname;
  }

  const normalized = pathname.startsWith("/") ? pathname : `/${pathname}`;
  if (
    normalized === GCC_ARABIC_LANDING_PATH ||
    normalized === `${GCC_ARABIC_LANDING_PATH}/`
  ) {
    return "ar";
  }

  const langCode = normalized.split("/")[1];

  // English geo regions use global English message files
  if (
    langCode === "uk" ||
    langCode === "au" ||
    langCode === "sg" ||
    langCode === "tr" ||
    langCode === "ca" ||
    langCode === "sa" ||
    langCode === "ae" ||
    langCode === "za" ||
    langCode === "ph" ||
    langCode === "th" ||
    langCode === "pl" ||
    langCode === "nl" ||
    langCode === "fr"
  ) {
    return "en";
  }

  if (langCode && langCode in SUPPORTED_LANGUAGES) {
    return langCode as SupportedLanguage;
  }

  return "en"; // Default to English
}

/**
 * Generate URL for a specific language while preserving path and query params
 */
export function getLanguageUrl(
  targetLanguage: SupportedLanguage,
  currentPath?: string,
  search?: string,
): string {
  if (typeof window !== "undefined") {
    currentPath = currentPath || window.location.pathname;
    search = search || window.location.search;
  }

  currentPath = currentPath || "/";
  search = search || "";

  // Remove existing language prefix if present
  const pathWithoutLang = currentPath.replace(/^\/[a-z]{2}(?=\/|$)/, "") || "/";

  // Global-only routes stay unprefixed when switching language.
  if (
    pathWithoutLang === "/trial" ||
    pathWithoutLang.startsWith("/trial/") ||
    pathWithoutLang === "/resources" ||
    pathWithoutLang.startsWith("/resources/") ||
    pathWithoutLang === "/blog" ||
    pathWithoutLang.startsWith("/blog/") ||
    pathWithoutLang === "/learn-in-depth" ||
    pathWithoutLang.startsWith("/learn-in-depth/")
  ) {
    return pathWithoutLang + search;
  }

  // Add new language prefix (unless it's English - default)
  let newPath =
    targetLanguage === "en"
      ? pathWithoutLang
      : `/${targetLanguage}${pathWithoutLang}`;

  // Ensure path starts with /
  if (!newPath.startsWith("/")) {
    newPath = "/" + newPath;
  }

  return newPath + search;
}

/**
 * Check if a language change requires a page redirect
 */
export function shouldRedirectForLanguage(
  targetLanguage: SupportedLanguage,
): boolean {
  const currentLanguage = getCurrentLanguageFromPath();
  return currentLanguage !== targetLanguage;
}

/**
 * Store the last detected language for comparison
 */
export function setLastDetectedLanguage(language: SupportedLanguage): void {
  if (typeof window === "undefined") return;

  try {
    localStorage.setItem(STORAGE_KEYS.LAST_DETECTED_LANGUAGE, language);
  } catch (error) {
    console.warn("Failed to store detected language:", error);
  }
}

/**
 * Get the last detected language
 */
export function getLastDetectedLanguage(): SupportedLanguage | null {
  if (typeof window === "undefined") return null;

  try {
    const detected = localStorage.getItem(STORAGE_KEYS.LAST_DETECTED_LANGUAGE);
    if (detected && detected in SUPPORTED_LANGUAGES) {
      return detected as SupportedLanguage;
    }
  } catch (error) {
    console.warn("Failed to get detected language:", error);
  }

  return null;
}

/**
 * Get trial region preference from localStorage
 */
export function getTrialRegionPreference(): string | null {
  if (typeof window === "undefined") return null;

  try {
    return localStorage.getItem(STORAGE_KEYS.TRIAL_REGION_PREFERENCE);
  } catch (error) {
    return null;
  }
}

/**
 * Save trial region preference
 */
export function setTrialRegionPreference(region: string): void {
  if (typeof window === "undefined") return;

  try {
    localStorage.setItem(STORAGE_KEYS.TRIAL_REGION_PREFERENCE, region);
  } catch (error) {
    // Silently fail if localStorage is unavailable
  }
}
