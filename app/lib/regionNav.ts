import type { RegionCode } from "@/config/regions";
import { getRegionFromPath } from "@/config/regions";
import { ROUTES } from "@/lib/routes";

export const NEW_GEO_REGIONS: RegionCode[] = [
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
];

export type RegionNavContext = {
  currentRegion: RegionCode;
  isArRegion: boolean;
  isGeoEnglish: boolean;
  isUsRegion: boolean;
  isNewGeoRegion: boolean;
  isGlobalNav: boolean;
};

export type FooterNavLink = {
  labelKey: string;
  fallback: string;
  route: string;
};

/** Global legal pages - not regionalized or translated per country. */
export const GLOBAL_POLICY_ROUTES = new Set<string>([
  ROUTES.PRIVACY,
  ROUTES.REFUND,
  ROUTES.TERMS_OF_SERVICE,
  ROUTES.TERMS,
]);

const POLICY_LINKS: FooterNavLink[] = [
  {
    labelKey: "privacyPolicy",
    fallback: "Privacy Policy",
    route: ROUTES.PRIVACY,
  },
  {
    labelKey: "refundPolicy",
    fallback: "Refund Policy",
    route: ROUTES.REFUND,
  },
  {
    labelKey: "termsOfService",
    fallback: "Terms and Conditions",
    route: ROUTES.TERMS_OF_SERVICE,
  },
];

/** Policy pages always use global paths; other links respect the selected region. */
export function resolveNavLinkHref(
  route: string,
  getLocalizedRoute: (route: string) => string,
): string {
  if (GLOBAL_POLICY_ROUTES.has(route)) {
    return route;
  }
  return getLocalizedRoute(route);
}

/**
 * Region-aware nav flags - mirrors Header.tsx geo-targeting spec.
 */
export function buildRegionNavContext(
  pathname: string,
  activeGeoRegion: RegionCode | null,
): RegionNavContext {
  const currentRegion = activeGeoRegion ?? getRegionFromPath(pathname);
  const isArRegion = currentRegion === "ar";
  const isGeoEnglish = ["us", "uk", "au", "sg"].includes(currentRegion);
  const isUsRegion = currentRegion === "us";
  const isNewGeoRegion = (NEW_GEO_REGIONS as string[]).includes(currentRegion);
  const isGlobalNav = !isArRegion && !isGeoEnglish && !isNewGeoRegion;

  return {
    currentRegion,
    isArRegion,
    isGeoEnglish,
    isUsRegion,
    isNewGeoRegion,
    isGlobalNav,
  };
}

/** Quick Links column - matches Header primary nav per region. */
export function getFooterQuickLinks(ctx: RegionNavContext): FooterNavLink[] {
  const home: FooterNavLink = {
    labelKey: "home",
    fallback: "Home",
    route: ROUTES.HOME,
  };

  if (ctx.isArRegion) {
    return [];
  }

  if (ctx.isNewGeoRegion) {
    return [
      home,
      { labelKey: "features", fallback: "Features", route: ROUTES.FEATURES },
      { labelKey: "pricing", fallback: "Pricing", route: ROUTES.PRICING },
      { labelKey: "manual", fallback: "User Manual", route: ROUTES.MANUAL },
      { labelKey: "faq", fallback: "FAQ", route: ROUTES.FAQ },
      { labelKey: "contactUs", fallback: "Contact Us", route: ROUTES.CONTACT },
    ];
  }

  if (ctx.isGeoEnglish) {
    const links: FooterNavLink[] = [
      home,
      { labelKey: "pricing", fallback: "Pricing", route: ROUTES.PRICING },
    ];
    if (ctx.isUsRegion) {
      links.push({
        labelKey: "manual",
        fallback: "Manual",
        route: ROUTES.MANUAL,
      });
    }
    links.push(
      { labelKey: "faq", fallback: "FAQ", route: ROUTES.FAQ },
      { labelKey: "contactUs", fallback: "Contact Us", route: ROUTES.CONTACT },
    );
    return links;
  }

  return [
    home,
    { labelKey: "aboutUs", fallback: "About Us", route: ROUTES.About_Us },
    { labelKey: "contactUs", fallback: "Contact Us", route: ROUTES.CONTACT },
    {
      labelKey: "systemStatus",
      fallback: "System Status",
      route: ROUTES.STATUS,
    },
    { labelKey: "resources", fallback: "Resources", route: ROUTES.RESOURCES },
  ];
}

/** Support column - global policy pages on every country. */
export function getFooterSupportLinks(ctx: RegionNavContext): FooterNavLink[] {
  return [...POLICY_LINKS];
}
