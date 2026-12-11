/**
 * CMS cache layer - the only place that calls the repository for reads.
 *
 * Design rules:
 *  - The cache layer holds a reference to ICmsRepository. It never imports
 *    database clients directly (Supabase via ICmsRepository).
 *  - Reads go through Next.js `unstable_cache` keyed per (page, locale, envKey).
 *    Each visitor's region maps to a distinct cache entry - no cross-region data is loaded.
 *  - Preview environments (envKey ending in `__preview`) are never cached because
 *    editors must see changes immediately after saving a draft.
 *  - On publish, call `revalidateCmsPage` / `revalidateRouteSeo` to purge only
 *    the affected cache entry. The next request re-fetches that single row.
 */
import { unstable_cache, revalidateTag } from "next/cache";
import { SupabaseCmsRepository } from "@/lib/cms/repository/SupabaseCmsRepository";
import type { ICmsRepository } from "@/lib/cms/repository/ICmsRepository";
import type { CmsPageKey } from "@/lib/cms/types";

// ─── Cache tag helpers ────────────────────────────────────────────────────────

/** Shared tag that targets ALL CMS page entries across every locale/env. */
const CMS_ALL_TAG = "cms";

function cmsPageTag(page: CmsPageKey, locale: string, envKey: string): string {
  return `cms:page:${page}:${locale}:${envKey}`;
}

function cmsRouteSeoTag(pathname: string, envKey: string): string {
  // Encode pathname so colons/slashes don't break tag strings
  const encoded = Buffer.from(pathname, "utf8").toString("hex");
  return `cms:seo:${encoded}:${envKey}`;
}

function isPreviewEnv(envKey: string): boolean {
  return envKey.includes("__preview");
}

// Cache lifetime for live environments: 1 hour background revalidation as a
// safety net. In practice content is refreshed instantly via revalidateTag().
const LIVE_REVALIDATE_SECONDS = 3600;

// ─── CmsCacheService ─────────────────────────────────────────────────────────

export class CmsCacheService {
  constructor(private readonly repo: ICmsRepository) {}

  /**
   * Fetch a single page content row for the visitor's locale/region.
   *
   * Cache behaviour:
   *  - Live environments: cached per (page, locale, envKey) with tag-based
   *    invalidation on publish. TTL is 1 hour as a fallback.
   *  - Preview environments: always fetched fresh from the repository so
   *    editors see draft changes without delay.
   */
  async findPage(
    page: CmsPageKey,
    locale: string,
    envKey: string,
  ): Promise<Record<string, unknown> | null> {
    if (isPreviewEnv(envKey)) {
      // Skip cache entirely for preview - always read fresh from the repository.
      return this.repo.findPage(page, locale, envKey);
    }

    const tag = cmsPageTag(page, locale, envKey);

    // unstable_cache is called inline so the cache key includes dynamic params.
    // Each (page, locale, envKey) triplet gets its own isolated cache entry.
    const cached = unstable_cache(
      () => this.repo.findPage(page, locale, envKey),
      [tag, "v6"],
      { tags: [tag, CMS_ALL_TAG], revalidate: LIVE_REVALIDATE_SECONDS },
    );

    return cached();
  }

  /**
   * Fetch route-level SEO overrides for a specific normalized pathname.
   * Preview environments are always fetched fresh.
   */
  async findRouteSeo(
    pathname: string,
    envKey: string,
  ): Promise<Record<string, unknown> | null> {
    if (isPreviewEnv(envKey)) {
      return this.repo.findRouteSeo(pathname, envKey);
    }

    const tag = cmsRouteSeoTag(pathname, envKey);

    const cached = unstable_cache(
      () => this.repo.findRouteSeo(pathname, envKey),
      [tag],
      { tags: [tag, CMS_ALL_TAG], revalidate: LIVE_REVALIDATE_SECONDS },
    );

    return cached();
  }

  // ─── Invalidation ──────────────────────────────────────────────────────────

  /**
   * Purge the cache entry for a specific page/locale after a publish.
   * The next incoming request for that combination re-fetches from the DB.
   */
  revalidateCmsPage(page: CmsPageKey, locale: string, envKey: string): void {
    revalidateTag(cmsPageTag(page, locale, envKey), "max");
  }

  /**
   * Purge the cache entry for a specific route SEO pathname after a publish.
   */
  revalidateRouteSeo(pathname: string, envKey: string): void {
    revalidateTag(cmsRouteSeoTag(pathname, envKey), "max");
  }

  /**
   * Purge every CMS cache entry across all pages, locales, and environments.
   * Use sparingly - prefer targeted revalidation via revalidateCmsPage().
   */
  revalidateAll(): void {
    revalidateTag(CMS_ALL_TAG, "max");
  }
}

// ─── Singleton factory ────────────────────────────────────────────────────────

let _cacheService: CmsCacheService | undefined;

/**
 * Returns the singleton CmsCacheService backed by the Supabase repository.
 * Lazily initialized so the Supabase client is only created on first use.
 */
export function getCmsCacheService(): CmsCacheService {
  if (_cacheService) return _cacheService;
  _cacheService = new CmsCacheService(new SupabaseCmsRepository());
  return _cacheService;
}
