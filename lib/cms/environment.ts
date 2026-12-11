import { cmsProductionWriteHostsFromEnv } from "@/lib/cms/production-host";

/** Single production namespace for all CMS content (live rows). */
export const CMS_PRODUCTION_CONTENT_ENV = "prod";

export const CMS_PREVIEW_COOKIE = "cms_preview_mode";
export const CMS_PREVIEW_OWNER_COOKIE = "cms_preview_owner";

const PROD_MARKETING_HOSTS = new Set(["pinegen.ai", "www.pinegen.ai"]);

function hostedCmsWriteHosts(): Set<string> {
  return new Set(
    cmsProductionWriteHostsFromEnv()
      .map((host) => normalizeHostLike(host))
      .filter(Boolean),
  );
}

function normalizeHostLike(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "")
    .replace(/:\d+$/, "");
}

export function sanitizeCmsEnvironmentKey(raw: string): string {
  const normalized = raw.trim().toLowerCase();
  if (!normalized) return CMS_PRODUCTION_CONTENT_ENV;
  // CMS env keys are used in Supabase row filters - keep URL/path-safe
  return (
    normalized
      .replace(/\./g, "-")
      .replace(/[#$\[\]\/]/g, "-")
      .replace(/[^a-z0-9-]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-+|-+$/g, "") || CMS_PRODUCTION_CONTENT_ENV
  );
}

/**
 * Stable CMS namespace for reading and writing live content.
 * All environments (local dev and hosted CMS) share the same production dataset.
 */
export function cmsContentStorageEnvKey(): string {
  return CMS_PRODUCTION_CONTENT_ENV;
}

/** @deprecated Use cmsContentStorageEnvKey - all hosts resolve to production content. */
export function cmsEnvironmentKeyFromHostLike(_hostLike: string): string {
  return cmsContentStorageEnvKey();
}

/** First host when proxies send `host1, host2` in x-forwarded-host. */
function hostFromForwardedHeader(value: string | null): string {
  if (!value) return "";
  return value.split(",")[0]?.trim() ?? "";
}

/** Host used for CMS requests: prefer proxy headers over internal req.url. */
export function hostLikeFromRequest(req: Request): string {
  const forwarded = hostFromForwardedHeader(
    req.headers.get("x-forwarded-host"),
  );
  const host = req.headers.get("host")?.trim() ?? "";
  if (forwarded) return forwarded;
  if (host) return host;
  try {
    return new URL(req.url).host;
  } catch {
    return "";
  }
}

export function cmsEnvironmentKeyFromRequest(req: Request): string {
  return cmsContentStorageEnvKey();
}

export function cmsEnvironmentKeyFromHeadersLike(_h: {
  get(name: string): string | null;
}): string {
  return cmsContentStorageEnvKey();
}

export function isLocalDevelopmentHost(hostLike: string): boolean {
  const host = normalizeHostLike(hostLike);
  if (!host) return false;
  return (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host.startsWith("localhost")
  );
}

/** True when the request targets the hosted CMS editor at content.qa.pinegen.ai. */
export function isHostedProductionCmsHost(hostLike: string): boolean {
  const host = normalizeHostLike(hostLike);
  if (!host) return false;
  return hostedCmsWriteHosts().has(host);
}

export function isHostedProductionCmsRequest(req: Request): boolean {
  return isHostedProductionCmsHost(hostLikeFromRequest(req));
}

/** Label shown in the CMS editor dashboard header. */
export function cmsEditorSurfaceLabel(hostLike: string): string {
  if (isHostedProductionCmsHost(hostLike)) return "Production";
  if (isLocalDevelopmentHost(hostLike)) return "Local Development (read-only)";
  return "Read-only";
}

export function cmsEnvironmentLabel(key: string): string {
  if (key === CMS_PRODUCTION_CONTENT_ENV || key === "prod") return "Production";
  if (key.includes("preview")) return "Production Preview";
  return key;
}

export function cmsPreviewEnvironmentKey(baseKey?: string): string {
  const normalized = sanitizeCmsEnvironmentKey(
    baseKey ?? CMS_PRODUCTION_CONTENT_ENV,
  );
  return `${normalized}__preview`;
}

/** Legacy env keys removed during single-source-of-truth migration. */
export const CMS_LEGACY_ENV_KEYS = [
  "local",
  "qa",
  "local-preview",
  "qa-preview",
] as const;

/** Active CMS storage namespaces after migration (sanitized form). */
export const CMS_ACTIVE_ENV_KEYS = [
  CMS_PRODUCTION_CONTENT_ENV,
  sanitizeCmsEnvironmentKey(cmsPreviewEnvironmentKey()),
] as const;

/** @internal Used by seed-region-seo when inferring target from MAIN_DOMAIN. */
export function isProductionMarketingHost(hostLike: string): boolean {
  const host = normalizeHostLike(hostLike);
  return PROD_MARKETING_HOSTS.has(host);
}
