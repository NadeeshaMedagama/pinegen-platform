import {
  GCC_ARABIC_LANDING_PATH,
  REGION_SHARED_PAGES,
  REGIONAL_SUPPORT_REGIONS,
  US_ONLY_SUBPATHS,
} from "@/lib/geo/geo-constants";

export type RegionCode =
  | "us"
  | "uk"
  | "au"
  | "sg"
  | "ar"
  | "global"
  | "tr"
  | "ca"
  | "sa"
  | "ae"
  | "za"
  | "ph"
  | "th"
  | "pl"
  | "nl"
  | "fr";

export interface RegionConfig {
  name: string;
  flag: string;
  /** Short label under region name in the navbar switcher */
  switcherSubtitle: string;
  currency: string;
  currencySymbol: string;
  locale: string;
  hreflang: string;
  basePath: string;
  /** true = convert displayed price from USD using live exchange rate */
  pricingBaseUSD: boolean;
}

export const regions: Record<RegionCode, RegionConfig> = {
  us: {
    name: "United States",
    flag: "🇺🇸",
    switcherSubtitle: "English",
    currency: "USD",
    currencySymbol: "$",
    locale: "en-US",
    hreflang: "en-US",
    basePath: "/us",
    pricingBaseUSD: false,
  },
  uk: {
    name: "United Kingdom",
    flag: "🇬🇧",
    switcherSubtitle: "English",
    currency: "GBP",
    currencySymbol: "£",
    locale: "en-GB",
    hreflang: "en-GB",
    basePath: "/uk",
    pricingBaseUSD: true,
  },
  au: {
    name: "Australia",
    flag: "🇦🇺",
    switcherSubtitle: "English",
    currency: "AUD",
    currencySymbol: "A$",
    locale: "en-AU",
    hreflang: "en-AU",
    basePath: "/au",
    pricingBaseUSD: true,
  },
  sg: {
    name: "Singapore",
    flag: "🇸🇬",
    switcherSubtitle: "English",
    currency: "SGD",
    currencySymbol: "S$",
    locale: "en-SG",
    hreflang: "en-SG",
    basePath: "/sg",
    pricingBaseUSD: true,
  },
  ar: {
    name: "GCC",
    flag: "🌍",
    switcherSubtitle: "Arabic",
    currency: "AED",
    currencySymbol: "AED",
    locale: "ar",
    hreflang: "ar",
    basePath: GCC_ARABIC_LANDING_PATH,
    pricingBaseUSD: true,
  },
  tr: {
    name: "Turkey",
    flag: "🇹🇷",
    switcherSubtitle: "Türkçe",
    currency: "TRY",
    currencySymbol: "₺",
    locale: "tr",
    hreflang: "tr",
    basePath: "/tr",
    pricingBaseUSD: true,
  },
  ca: {
    name: "Canada",
    flag: "🇨🇦",
    switcherSubtitle: "English",
    currency: "CAD",
    currencySymbol: "CA$",
    locale: "en-CA",
    hreflang: "en-CA",
    basePath: "/ca",
    pricingBaseUSD: true,
  },
  sa: {
    name: "Saudi Arabia",
    flag: "🇸🇦",
    switcherSubtitle: "العربية",
    currency: "SAR",
    currencySymbol: "SAR",
    locale: "ar-SA",
    hreflang: "ar-SA",
    basePath: "/sa",
    pricingBaseUSD: true,
  },
  ae: {
    name: "United Arab Emirates",
    flag: "🇦🇪",
    switcherSubtitle: "English",
    currency: "AED",
    currencySymbol: "AED",
    locale: "en-AE",
    hreflang: "en-AE",
    basePath: "/ae",
    pricingBaseUSD: true,
  },
  za: {
    name: "South Africa",
    flag: "🇿🇦",
    switcherSubtitle: "English",
    currency: "ZAR",
    currencySymbol: "R",
    locale: "en-ZA",
    hreflang: "en-ZA",
    basePath: "/za",
    pricingBaseUSD: true,
  },
  ph: {
    name: "Philippines",
    flag: "🇵🇭",
    switcherSubtitle: "English",
    currency: "PHP",
    currencySymbol: "₱",
    locale: "en-PH",
    hreflang: "en-PH",
    basePath: "/ph",
    pricingBaseUSD: true,
  },
  th: {
    name: "Thailand",
    flag: "🇹🇭",
    switcherSubtitle: "English",
    currency: "THB",
    currencySymbol: "฿",
    locale: "en-TH",
    hreflang: "en-TH",
    basePath: "/th",
    pricingBaseUSD: true,
  },
  pl: {
    name: "Poland",
    flag: "🇵🇱",
    switcherSubtitle: "English",
    currency: "PLN",
    currencySymbol: "zł",
    locale: "en-PL",
    hreflang: "en-PL",
    basePath: "/pl",
    pricingBaseUSD: true,
  },
  nl: {
    name: "Netherlands",
    flag: "🇳🇱",
    switcherSubtitle: "English",
    currency: "EUR",
    currencySymbol: "€",
    locale: "en-NL",
    hreflang: "en-NL",
    basePath: "/nl",
    pricingBaseUSD: true,
  },
  fr: {
    name: "France",
    flag: "🇫🇷",
    switcherSubtitle: "Français",
    currency: "EUR",
    currencySymbol: "€",
    locale: "fr-FR",
    hreflang: "fr-FR",
    basePath: "/fr",
    pricingBaseUSD: true,
  },
  global: {
    name: "Global",
    flag: "🌐",
    switcherSubtitle: "Worldwide - all\u00A0regions",
    currency: "USD",
    currencySymbol: "$",
    locale: "en",
    hreflang: "x-default",
    basePath: "/",
    pricingBaseUSD: false,
  },
};

/** All GEO region codes that have dedicated URL prefixes (excludes global). */
export const GEO_REGION_CODES = [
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
] as const satisfies readonly RegionCode[];

/** Pages available under each GEO region */
export const REGION_PAGES = [
  "pricing",
  "frequently-asked-questions",
  "contact-us",
  "features",
] as const;

export type RegionPageSlug = (typeof REGION_PAGES)[number];

function isGccArabicLandingPath(pathname: string): boolean {
  return (
    pathname === GCC_ARABIC_LANDING_PATH ||
    pathname === `${GCC_ARABIC_LANDING_PATH}/`
  );
}

/**
 * Given a URL pathname, detect the active RegionCode.
 * Returns "global" if no region prefix is found.
 */
export function getRegionFromPath(pathname: string): RegionCode {
  const normalized = pathname.startsWith("/") ? pathname : `/${pathname}`;
  if (isGccArabicLandingPath(normalized)) {
    return "ar";
  }

  const segment = normalized.split("/")[1];
  if (segment && segment in regions && segment !== "global") {
    return segment as RegionCode;
  }
  return "global";
}

/**
 * Build the equivalent path for a target region while preserving the sub-path.
 * e.g. getRegionPath("uk", "/us/pricing") → "/uk/pricing"
 * e.g. getRegionPath("global", "/us/pricing") → "/pricing"
 */
export function getRegionPath(
  targetRegion: RegionCode,
  currentPath: string,
): string {
  const normalizedCurrentPath = currentPath.startsWith("/")
    ? currentPath
    : `/${currentPath}`;
  const currentRegion = getRegionFromPath(normalizedCurrentPath);
  const currentBasePath =
    currentRegion === "global"
      ? ""
      : isGccArabicLandingPath(normalizedCurrentPath)
        ? GCC_ARABIC_LANDING_PATH
        : regions[currentRegion].basePath;

  const subPath = currentBasePath
    ? normalizedCurrentPath.replace(new RegExp(`^${currentBasePath}`), "") ||
    "/"
    : normalizedCurrentPath;

  if (targetRegion === "global") {
    if (subPath === "/frequently-asked-questions" || subPath === "/contact-us" || subPath === "/user-manual") {
      return `/help-center${subPath}`;
    }
    return subPath || "/";
  }

  if (targetRegion === "ar") {
    return GCC_ARABIC_LANDING_PATH;
  }

  const targetBase = regions[targetRegion].basePath;
  if (subPath === "/") return targetBase;

  const segments = subPath
    .replace(/^\/+|\/+$/g, "")
    .split("/")
    .filter(Boolean);
  const firstSegment = segments[0] ?? "";

  const NEW_REGIONS = new Set([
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

  // If navigating from a global help-center page to a regional page
  if (firstSegment === "help-center") {
    const helpCenterPage = segments[1] ?? "";
    if (helpCenterPage === "frequently-asked-questions" || helpCenterPage === "contact-us") {
      return `${targetBase}/${helpCenterPage}`;
    }
    if (helpCenterPage === "user-manual") {
      if (targetRegion === "us" || NEW_REGIONS.has(targetRegion)) {
        return `${targetBase}/user-manual`;
      }
      return "/help-center/user-manual";
    }
    if (helpCenterPage === "support") {
      return "/help-center/support";
    }
    return targetBase;
  }

  if (firstSegment === "user-manual") {
    if (targetRegion === "us" || NEW_REGIONS.has(targetRegion)) {
      return `${targetBase}/user-manual`;
    }
    return "/help-center/user-manual";
  }

  if (firstSegment === "features") {
    if (NEW_REGIONS.has(targetRegion)) {
      return `${targetBase}/features`;
    }
    return "/features";
  }

  const REGIONAL_FULL_PAGES = new Set([
    "pricing",
    "contact-us",
    "frequently-asked-questions",
    "features",
    "trial",
    "about-us",
    "user-manual",
  ]);

  if (NEW_REGIONS.has(targetRegion) && segments.length === 1 && REGIONAL_FULL_PAGES.has(firstSegment)) {
    return `${targetBase}/${firstSegment}`;
  }

  if (
    segments.length === 1 &&
    (REGION_SHARED_PAGES as readonly string[]).includes(firstSegment)
  ) {
    return `${targetBase}/${firstSegment}`;
  }
  if (
    firstSegment === "support" &&
    (REGIONAL_SUPPORT_REGIONS as readonly string[]).includes(targetRegion)
  ) {
    return `${targetBase}/support`;
  }
  if (
    targetRegion === "us" &&
    firstSegment &&
    US_ONLY_SUBPATHS.has(firstSegment) &&
    segments.length <= 2
  ) {
    return `${targetBase}/${segments.join("/")}`;
  }

  return targetBase;
}
