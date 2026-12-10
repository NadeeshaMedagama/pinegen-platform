import {
  normalizeCmsLocale,
  type CmsLoadMeta,
  type CmsPayloadWithMeta,
  type CmsRowLookupDeps,
} from "@/lib/cms/cms-loader-meta";
import { manualCmsPayloadToView } from "@/lib/cms/manual-cms-transform";
import { getManualCmsWithMeta } from "@/lib/cms/load-manual";
import type { ManualCmsView } from "@/lib/cms/manual-cms-transform";

export type { CmsLoadMeta };

/**
 * Load Manual page content from Supabase CMS along with its storage metadata (`requestedLocale`,
 * `servedLocale`, `updatedAt`, `isFallback`) (spec: S27 · N23).
 */
export async function fetchManualFromCmsWithMeta(
  locale = "en",
  deps: CmsRowLookupDeps = {},
): Promise<CmsPayloadWithMeta<ManualCmsView | null>> {
  const requestedLocale = normalizeCmsLocale(locale);
  const first = await getManualCmsWithMeta(requestedLocale, deps);
  const data = manualCmsPayloadToView(first.payload);
  if (data) {
    return { payload: data, meta: first.meta };
  }

  if (requestedLocale !== "en") {
    const fallback = await getManualCmsWithMeta("en", deps);
    const fbData = manualCmsPayloadToView(fallback.payload);
    if (fbData) {
      return {
        payload: fbData,
        meta: {
          requestedLocale,
          servedLocale: fallback.meta.servedLocale,
          updatedAt: fallback.meta.updatedAt,
          isFallback: true,
        },
      };
    }
  }

  return { payload: null, meta: first.meta };
}

/**
 * Load Manual page content from Supabase CMS for a geo locale.
 * Falls back to the global `en` row when no locale-specific content exists.
 */
export async function fetchManualFromCms(
  locale = "en",
): Promise<ManualCmsView | null> {
  return (await fetchManualFromCmsWithMeta(locale)).payload;
}
