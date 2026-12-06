import getConfig from "@/app/utils/config";
import { HOSTED_CMS_EDITOR_HOST } from "@/lib/cms/production-host";
import {
  defaultCmsPreviewSiteTarget,
  resolveCmsPreviewSiteOrigins,
} from "@/lib/cms/preview-site-targets";

function normalizeHostLike(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "")
    .replace(/:\d+$/, "");
}

/**
 * Default marketing origin when only the CMS admin host is known.
 * The editor preview toggle uses {@link resolveCmsPreviewSiteOrigins} for QA vs production.
 */
export function marketingOriginForCmsHost(cmsHostLike: string): string | null {
  const host = normalizeHostLike(cmsHostLike);
  if (host !== HOSTED_CMS_EDITOR_HOST) return null;

  const origins = resolveCmsPreviewSiteOrigins();
  return origins[defaultCmsPreviewSiteTarget()];
}

/**
 * Single preview origin for legacy callers and local dev (`PUBLIC_SITE_ORIGIN`).
 * Prefer {@link resolveCmsPreviewSiteOrigins} when both QA and production URLs are needed.
 */
export function resolvePublicSiteOrigin(cmsHostLike?: string): string {
  const fromEnv =
    process.env.PUBLIC_SITE_ORIGIN?.trim() ||
    process.env.NEXT_PUBLIC_MAIN_DOMAIN?.trim();
  if (fromEnv) return fromEnv.replace(/\/+$/, "");

  const fromCmsHost = cmsHostLike
    ? marketingOriginForCmsHost(cmsHostLike)
    : null;
  if (fromCmsHost) return fromCmsHost;

  const origins = resolveCmsPreviewSiteOrigins();
  return (
    origins[defaultCmsPreviewSiteTarget()] ||
    getConfig().MAIN_DOMAIN.replace(/\/+$/, "")
  );
}
