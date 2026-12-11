import { getDefaultManualPath, manualBasePathForCmsLocale } from "@/app/lib/manualRouting";
import { GCC_ARABIC_LANDING_PATH } from "@/lib/geo/geo-constants";
import { CMS_LOCALES } from "@/lib/cms/cms-locales";
import { isCmsPageAvailableForLocale } from "@/lib/cms/region-page-config";
import { normalizeMarketingPathname } from "@/lib/cms/route-seo-storage";
import type { CmsPageKey } from "@/lib/cms/types";

export function cmsRoutePathForPage(page: CmsPageKey, locale: string): string {
  const loc = locale.trim().toLowerCase() || "en";
  const prefix = loc === "en" ? "" : `/${loc}`;

  switch (page) {
    case "home":
      if (loc === "ar") return GCC_ARABIC_LANDING_PATH;
      return prefix || "/";
    case "pricing":
      return `${prefix}/pricing`;
    case "faq":
      return loc === "en" ? "/help-center/frequently-asked-questions" : `${prefix}/frequently-asked-questions`;
    case "contact":
      return loc === "en" ? "/help-center/contact-us" : `${prefix}/contact-us`;
    case "manual":
      return getDefaultManualPath(manualBasePathForCmsLocale(loc));
    case "resources":
      return `${prefix}/resources`;
    case "privacy":
      return `${prefix}/privacy`;
    case "terms":
      return `${prefix}/terms-and-conditions`;
    case "refund":
      return `${prefix}/refund`;
    case "features":
      return `${prefix}/features`;
  }
}

export function cmsPageFromRoutePath(
  pathname: string,
): { page: CmsPageKey; locale: string } | null {
  const normalized = normalizeMarketingPathname(pathname);

  for (const locale of CMS_LOCALES) {
    for (const page of [
      "home",
      "pricing",
      "faq",
      "contact",
      "manual",
      "resources",
      "privacy",
      "terms",
      "refund",
      "features",
    ] as const) {
      if (!isCmsPageAvailableForLocale(page, locale)) continue;
      if (cmsRoutePathForPage(page, locale) === normalized) {
        return { page, locale };
      }
    }
  }

  return null;
}

export function seoPayloadFromCmsMeta(
  payload: Record<string, unknown>,
): Record<string, unknown> | null {
  const out: Record<string, unknown> = {};
  if ("metaTitle" in payload) out.metaTitle = payload.metaTitle;
  if ("metaDescription" in payload) out.metaDescription = payload.metaDescription;
  return Object.keys(out).length ? out : null;
}
