"use client";

import { usePathname } from "next/navigation";
import {
  getCurrentLanguageFromPath,
  getUserLanguagePreference,
  isLegacyLanguagePreference,
  SUPPORTED_LANGUAGES,
  LANGUAGE_PREFERENCE_CHANGED_EVENT,
  type SupportedLanguage,
} from "./languageUtils";
import { getAudienceLanguageFromPath } from "./countryUtils";
import {
  getRegionCookie,
  getRegionFromPath,
  getRegionUrl,
} from "@/app/lib/regionUtils";
import {
  getUserRegionPreference,
  REGION_PREFERENCE_CHANGED_EVENT,
} from "./countryUtils";
import type { RegionCode } from "@/config/regions";
import { GEO_REGION_CODES, regions } from "@/config/regions";
import { GCC_ARABIC_LANDING_PATH } from "@/lib/geo/geo-constants";
import { normalizePath } from "@/lib/urls/normalize";
import { isTrialPathname } from "@/lib/trial-route";
import { NEW_GEO_REGIONS } from "@/app/lib/regionNav";
import { useEffect, useMemo, useState } from "react";

const ROUTE_PREFIXES = new Set<string>([
  ...GEO_REGION_CODES,
  ...Object.keys(SUPPORTED_LANGUAGES),
]);

const DEPRECATED_LANGUAGE_PREFIXES = new Set(["de", "hi", "it", "zh"]);

const GCC_ARABIC_LANDING_ROUTE = GCC_ARABIC_LANDING_PATH.slice(1);

function readSavedGeoRegion(): RegionCode | null {
  if (typeof window === "undefined") return null;

  const cookieRegion = getRegionCookie();
  if (cookieRegion && cookieRegion !== "global") {
    return cookieRegion;
  }

  const pref = getUserRegionPreference();
  if (pref && pref in regions) {
    return pref as RegionCode;
  }

  return null;
}

/**
 * Paths that carry no GEO region prefix but belong to an authenticated /
 * conversion funnel.  When the user arrived from a country-specific landing
 * page (e.g. /sg) the country context must be preserved so that the header
 * logo always routes back to the correct regional home.
 */
function isUserManualFunnelPath(pathname: string): boolean {
  const clean = pathname.replace(/\/+$/, "") || "/";
  return (
    clean === "/help-center/user-manual" ||
    clean.startsWith("/help-center/user-manual/") ||
    clean === "/user-manual" ||
    clean.startsWith("/user-manual/")
  );
}

function isRegionAgnosticFunnelPath(pathname: string): boolean {
  return (
    isTrialPathname(pathname) ||
    isUserManualFunnelPath(pathname) ||
    pathname.startsWith("/app") ||
    pathname.startsWith("/referrals") ||
    pathname.startsWith("/earn-credit") ||
    pathname.startsWith("/affiliates") ||
    pathname.startsWith("/partner-program") ||
    pathname.startsWith("/partnership-program") ||
    pathname.startsWith("/partnership") ||
    // Auth flow -------------------------------------------------------
    pathname === "/login" ||
    pathname.startsWith("/login/") ||
    pathname === "/signup" ||
    pathname.startsWith("/signup/") ||
    pathname === "/register" ||
    pathname.startsWith("/register/") ||
    pathname === "/activate" ||
    pathname.startsWith("/activate/") ||
    // Payment funnel --------------------------------------------------
    pathname === "/payment-failed" ||
    pathname.startsWith("/payment/") ||
    pathname === "/payment-result" ||
    pathname.startsWith("/payment-result/") ||
    pathname === "/paddle-checkout" ||
    pathname.startsWith("/paddle-checkout/")
  );
}

function resolveActiveGeoRegion(
  pathname: string,
  savedGeoRegion: RegionCode | null,
): RegionCode | null {
  const fromPath = getRegionFromPath(pathname);
  if (fromPath !== "global") return fromPath;
  if (isRegionAgnosticFunnelPath(pathname)) {
    return savedGeoRegion;
  }
  return null;
}

export function useLocalizedRoute() {
  const pathname = usePathname();
  const currentLocale = getCurrentLanguageFromPath(pathname);
  const currentAudience = getAudienceLanguageFromPath(pathname);

  const [userLanguagePreference, setUserLanguagePreference] =
    useState<SupportedLanguage | null>(null);
  const [savedGeoRegion, setSavedGeoRegion] = useState<RegionCode | null>(null);

  useEffect(() => {
    const syncSavedRegion = () => {
      setSavedGeoRegion(readSavedGeoRegion());
    };

    syncSavedRegion();
    window.addEventListener(REGION_PREFERENCE_CHANGED_EVENT, syncSavedRegion);

    return () => {
      window.removeEventListener(
        REGION_PREFERENCE_CHANGED_EVENT,
        syncSavedRegion,
      );
    };
  }, [pathname]);

  useEffect(() => {
    const sync = () => {
      const stored = getUserLanguagePreference();
      const fromPath = getCurrentLanguageFromPath(pathname);
      if (fromPath === "en" && stored && (stored === "us" || stored === "ar")) {
        setUserLanguagePreference(null);
        return;
      }
      setUserLanguagePreference(stored);
    };

    sync();

    const onLang = () => sync();
    window.addEventListener(LANGUAGE_PREFERENCE_CHANGED_EVENT, onLang);

    return () => {
      window.removeEventListener(LANGUAGE_PREFERENCE_CHANGED_EVENT, onLang);
    };
  }, [pathname]);

  const activeGeoRegion = useMemo(
    () => resolveActiveGeoRegion(pathname, savedGeoRegion),
    [pathname, savedGeoRegion],
  );

  const getLocalizedRoute = useMemo(() => {
    const normalize = (route: string): string => {
      const path = normalizePath(route.startsWith("/") ? route : `/${route}`);
      return path === "/" ? "" : path.slice(1);
    };

    const isUnprefixedRoute = (cleanRoute: string): boolean => {
      if (cleanRoute === "trial" || cleanRoute.startsWith("trial/")) {
        const regionTarget = currentAudience || activeGeoRegion;
        if (
          regionTarget &&
          regionTarget !== "global" &&
          (NEW_GEO_REGIONS as string[]).includes(regionTarget)
        ) {
          return false;
        }
      }
      return (
        cleanRoute === "trial" ||
        cleanRoute.startsWith("trial/") ||
        cleanRoute === "resources" ||
        cleanRoute.startsWith("resources/") ||
        cleanRoute === "learn-in-depth" ||
        cleanRoute.startsWith("learn-in-depth/") ||
        cleanRoute === "blog" ||
        cleanRoute.startsWith("blog/") ||
        cleanRoute === "help-center" ||
        cleanRoute.startsWith("help-center/") ||
        cleanRoute === "earn-credit" ||
        cleanRoute.startsWith("earn-credit/") ||
        cleanRoute === "partner-program" ||
        cleanRoute.startsWith("partner-program/") ||
        cleanRoute === "referrals" ||
        cleanRoute.startsWith("referrals/") ||
        cleanRoute === "affiliates" ||
        cleanRoute.startsWith("affiliates/") ||
        cleanRoute === "partnership-program" ||
        cleanRoute.startsWith("partnership-program/") ||
        cleanRoute === "partnership" ||
        cleanRoute.startsWith("partnership/") ||
        cleanRoute === "status" ||
        cleanRoute === "privacy" ||
        cleanRoute === "refund" ||
        cleanRoute === "terms" ||
        cleanRoute === "terms-and-conditions" ||
        cleanRoute === "terms-of-service"
      );
    };

    const splitPrefix = (
      cleanRoute: string,
    ): { prefix: string | null; rest: string } => {
      const parts = cleanRoute.split("/");
      const first = parts[0] ?? "";
      const prefix = first && ROUTE_PREFIXES.has(first) ? first : null;
      return { prefix, rest: prefix ? parts.slice(1).join("/") : cleanRoute };
    };

    const prefixRoute = (prefix: string, rest: string): string => {
      return rest ? `/${prefix}/${rest}` : `/${prefix}`;
    };

    return (route: string): string => {
      const hashIndex = route.indexOf("#");
      const queryIndex = route.indexOf("?");
      let splitIndex = route.length;
      if (hashIndex !== -1 && queryIndex !== -1) {
        splitIndex = Math.min(hashIndex, queryIndex);
      } else if (hashIndex !== -1) {
        splitIndex = hashIndex;
      } else if (queryIndex !== -1) {
        splitIndex = queryIndex;
      }

      const baseRoute = route.slice(0, splitIndex);
      const searchAndHash = route.slice(splitIndex);

      const append = (path: string) => `${path}${searchAndHash}`;

      let cleanRoute = normalize(baseRoute);

      const regionTarget = currentAudience || activeGeoRegion;
      if (regionTarget && regionTarget !== "global") {
        if (
          cleanRoute === "help-center" ||
          cleanRoute.startsWith("help-center/")
        ) {
          return append(getRegionUrl(regionTarget, `/${cleanRoute}`));
        }
      }

      if (cleanRoute === GCC_ARABIC_LANDING_ROUTE) {
        return append(GCC_ARABIC_LANDING_PATH);
      }

      // Global-only hubs
      if (isUnprefixedRoute(cleanRoute)) return append(`/${cleanRoute}`);

      // Home
      if (!cleanRoute) {
        if (activeGeoRegion) {
          return append(getRegionUrl(activeGeoRegion, "/"));
        }
        if (
          userLanguagePreference &&
          userLanguagePreference !== "en" &&
          isLegacyLanguagePreference(userLanguagePreference)
        ) {
          return append(`/${userLanguagePreference}`);
        }
        return append(currentLocale === "en" ? "/" : `/${currentLocale}`);
      }

      // Browsing a GEO regional URL - URL prefix is authoritative for nav links
      if (currentAudience) {
        const { rest } = splitPrefix(cleanRoute);
        return append(getRegionUrl(currentAudience, rest ? `/${rest}` : "/"));
      }

      const { prefix, rest } = splitPrefix(cleanRoute);

      // Explicit legacy language preference (de/fr/hi/it/zh)
      if (
        userLanguagePreference &&
        userLanguagePreference !== "en" &&
        isLegacyLanguagePreference(userLanguagePreference)
      ) {
        return append(prefixRoute(userLanguagePreference, rest || cleanRoute));
      }

      // Active GEO region (cookie / URL) - prefix marketing links
      if (
        (userLanguagePreference === "en" || !userLanguagePreference) &&
        activeGeoRegion
      ) {
        const base = rest || cleanRoute;
        return append(getRegionUrl(activeGeoRegion, `/${base}`));
      }

      if (prefix) {
        if (
          prefix === "en" &&
          activeGeoRegion &&
          (userLanguagePreference === "en" || !userLanguagePreference)
        ) {
          return append(prefixRoute(activeGeoRegion, rest));
        }
        return append(`/${cleanRoute}`);
      }

      // Legacy non-English locale in URL
      if (
        (userLanguagePreference === "en" || !userLanguagePreference) &&
        currentLocale !== "en" &&
        DEPRECATED_LANGUAGE_PREFIXES.has(currentLocale)
      ) {
        return append(prefixRoute(currentLocale, cleanRoute));
      }

      return append(
        currentLocale === "en"
          ? `/${cleanRoute}`
          : prefixRoute(currentLocale, cleanRoute),
      );
    };
  }, [
    activeGeoRegion,
    currentAudience,
    currentLocale,
    pathname,
    userLanguagePreference,
  ]);

  return { getLocalizedRoute, currentLocale, activeGeoRegion };
}
