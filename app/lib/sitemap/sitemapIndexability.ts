import {
  SEO_INDEXABLE_REGIONS,
  type SeoIndexableRegion,
} from "@/config/seoConfig";
import {
  isUserFacingHtmlSiteMapPath,
  siteMapLocaleForPath,
} from "@/app/lib/sitemap/discoverAppRoutesCore";
import { isNextRedirectSourcePath } from "@/app/lib/sitemap/htmlSiteMapRedirectSources";
import { normalizePath } from "@/lib/urls/normalize";

/** Global marketing paths that emit full hreflang clusters in the XML sitemap. */
export const HREFLANG_CLUSTER_GLOBAL_PATHS = new Set([
  "/",
  "/pricing",
  "/features",
  "/frequently-asked-questions",
  "/contact-us",
]);

const REGIONAL_HOME = new RegExp(`^\\/(${SEO_INDEXABLE_REGIONS.join("|")})$`);

const PRIORITY_OVERRIDES: Readonly<Record<string, number>> = {
  "/": 1,
  "/pricing": 0.9,
  "/features": 0.9,
  "/trial": 0.9,
  "/resources": 0.8,
  "/about-us": 0.8,
  "/pine-scripts-ai": 0.8,
  "/pine-scripts-ai-ar": 0.8,
  "/help-center": 0.7,
  "/help-center/user-manual": 0.7,
  "/user-manual": 0.7,
  "/manual": 0.7,
  "/help-center/support": 0.6,
  "/support": 0.6,
  "/help-center/contact-us": 0.5,
  "/contact-us": 0.5,
  "/help-center/frequently-asked-questions": 0.6,
  "/frequently-asked-questions": 0.6,
  "/faq": 0.6,
  "/referrals": 0.5,
  "/privacy": 0.3,
  "/refund": 0.3,
  "/terms": 0.3,
  "/terms-of-service": 0.3,
  "/terms-and-conditions": 0.3,
  "/us": 0.3,
};

const YEARLY_PATHS = new Set([
  "/contact-us",
  "/help-center/contact-us",
  "/privacy",
  "/refund",
  "/terms",
  "/terms-of-service",
  "/terms-and-conditions",
]);

export function isPublicSitemapPath(path: string): boolean {
  const normalized = normalizePath(path);
  if (!isUserFacingHtmlSiteMapPath(normalized)) return false;
  if (isNextRedirectSourcePath(normalized)) return false;
  if (normalized === "/sitemap") return false;
  if (normalized === "/pine-scripts-ai") return false;
  if (normalized === "/trial") return false;
  if (normalized === "/help-center") return false;
  return true;
}

/** Unprefixed global marketing path for a discovered route (`/uk/pricing` → `/pricing`). */
export function globalMarketingPathFromRoute(path: string): string {
  const normalized = normalizePath(path);

  if (normalized.startsWith("/help-center/")) {
    const rest = normalized.replace(/^\/help-center\//, "");
    if (
      ["frequently-asked-questions", "contact-us", "user-manual"].includes(rest)
    ) {
      return `/${rest}`;
    }
  }

  const segments = normalized.split("/").filter(Boolean);
  const first = segments[0];
  if (first && (SEO_INDEXABLE_REGIONS as readonly string[]).includes(first)) {
    const rest = segments.slice(1).join("/");
    return rest ? `/${rest}` : "/";
  }
  return normalized;
}

export function regionalLocaleFromPath(
  path: string,
): SeoIndexableRegion | undefined {
  const locale = siteMapLocaleForPath(path);
  return locale === "en" ? undefined : locale;
}

export function shouldEmitSitemapHreflang(path: string): boolean {
  return HREFLANG_CLUSTER_GLOBAL_PATHS.has(globalMarketingPathFromRoute(path));
}

export function getSitemapPriority(path: string): number {
  const normalized = normalizePath(path);
  const override = PRIORITY_OVERRIDES[normalized];
  if (override !== undefined) return override;

  if (REGIONAL_HOME.test(normalized)) return 0.8;

  const segments = normalized.split("/").filter(Boolean);
  if (segments.includes("resources") && segments.length >= 3) return 0.7;
  if (normalized.startsWith("/resources/")) return 0.7;
  if (normalized.startsWith("/learn-in-depth/")) return 0.65;

  return 0.6;
}

export function getSitemapChangeFrequency(
  path: string,
): "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never" {
  const normalized = normalizePath(path);

  if (normalized === "/" || REGIONAL_HOME.test(normalized)) {
    return "weekly";
  }
  if (normalized === "/trial" || normalized.startsWith("/resources")) {
    return "weekly";
  }
  if (YEARLY_PATHS.has(normalized)) {
    return "yearly";
  }
  if (normalized.startsWith("/learn-in-depth/")) {
    return "monthly";
  }
  return "monthly";
}
