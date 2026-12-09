import {
  loadCmsRowWithMeta,
  type CmsPayloadWithMeta,
  type CmsRowLookupDeps,
} from "@/lib/cms/cms-loader-meta";
import { normalizeHomeCmsPayload } from "@/lib/cms/normalize-cms-payload";
import type { HomeCmsPayload } from "./types";

/**
 * Fetch home page CMS content along with storage metadata (`requestedLocale`, `servedLocale`,
 * `updatedAt`, `isFallback`) (spec: N23).
 */
export async function getHomeCmsWithMeta(
  locale: string,
  deps: CmsRowLookupDeps = {},
): Promise<CmsPayloadWithMeta<Partial<HomeCmsPayload> | null>> {
  const result = await loadCmsRowWithMeta<Partial<HomeCmsPayload> & Record<string, unknown>>(
    "home",
    locale,
    ["en"],
    deps,
  );
  if (!result.payload) {
    return { payload: null, meta: result.meta };
  }
  return {
    payload: normalizeHomeCmsPayload(result.payload),
    meta: result.meta,
  };
}

/**
 * Fetch home page CMS content for the visitor's locale/region.
 *
 * Only the single row matching this locale is fetched and cached -
 * no other regions' data is loaded. Falls back to the global English
 * record so new locales display default content before editors update them.
 * Preview environments bypass the cache so editors see draft changes immediately.
 */
export async function getHomeCms(
  locale: string,
): Promise<Partial<HomeCmsPayload> | null> {
  return (await getHomeCmsWithMeta(locale)).payload;
}
