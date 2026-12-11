import type { CmsPageKey } from "@/lib/cms/types";

/** Supabase table name for CMS page content rows. */
export const CMS_PAGES_COLLECTION = "cms_pages";

/** Stable document id: `{page}_{locale}` (e.g. `home_en`, `pricing_uk`). */
export function cmsDocumentId(page: CmsPageKey, locale: string): string {
  const loc = locale.trim().toLowerCase() || "en";
  return `${page}_${loc}`;
}
