import type { RegionCode } from "@/config/regions";
import { GEO_REGION_CODES, regions } from "@/config/regions";

export const SUPPORTED_REGIONS = Object.fromEntries(
  GEO_REGION_CODES.map((code) => [
    code,
    { name: regions[code].name, countryCode: code.toUpperCase() },
  ]),
) as Record<
  Exclude<RegionCode, "global">,
  { name: string; countryCode: string }
>;

export type SupportedRegion = keyof typeof SUPPORTED_REGIONS;

export const REGION_PREFERENCE_CHANGED_EVENT =
  "pine:regionPreferenceChanged" as const;

const STORAGE_KEYS = {
  USER_REGION_PREFERENCE: "userRegionPreference",
} as const;

/** All GEO audience path prefixes → region code */
const AUDIENCE_PATH_LANGUAGE_MAP: ReadonlyArray<{
  prefix: string;
  countryCode: SupportedRegion;
}> = GEO_REGION_CODES.map((code) => ({
  prefix: regions[code].basePath,
  countryCode: code as SupportedRegion,
}));

export function getAudienceLanguageFromPath(
  pathname: string,
): SupportedRegion | null {
  const normalized = pathname.startsWith("/") ? pathname : `/${pathname}`;
  const match = AUDIENCE_PATH_LANGUAGE_MAP.find(
    ({ prefix }) =>
      normalized === prefix || normalized.startsWith(`${prefix}/`),
  );
  return match?.countryCode ?? null;
}

/**
 * Persist audience region when browsing a GEO-prefixed route (e.g. /uk/**).
 */
export function persistAudienceLanguagePreferenceFromPath(
  pathname: string,
): SupportedRegion | null {
  if (typeof window === "undefined") return null;

  const audienceLanguage = getAudienceLanguageFromPath(pathname);
  if (!audienceLanguage) return null;

  const currentPreference = getUserRegionPreference();
  if (currentPreference !== audienceLanguage) {
    setUserRegionPreference(audienceLanguage);
  }

  return audienceLanguage;
}

export function setUserRegionPreference(region: SupportedRegion): void {
  if (typeof window === "undefined") return;

  try {
    localStorage.setItem(STORAGE_KEYS.USER_REGION_PREFERENCE, region);
    window.dispatchEvent(
      new CustomEvent(REGION_PREFERENCE_CHANGED_EVENT, { detail: { region } }),
    );
  } catch {
    // Silently fail if localStorage is unavailable
  }
}

export function getUserRegionPreference(): SupportedRegion | null {
  if (typeof window === "undefined") return null;
  try {
    const preference = localStorage.getItem(
      STORAGE_KEYS.USER_REGION_PREFERENCE,
    );
    if (preference && preference in SUPPORTED_REGIONS) {
      return preference as SupportedRegion;
    }
  } catch {
    // Silently fail
  }

  return null;
}
