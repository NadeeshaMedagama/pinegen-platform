/**
 * Utility functions for GEO region detection, URL switching, and cookie persistence.
 * Replaces/complements languageUtils.ts for the new GEO targeting system.
 */

import type { RegionCode } from "@/config/regions";
import { regions, getRegionFromPath, getRegionPath } from "@/config/regions";
import {
  setUserLanguagePreference,
  getUserLanguagePreference,
  getTrialRegionPreference,
  type SupportedLanguage,
} from "@/app/lib/languageUtils";
import { isTrialPathname, TRIAL_PATH } from "@/lib/trial-route";
import {
  setUserRegionPreference,
  getUserRegionPreference,
  REGION_PREFERENCE_CHANGED_EVENT,
  type SupportedRegion,
} from "@/app/lib/countryUtils";
import {
  GCC_ARABIC_LANDING_PATH,
  GEO_OPTOUT_QUERY,
  REGION_COOKIE_MAX_AGE,
  REGION_COOKIE_NAME,
} from "@/lib/geo/geo-constants";

export { REGION_COOKIE_NAME, REGION_COOKIE_MAX_AGE };

/** Client-readable hint set when country switcher succeeds (survives HttpOnly server cookies). */
export const STICKY_MANUAL_GEO_STORAGE_KEY = "stickyManualGeoRegion" as const;

/** Detect whether first-party cookies are writable (false in many private modes). */
export function areClientCookiesEnabled(): boolean {
  if (typeof document === "undefined") return true;
  try {
    document.cookie =
      "pinegen_cookie_probe=1; path=/; max-age=60; SameSite=Lax";
    const enabled = document.cookie.includes("pinegen_cookie_probe=");
    document.cookie = "pinegen_cookie_probe=; path=/; max-age=0";
    return enabled;
  } catch {
    return false;
  }
}

/**
 * Append `?region=` so server geo routing works when cookies are disabled or API failed.
 */
export function appendRegionOverrideQuery(
  pathWithSearch: string,
  region: RegionCode,
): string {
  const regionParam = region === "global" ? "global" : region;
  try {
    const url = new URL(
      pathWithSearch.startsWith("/") ? pathWithSearch : `/${pathWithSearch}`,
      "http://local",
    );
    url.searchParams.set(GEO_OPTOUT_QUERY, regionParam);
    return `${url.pathname}${url.search}`;
  } catch {
    const join = pathWithSearch.includes("?") ? "&" : "?";
    return `${pathWithSearch}${join}${GEO_OPTOUT_QUERY}=${regionParam}`;
  }
}

type StickyGeoWriteOptions = { broadcast?: boolean };

/** Write sticky manual hint; optionally notify other tabs (default: true). */
export function writeStickyManualGeoStorage(
  region: RegionCode | null,
  options?: StickyGeoWriteOptions,
): void {
  if (typeof window === "undefined") return;
  const broadcast = options?.broadcast !== false;
  try {
    if (!region || region === "global") {
      localStorage.removeItem(STICKY_MANUAL_GEO_STORAGE_KEY);
      if (broadcast) {
        void import("@/app/lib/geoClientSync").then(
          ({ broadcastGeoTabSync }) => {
            broadcastGeoTabSync("global", false);
          },
        );
      }
      return;
    }
    localStorage.setItem(STICKY_MANUAL_GEO_STORAGE_KEY, region);
    if (broadcast) {
      void import("@/app/lib/geoClientSync").then(({ broadcastGeoTabSync }) => {
        broadcastGeoTabSync(region, true);
      });
    }
  } catch {
    // ignore
  }
}

function setStickyManualGeoStorage(
  region: RegionCode | null,
  options?: StickyGeoWriteOptions,
): void {
  writeStickyManualGeoStorage(region, options);
}

export function getStickyManualGeoStorage(): RegionCode | null {
  if (typeof window === "undefined") return null;
  try {
    const value = localStorage.getItem(STICKY_MANUAL_GEO_STORAGE_KEY)?.trim();
    if (value && value in regions) return value as RegionCode;
  } catch {
    // ignore
  }
  return null;
}

function clientCookieSecureSuffix(): string {
  if (typeof window !== "undefined" && window.location.protocol === "https:") {
    return "; Secure";
  }
  return "";
}

/** Server-only HttpOnly opt-out - use `persistGeoPreferenceOnServer`. */
export function setGeoOptOutCookie(_enabled: boolean): void {
  // Opt-out is HttpOnly; set via POST /api/geo/preference.
}

let scrollLockCount = 0;
let savedScrollY = 0;

/** Lock page scroll without layout shift (scrollbar / position jump). */
export function lockPageScroll(): void {
  if (typeof document === "undefined") return;
  if (scrollLockCount === 0) {
    savedScrollY = window.scrollY;
    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;
    document.body.style.position = "fixed";
    document.body.style.top = `-${savedScrollY}px`;
    document.body.style.left = "0";
    document.body.style.right = "0";
    document.body.style.width = "100%";
    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }
    document.body.setAttribute("data-region-sheet-open", "true");
  }
  scrollLockCount += 1;
}

export function unlockPageScroll(): void {
  if (typeof document === "undefined") return;
  scrollLockCount = Math.max(0, scrollLockCount - 1);
  if (scrollLockCount === 0) {
    document.body.style.position = "";
    document.body.style.top = "";
    document.body.style.left = "";
    document.body.style.right = "";
    document.body.style.width = "";
    document.body.style.overflow = "";
    document.body.style.paddingRight = "";
    document.body.removeAttribute("data-region-sheet-open");
    window.scrollTo(0, savedScrollY);
  }
}

/** Active GEO regions shown in the country switcher (display order). */
export const SWITCHER_REGIONS: RegionCode[] = [
  "global",
  "us",
  "uk",
  "ca",
  "au",
  "sg",
  "tr",
  "fr",
  "nl",
  "pl",
  "za",
  "sa",
  "ae",
  "ph",
  "th",
  "ar",
];

/**
 * Get the active region from the current URL pathname.
 * Returns "global" if the path has no known GEO prefix.
 */
export { getRegionFromPath };

/**
 * Build the equivalent URL for a target region while preserving the current sub-path.
 *
 * Examples:
 *   getRegionUrl("uk", "/us/pricing") → "/uk/pricing"
 *   getRegionUrl("global", "/us/pricing") → "/pricing"
 *   getRegionUrl("au", "/") → "/au"
 */
export function getRegionUrl(
  targetRegion: RegionCode,
  currentPath: string,
  search = "",
): string {
  const newPath = getRegionPath(targetRegion, currentPath);
  return newPath + search;
}

/** GCC is landing-only - manual switch always opens the Arabic landing slug. */
export const GCC_LANDING_PATH = GCC_ARABIC_LANDING_PATH;

/**
 * Target URL when the user picks a region in the navbar country switcher.
 * GCC (`ar`) always goes to the Arabic landing slug; other regions preserve the current sub-path.
 */
export function getCountrySwitcherUrl(
  targetRegion: RegionCode,
  currentPath: string,
  search = "",
): string {
  if (targetRegion === "ar") {
    return `${GCC_LANDING_PATH}${search}`;
  }
  if (isTrialPathname(currentPath)) {
    return `${TRIAL_PATH}${search}`;
  }
  return getRegionUrl(targetRegion, currentPath, search);
}

/** Maps navbar region codes to trial page localStorage keys. */
export function regionCodeToTrialPreference(region: RegionCode): string {
  return region === "ar" ? "gcc" : region;
}

/**
 * Active region shown in the country switcher.
 * On /trial the URL has no GEO prefix, so read trial preference / cookie instead.
 */
export function getSwitcherDisplayRegion(pathname: string): RegionCode {
  const isUserManual =
    pathname === "/help-center/user-manual" ||
    pathname.startsWith("/help-center/user-manual/") ||
    pathname === "/user-manual" ||
    pathname.startsWith("/user-manual/");

  if (!isTrialPathname(pathname) && !isUserManual) {
    return getRegionFromPath(pathname);
  }

  if (typeof window === "undefined") {
    return "global";
  }

  const cookie = getRegionCookie();
  if (cookie && cookie !== "global") return cookie;

  const userPref = getUserRegionPreference();
  if (userPref && userPref in regions) {
    return userPref as RegionCode;
  }

  const sticky = getStickyManualGeoStorage();
  if (sticky && sticky in regions && sticky !== "global") {
    return sticky as RegionCode;
  }

  return "global";
}

/**
 * Persist the user's region preference as a cookie (client-side only).
 */
export function setRegionCookie(regionCode: RegionCode): void {
  if (typeof document === "undefined") return;
  try {
    document.cookie = `${REGION_COOKIE_NAME}=${regionCode}; path=/; max-age=${REGION_COOKIE_MAX_AGE}; SameSite=Lax${clientCookieSecureSuffix()}`;
  } catch {
    // Silently fail if cookies are unavailable
  }
}

/** Message locale that matches a GEO region selection in the country switcher. */
export function getLanguageForGeoRegion(region: RegionCode): SupportedLanguage {
  if (region === "us") return "us";
  if (region === "ar") return "ar";
  return "en";
}

/**
 * Keep i18n localStorage in sync when the user picks a region manually.
 * Prevents stale us/ar message bundles from sticking after switching countries.
 */
export function syncLanguagePreferenceForGeoRegion(region: RegionCode): void {
  const target = getLanguageForGeoRegion(region);
  const current = getUserLanguagePreference();

  if (target === "en") {
    if (current === "us" || current === "ar") {
      setUserLanguagePreference("en");
    }
    return;
  }

  if (current !== target) {
    setUserLanguagePreference(target);
  }
}

/** Persist region + HttpOnly manual/opt-out cookies on the server. */
export async function persistGeoPreferenceOnServer(
  region: RegionCode,
): Promise<boolean> {
  try {
    const response = await fetch("/api/geo/preference", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ region }),
      credentials: "same-origin",
    });
    if (!response.ok) {
      console.warn(
        `[geo] preference API failed: ${response.status} for region=${region}`,
      );
      return false;
    }
    return true;
  } catch (error) {
    console.warn("[geo] preference API request failed", error);
    return false;
  }
}

/**
 * Manual country-switcher selection (navbar dropdown).
 * GCC: immediate Arabic landing navigation + cookie/lang sync only - no localStorage.
 */
export async function persistManualRegionSelection(
  region: RegionCode,
): Promise<boolean> {
  const cookiesEnabled = areClientCookiesEnabled();
  const serverOk = cookiesEnabled
    ? await persistGeoPreferenceOnServer(region)
    : false;

  if (region === "ar") {
    if (cookiesEnabled) setRegionCookie("ar");
    syncLanguagePreferenceForGeoRegion("ar");
    if (serverOk || !cookiesEnabled) setStickyManualGeoStorage("ar");
    return serverOk || !cookiesEnabled;
  }

  await persistRegionPreference(region);

  if (region === "global") {
    setStickyManualGeoStorage(null);
    return serverOk || !cookiesEnabled;
  }

  if (serverOk || !cookiesEnabled) {
    setStickyManualGeoStorage(region);
  }
  return serverOk || !cookiesEnabled;
}

/**
 * Single write path for manual region selection (client-readable cookie + localStorage).
 * Sticky server routing uses HttpOnly `pinegen_region_manual` via `/api/geo/preference`.
 */
export async function persistRegionPreference(
  region: RegionCode,
): Promise<void> {
  setRegionCookie(region);
  syncLanguagePreferenceForGeoRegion(region);

  if (region === "global") {
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem("userRegionPreference");
        window.dispatchEvent(
          new CustomEvent(REGION_PREFERENCE_CHANGED_EVENT, {
            detail: { region },
          }),
        );
      } catch {
        // Silently fail if storage is unavailable
      }
    }
    return;
  }

  setUserRegionPreference(region as SupportedRegion);
}

/**
 * Read the saved region preference from cookies (client-side only).
 * Returns null if no preference is stored.
 */
export function getRegionCookie(): RegionCode | null {
  if (typeof document === "undefined") return null;
  try {
    const match = document.cookie
      .split(";")
      .map((c) => c.trim())
      .find((c) => c.startsWith(`${REGION_COOKIE_NAME}=`));
    if (!match) return null;
    const value = match.split("=")[1]?.trim();
    if (value && value in regions) return value as RegionCode;
  } catch {
    // Silently fail
  }
  return null;
}

/**
 * Read the saved region preference from cookie string (usable server-side).
 */
/** Append region preference cookie on a server response (proxy / worker fallback). */
export function appendRegionCookieHeader(
  response: { headers: { append(name: string, value: string): void } },
  region: RegionCode,
): void {
  const secure =
    typeof process !== "undefined" && process.env.NODE_ENV === "production"
      ? "; Secure"
      : "";
  response.headers.append(
    "Set-Cookie",
    `${REGION_COOKIE_NAME}=${region}; Path=/; Max-Age=${REGION_COOKIE_MAX_AGE}; SameSite=Lax${secure}`,
  );
}

export function getRegionCookieFromString(
  cookieHeader: string,
): RegionCode | null {
  try {
    const match = cookieHeader
      .split(";")
      .map((c) => c.trim())
      .find((c) => c.startsWith(`${REGION_COOKIE_NAME}=`));
    if (!match) return null;
    const value = match.split("=")[1]?.trim();
    if (value && value in regions) return value as RegionCode;
  } catch {
    // Silently fail
  }
  return null;
}
