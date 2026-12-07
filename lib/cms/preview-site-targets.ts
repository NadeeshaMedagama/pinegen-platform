import getConfig from "@/app/utils/config";

export type CmsPreviewSiteTarget = "qa" | "production";

export const CMS_PREVIEW_SITE_TARGET_ORDER: readonly CmsPreviewSiteTarget[] = [
  "qa",
  "production",
] as const;

export const CMS_PREVIEW_SITE_LABELS: Record<CmsPreviewSiteTarget, string> = {
  qa: "QA site",
  production: "Production site",
};

function normalizeOrigin(raw: string): string {
  return raw.trim().replace(/\/+$/, "");
}

export function isCmsPreviewSiteTarget(value: string): value is CmsPreviewSiteTarget {
  return value === "qa" || value === "production";
}

/** Resolved marketing origins for the CMS preview iframe toggle. */
export function resolveCmsPreviewSiteOrigins(): Record<
  CmsPreviewSiteTarget,
  string
> {
  const qa =
    process.env.CMS_QA_SITE_ORIGIN?.trim() || "https://qa.pinegen.ai";
  const production =
    process.env.CMS_PRODUCTION_SITE_ORIGIN?.trim() ||
    process.env.NEXT_PUBLIC_MAIN_DOMAIN?.trim() ||
    getConfig().MAIN_DOMAIN ||
    "https://www.pinegen.ai";

  return {
    qa: normalizeOrigin(qa),
    production: normalizeOrigin(production),
  };
}

export function defaultCmsPreviewSiteTarget(): CmsPreviewSiteTarget {
  const raw = process.env.CMS_DEFAULT_PREVIEW_SITE?.trim().toLowerCase();
  if (isCmsPreviewSiteTarget(raw)) return raw;
  return "qa";
}
