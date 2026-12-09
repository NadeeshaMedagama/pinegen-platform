import {
  loadCmsRowWithMeta,
  type CmsPayloadWithMeta,
  type CmsRowLookupDeps,
} from "@/lib/cms/cms-loader-meta";
import type { ManualCmsPayload } from "./types";

/**
 * Fetch Manual page CMS content along with storage metadata (`requestedLocale`, `servedLocale`,
 * `updatedAt`, `isFallback`) (spec: N23).
 */
export async function getManualCmsWithMeta(
  locale: string,
  deps: CmsRowLookupDeps = {},
): Promise<CmsPayloadWithMeta<Partial<ManualCmsPayload> | null>> {
  const result = await loadCmsRowWithMeta<Partial<ManualCmsPayload> & Record<string, unknown>>(
    "manual",
    locale,
    ["en"],
    deps,
  );
  return {
    payload: result.payload as Partial<ManualCmsPayload> | null,
    meta: result.meta,
  };
}

/**
 * Fetch Manual page CMS content for the visitor's locale/region.
 *
 * Only the single locale row is fetched. Falls back to the global
 * English record when no locale-specific row exists.
 * Preview environments bypass the cache.
 */
export async function getManualCms(
  locale: string,
): Promise<Partial<ManualCmsPayload> | null> {
  return (await getManualCmsWithMeta(locale)).payload;
}
