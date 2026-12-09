import { getCmsCacheService } from "@/lib/cms/cache/cms-cache";
import {
  cmsPreviewRowMatchesOwner,
  resolveCmsStorageContext,
} from "@/lib/cms/resolve-cms-preview";
import { normalizeMarketingPathname } from "@/lib/cms/route-seo-storage";
import type { RouteSeoPayload } from "./types";

const SEO_META_KEYS = new Set([
  "updatedAt",
  "updatedAtMs",
  "updatedBy",
  "cmsEnv",
  "pathname",
]);

function stripRow(
  row: Record<string, unknown> | null,
): Partial<RouteSeoPayload> | null {
  if (!row) return null;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    if (!SEO_META_KEYS.has(k)) out[k] = v;
  }
  return out as Partial<RouteSeoPayload>;
}

/**
 * Fetch route-level SEO overrides for a specific marketing pathname.
 *
 * Cached per (pathname, envKey). Preview environments bypass the cache.
 */
export async function getRouteSeo(
  pathname: string,
): Promise<Partial<RouteSeoPayload> | null> {
  const p = normalizeMarketingPathname(pathname);
  const storage = await resolveCmsStorageContext();
  const cache = getCmsCacheService();
  let row: Record<string, unknown> | null = null;
  try {
    row = await cache.findRouteSeo(p, storage.envKey);
    if (!cmsPreviewRowMatchesOwner(row, storage.previewOwnerId)) {
      row = await cache.findRouteSeo(p, storage.liveEnvKey);
    }
  } catch {
    return null;
  }
  return stripRow(row);
}
