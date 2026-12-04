import { discoverCmsSeoRoutes } from "@/app/lib/sitemap/discoverAppRoutes";
import { legacyHomePricingSeo } from "@/lib/cms/pathname-home-pricing";
import { defaultRouteSeoFromPathname } from "@/lib/cms/route-seo-defaults";
import { normalizeMarketingPathname } from "@/lib/cms/route-seo-storage";
import { SupabaseCmsRepository } from "@/lib/cms/repository/SupabaseCmsRepository";
import type { RouteSeoPayload } from "@/lib/cms/types";
import { mergeRouteSeoForEditor } from "@/lib/cms/route-seo-merge";

export type AllRouteSeoBulkResult = {
  /** Values shown in the editor: defaults + published + saved draft. */
  routes: Record<string, RouteSeoPayload>;
  /** Last published/default values used as the diff baseline. */
  publishedRoutes: Record<string, RouteSeoPayload>;
  /** Published cms_route_seo revisions used for optimistic conflict checks. */
  publishedRevisions: Record<string, number>;
  /** Preview draft revisions used for optimistic conflict checks. */
  draftRevisions: Record<string, number>;
};

export function invalidateAllRouteSeoBulkCache(envKey?: string): void {
  void envKey;
}

function mergeRecord(
  server: Record<string, unknown>,
  defaults: Record<string, unknown>,
): Record<string, unknown> {
  return { ...defaults, ...server };
}

/** Merged SEO maps for the Meta & SEO tab. Always reads fresh for editors. */
export async function loadAllRouteSeoBulk(
  envKey: string,
  previewEnv: string,
  currentUserId?: string,
): Promise<AllRouteSeoBulkResult> {
  const paths = discoverCmsSeoRoutes().map((r) => r.path);
  const repo = new SupabaseCmsRepository();
  const routes: Record<string, RouteSeoPayload> = {};
  const publishedRoutes: Record<string, RouteSeoPayload> = {};
  const publishedRevisions: Record<string, number> = {};
  const draftRevisions: Record<string, number> = {};

  await Promise.all(
    paths.map(async (pathRaw) => {
      const path = normalizeMarketingPathname(pathRaw);
      const defaults = defaultRouteSeoFromPathname(path);
      const legacy = await legacyHomePricingSeo(path, envKey);
      const mergedDefaults = mergeRecord(
        (legacy ?? {}) as Record<string, unknown>,
        defaults as Record<string, unknown>,
      );
      const published = await repo.findRouteSeo(path, envKey);
      const draft = await repo.findRouteSeo(path, previewEnv);

      const merged = mergeRouteSeoForEditor(
        mergedDefaults,
        published,
        draft,
        currentUserId,
      );

      publishedRoutes[path] = merged.published;
      routes[path] = merged.editor;
      publishedRevisions[path] =
        typeof published?.revision === "number" ? published.revision : 0;
      draftRevisions[path] =
        typeof draft?.revision === "number" ? draft.revision : 0;
    }),
  );

  return { routes, publishedRoutes, publishedRevisions, draftRevisions };
}
