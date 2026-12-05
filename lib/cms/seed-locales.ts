import { ACTIVE_GEO_CMS_LOCALES } from "@/lib/cms/cms-locales";
import { cmsPagesForLocale } from "@/lib/cms/region-page-config";
import type { CmsPageKey } from "@/lib/cms/types";

/**
 * Locales to seed for a CMS page: active geo regions only, and only where that
 * page exists in `CMS_PAGES_BY_LOCALE` (excludes legacy de/fr/hi/it/zh and GCC
 * sub-pages that are not offered, e.g. contact on `ar`).
 */
export function cmsSeedLocalesForPage(page: CmsPageKey): readonly string[] {
  return ACTIVE_GEO_CMS_LOCALES.filter((locale) =>
    cmsPagesForLocale(locale).includes(page),
  );
}
