import {
  loadCmsRowWithMeta,
  type CmsPayloadWithMeta,
  type CmsRowLookupDeps,
} from "@/lib/cms/cms-loader-meta";
import type { ResourcesCmsPayload } from "./types";

/**
 * Fetch Resources page CMS content along with storage metadata (`requestedLocale`, `servedLocale`,
 * `updatedAt`, `isFallback`) (spec: N23).
 */
export async function getResourcesCmsWithMeta(
  locale: string,
  deps: CmsRowLookupDeps = {},
): Promise<CmsPayloadWithMeta<Partial<ResourcesCmsPayload> | null>> {
  const result = await loadCmsRowWithMeta<Partial<ResourcesCmsPayload> & Record<string, unknown>>(
    "resources",
    locale,
    ["en"],
    deps,
  );
  return {
    payload: result.payload as Partial<ResourcesCmsPayload> | null,
    meta: result.meta,
  };
}

/**
 * Fetch Resources page CMS content for the visitor's locale/region.
 *
 * Only the single locale row is fetched. Falls back to the global
 * English record when no locale-specific row exists.
 * Preview environments bypass the cache.
 */
export async function getResourcesCms(
  locale: string,
): Promise<Partial<ResourcesCmsPayload> | null> {
  return (await getResourcesCmsWithMeta(locale)).payload;
}
