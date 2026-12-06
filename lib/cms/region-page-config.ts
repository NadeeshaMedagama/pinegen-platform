import type { CmsPageKey } from "@/lib/cms/types";
import type { CmsLocale } from "@/lib/cms/cms-locales";
import { GCC_ARABIC_LANDING_PATH } from "@/lib/geo/geo-constants";
import {
  ACTIVE_GEO_CMS_LOCALES,
  LEGACY_LANG_CMS_LOCALES,
} from "@/lib/cms/cms-locales";

/** Human-readable labels for the CMS page picker. */
export const CMS_PAGE_LABELS: Record<CmsPageKey, string> = {
  home: "Homepage",
  contact: "Contact Page",
  faq: "FAQ Page",
  manual: "Manual",
  pricing: "Pricing Page",
  resources: "Resources Page",
  privacy: "Privacy Policy",
  terms: "Terms & Conditions",
  refund: "Refund Policy",
  features: "Features Page",
};

const GEO_ROUTE_PREFIXES = new Set([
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
]);

/**
 * Live CMS page keys per locale - mirrors regional navigation and redirects.
 * Order matches editor page picker (country → page).
 */
export const CMS_PAGES_BY_LOCALE: Record<CmsLocale, readonly CmsPageKey[]> = {
  en: ["home", "contact", "faq", "manual", "pricing", "resources", "features", "privacy", "terms", "refund"],
  us: ["home", "contact", "faq", "manual", "pricing", "features", "privacy", "terms", "refund"],
  uk: ["home", "contact", "faq", "pricing", "features", "privacy", "terms", "refund"],
  au: ["home", "contact", "faq", "pricing", "features", "privacy", "terms", "refund"],
  sg: ["home", "contact", "faq", "pricing", "features", "privacy", "terms", "refund"],
  ar: ["home"],
  tr: ["home", "contact", "faq", "manual", "pricing", "features"],
  ca: ["home", "contact", "faq", "manual", "pricing", "features"],
  sa: ["home", "contact", "faq", "manual", "pricing", "features"],
  ae: ["home", "contact", "faq", "manual", "pricing", "features"],
  za: ["home", "contact", "faq", "manual", "pricing", "features"],
  ph: ["home", "contact", "faq", "manual", "pricing", "features"],
  th: ["home", "contact", "faq", "manual", "pricing", "features"],
  pl: ["home", "contact", "faq", "manual", "pricing", "features"],
  nl: ["home", "contact", "faq", "manual", "pricing", "features"],
  fr: ["home", "contact", "faq", "manual", "pricing", "features"],
  de: ["home", "contact", "faq", "manual", "pricing", "resources"],
  hi: ["home", "contact", "faq", "manual", "pricing", "resources"],
  it: ["home", "contact", "faq", "manual", "pricing", "resources"],
  zh: ["home", "contact", "faq", "manual", "pricing", "resources"],
};

/** Quick-nav buttons in the editor Scope panel (country is primary). */
export const CMS_REGION_QUICK_NAV = [
  { label: "🌐 Global", locale: "en" as const },
  { label: "🇺🇸 USA", locale: "us" as const },
  { label: "🇬🇧 UK", locale: "uk" as const },
  { label: "🇨🇦 Canada", locale: "ca" as const },
  { label: "🇦🇺 Australia", locale: "au" as const },
  { label: "🇸🇬 Singapore", locale: "sg" as const },
  { label: "🇹🇷 Turkey", locale: "tr" as const },
  { label: "🇫🇷 France", locale: "fr" as const },
  { label: "🇳🇱 Netherlands", locale: "nl" as const },
  { label: "🇵🇱 Poland", locale: "pl" as const },
  { label: "🇿🇦 South Africa", locale: "za" as const },
  { label: "🇸🇦 Saudi Arabia", locale: "sa" as const },
  { label: "🇦🇪 UAE", locale: "ae" as const },
  { label: "🇵🇭 Philippines", locale: "ph" as const },
  { label: "🇹🇭 Thailand", locale: "th" as const },
  { label: "🌍 GCC", locale: "ar" as const },
] as const;

export function isGccCmsLocale(locale: string): boolean {
  return locale.trim().toLowerCase() === "ar";
}

export function cmsPagesForLocale(locale: string): readonly CmsPageKey[] {
  const loc = locale.trim().toLowerCase() as CmsLocale;
  return CMS_PAGES_BY_LOCALE[loc] ?? CMS_PAGES_BY_LOCALE.en;
}

export function isCmsPageAvailableForLocale(
  page: CmsPageKey,
  locale: string,
): boolean {
  return cmsPagesForLocale(locale).includes(page);
}

export function defaultCmsPageForLocale(locale: string): CmsPageKey {
  return cmsPagesForLocale(locale)[0] ?? "home";
}

/** Keep the current page when switching country if the target locale supports it. */
export function coerceCmsPageForLocale(
  page: CmsPageKey,
  locale: string,
): CmsPageKey {
  return isCmsPageAvailableForLocale(page, locale)
    ? page
    : defaultCmsPageForLocale(locale);
}

/** Map a geo marketing subpath (after /us, /uk, …) to a CMS page key. */
export function cmsPageKeyFromGeoSubpath(subpath: string): CmsPageKey | null {
  const seg = subpath.replace(/^\/+|\/+$/g, "").toLowerCase();
  if (!seg) return "home";
  if (seg === "pricing") return "pricing";
  if (seg === "faq") return "faq";
  if (seg === "contact-us") return "contact";
  if (seg === "manual" || seg === "user-manual") return "manual";
  if (seg === "resources") return "resources";
  if (seg === "privacy") return "privacy";
  if (seg === "terms" || seg === "terms-and-conditions" || seg === "terms-of-service") return "terms";
  if (seg === "refund") return "refund";
  if (seg === "features") return "features";
  return null;
}

/** Map a global (non-prefixed) marketing path to a CMS page key. */
export function cmsPageKeyFromGlobalPath(pathname: string): CmsPageKey | null {
  const n = pathname.trim() || "/";
  if (n === "/") return "home";
  const seg = n.replace(/^\/+|\/+$/g, "").toLowerCase();
  if (GEO_ROUTE_PREFIXES.has(seg.split("/")[0] ?? "")) return null;
  return cmsPageKeyFromGeoSubpath(seg);
}

/**
 * Whether a marketing pathname belongs to the selected CMS country/locale.
 * Used to filter Meta & SEO routes in the dashboard.
 */
export function cmsRouteBelongsToLocale(
  pathname: string,
  locale: string,
): boolean {
  const loc = locale.trim().toLowerCase();
  const raw = pathname.trim() || "/";
  const n = raw === "/" ? "/" : raw.replace(/\/+$/, "") || "/";
  const seg = n.split("/").filter(Boolean);

  if (loc === "en") {
    if (seg.length === 0) return true;
    if (GEO_ROUTE_PREFIXES.has(seg[0]!)) return false;
    const pageKey = cmsPageKeyFromGlobalPath(n);
    if (!pageKey) return false;
    return cmsPagesForLocale("en").includes(pageKey);
  }

  if (isGccCmsLocale(loc)) {
    return n === GCC_ARABIC_LANDING_PATH;
  }

  if (seg[0] !== loc) return false;
  if (seg.length === 1) return true;

  const pageKey = cmsPageKeyFromGeoSubpath(seg.slice(1).join("/"));
  if (!pageKey) return false;
  return cmsPagesForLocale(loc).includes(pageKey);
}

const CMS_SEO_EXCLUDED_EXACT = new Set(["/app", "/sitemap", "/status"]);
const CMS_SEO_EXCLUDED_PREFIXES = ["/auth", "/payment", "/cms-editor-space"];

function isCmsSeoExcludedPath(pathname: string): boolean {
  const n = pathname.trim() || "/";
  if (CMS_SEO_EXCLUDED_EXACT.has(n)) return true;
  for (const prefix of CMS_SEO_EXCLUDED_PREFIXES) {
    if (n === prefix || n.startsWith(`${prefix}/`)) return true;
  }
  if (n === "/app" || n.startsWith("/app/")) return true;
  return false;
}

/**
 * Broader locale filter for the Meta & SEO tab - includes legal, support, and
 * all regional sub-routes (not only the page keys in the content editor).
 */
export function cmsSeoRouteBelongsToLocale(
  pathname: string,
  locale: string,
): boolean {
  const loc = locale.trim().toLowerCase();
  const raw = pathname.trim() || "/";
  const n = raw === "/" ? "/" : raw.replace(/\/+$/, "") || "/";
  if (isCmsSeoExcludedPath(n)) return false;

  const seg = n.split("/").filter(Boolean);

  if (loc === "en") {
    if (seg.length === 0) return true;
    return !GEO_ROUTE_PREFIXES.has(seg[0]!);
  }

  if (isGccCmsLocale(loc)) {
    return n === GCC_ARABIC_LANDING_PATH;
  }

  if ((LEGACY_LANG_CMS_LOCALES as readonly string[]).includes(loc)) {
    return seg[0] === loc;
  }

  return seg[0] === loc;
}

export function cmsLocaleScopeHint(locale: string): string | null {
  const loc = locale.trim().toLowerCase();
  if (loc === "ar") {
    return "GCC: Landing Page only. No other pages or navigation are available in this region.";
  }
  if ((LEGACY_LANG_CMS_LOCALES as readonly string[]).includes(loc)) {
    return "Legacy language locale - routes are archived and redirect to global.";
  }
  if (loc === "us") {
    return "USA: Homepage, Contact, FAQ, Manual, Pricing, and legal policies.";
  }
  if (loc === "uk") {
    return "UK: Homepage, Contact, FAQ, Pricing, and legal policies.";
  }
  if (loc === "au") {
    return "Australia: Homepage, Contact, FAQ, Pricing, and legal policies.";
  }
  if (loc === "sg") {
    return "Singapore: Homepage, Contact, FAQ, Pricing, and legal policies.";
  }
  if (loc === "en") {
    return "Global: all marketing pages including Resources, Manual, and legal policies.";
  }
  if (
    (ACTIVE_GEO_CMS_LOCALES as readonly string[]).includes(loc as CmsLocale)
  ) {
    return null;
  }
  return null;
}
