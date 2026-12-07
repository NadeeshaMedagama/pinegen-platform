import { getDefaultManualPath, manualBasePathForCmsLocale } from "@/app/lib/manualRouting";
import { GCC_ARABIC_LANDING_PATH } from "@/lib/geo/geo-constants";
import type { CmsPageKey } from "@/lib/cms/types";

/** Path on the live site for the editor preview iframe (no query params). */
export function cmsPreviewPath(page: CmsPageKey, locale: string): string {
  const loc = locale.trim().toLowerCase();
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
    case "features":
      return ["ca", "fr", "tr", "th", "nl", "ae", "ph", "za", "pl", "sa"].includes(loc)
        ? `${prefix}/features`
        : "/features";
    default:
      return prefix || "/";
  }
}
