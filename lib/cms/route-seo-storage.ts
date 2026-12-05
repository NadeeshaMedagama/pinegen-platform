import { sanitizeCmsEnvironmentKey } from "@/lib/cms/environment";

/** Supabase table for per-path SEO (meta title/description). */
export const CMS_ROUTE_SEO_COLLECTION = "cms_route_seo";

export function normalizeMarketingPathname(pathname: string): string {
  const raw = pathname.trim() || "/";
  if (raw === "/") return "/";
  const withSlash = raw.startsWith("/") ? raw : `/${raw}`;
  return withSlash.replace(/\/+$/, "") || "/";
}

/** Stable row key per URL path (hex-encoded pathname). */
export function routeSeoDocKey(pathname: string): string {
  const n = normalizeMarketingPathname(pathname);
  return Buffer.from(n, "utf8").toString("hex");
}

export function routeSeoStorageEnvKey(envKey: string): string {
  return sanitizeCmsEnvironmentKey(envKey);
}
