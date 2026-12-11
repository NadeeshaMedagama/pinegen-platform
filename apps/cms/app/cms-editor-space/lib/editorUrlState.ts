import type { CmsPageKey } from "@/lib/cms/types";
import { ACTIVE_GEO_CMS_LOCALES } from "@/lib/cms/cms-locales";
import {
  defaultCmsPreviewSiteTarget,
  isCmsPreviewSiteTarget,
  type CmsPreviewSiteTarget,
} from "@/lib/cms/preview-site-targets";
import { isEditableCmsPage } from "@/lib/cms/parse-cms-payload";
import {
  coerceCmsPageForLocale,
  defaultCmsPageForLocale,
} from "@/lib/cms/region-page-config";

const EDITOR_PATH = "/cms-editor-space";

function isActiveGeoCmsLocale(value: string): boolean {
  return (ACTIVE_GEO_CMS_LOCALES as readonly string[]).includes(value);
}

export function readCmsEditorStateFromUrl(
  search = "",
): { page: CmsPageKey; locale: string; previewSite: CmsPreviewSiteTarget } {
  if (typeof window === "undefined") {
    return {
      page: "home",
      locale: "en",
      previewSite: defaultCmsPreviewSiteTarget(),
    };
  }

  const params = new URLSearchParams(search || window.location.search);
  const localeRaw = (params.get("locale") || "en").trim().toLowerCase();
  const locale = isActiveGeoCmsLocale(localeRaw) ? localeRaw : "en";

  const pageRaw = params.get("page");
  const page = isEditableCmsPage(pageRaw)
    ? coerceCmsPageForLocale(pageRaw, locale)
    : defaultCmsPageForLocale(locale);

  const previewSiteRaw = (params.get("previewSite") || "").trim().toLowerCase();
  const previewSite = isCmsPreviewSiteTarget(previewSiteRaw)
    ? previewSiteRaw
    : defaultCmsPreviewSiteTarget();

  return { page, locale, previewSite };
}

/** Keep editor scope in the URL without a full Next.js navigation. */
export function writeCmsEditorStateToUrl(
  page: CmsPageKey,
  locale: string,
  previewSite: CmsPreviewSiteTarget,
): void {
  if (typeof window === "undefined") return;

  const params = new URLSearchParams();
  params.set("page", page);
  params.set("locale", locale);
  params.set("previewSite", previewSite);
  const nextUrl = `${EDITOR_PATH}?${params.toString()}`;

  const current = `${window.location.pathname}${window.location.search}`;
  if (current === nextUrl) return;

  window.history.replaceState(null, "", nextUrl);
}
