import { CMS_LOCALES } from "@/lib/cms/cms-locales";
import { getCmsCacheService } from "@/lib/cms/cache/cms-cache";
import { normalizeMarketingPathname } from "@/lib/cms/route-seo-storage";
import type { RouteSeoPayload } from "@/lib/cms/types";

const LOCALE_SET = new Set<string>(CMS_LOCALES);

/**
 * Map marketing URL paths that correspond to the legacy `cms_pages` home/pricing rows.
 * English home is `/` (not `/en`).
 */
export function homePricingFromPathname(
  pathname: string,
): { page: "home" | "pricing"; locale: string } | null {
  const n = normalizeMarketingPathname(pathname);
  if (n === "/") return { page: "home", locale: "en" };

  const parts = n.split("/").filter(Boolean);
  if (parts.length === 1) {
    const a = parts[0]!;
    if (a === "pricing") return { page: "pricing", locale: "en" };
    if (LOCALE_SET.has(a) && a !== "en") return { page: "home", locale: a };
    return null;
  }

  if (parts.length === 2 && parts[1] === "pricing") {
    const loc = parts[0]!;
    if (LOCALE_SET.has(loc)) return { page: "pricing", locale: loc };
    return null;
  }

  return null;
}

function stripCmsRow(row: Record<string, unknown> | null): Partial<RouteSeoPayload> {
  if (!row) return {};
  const omit = new Set([
    "updatedAt",
    "updatedAtMs",
    "updatedBy",
    "page",
    "locale",
    "cmsEnv",
  ]);
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    if (omit.has(k)) continue;
    if (k === "metaTitle" || k === "metaDescription") {
      out[k] = v;
    }
  }
  return out as Partial<RouteSeoPayload>;
}

/** Published CMS meta for home/pricing routes (Supabase `cms_pages` rows). */
export async function legacyHomePricingSeo(
  pathname: string,
  envKey: string,
): Promise<Partial<RouteSeoPayload> | null> {
  const hp = homePricingFromPathname(pathname);
  if (!hp) return null;
  const row = await getCmsCacheService().findPage(hp.page, hp.locale, envKey);
  if (!row) return null;
  const o = stripCmsRow(row);
  return Object.keys(o).length ? o : null;
}
