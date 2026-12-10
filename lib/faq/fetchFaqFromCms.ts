import {
  normalizeCmsLocale,
  type CmsPayloadWithMeta,
  type CmsRowLookupDeps,
} from "@/lib/cms/cms-loader-meta";
import { faqCmsPayloadToFaqData } from "@/lib/cms/faq-cms-transform";
import { getFaqCmsWithMeta } from "@/lib/cms/load-faq";
import type { FAQData } from "./types";

/**
 * Load FAQ page content from Supabase CMS along with its storage metadata (`requestedLocale`,
 * `servedLocale`, `updatedAt`, `isFallback`) (spec: S1 · N23).
 */
export async function fetchFaqFromCmsWithMeta(
  locale = "en",
  deps: CmsRowLookupDeps = {},
): Promise<CmsPayloadWithMeta<FAQData | null>> {
  const requestedLocale = normalizeCmsLocale(locale);
  const first = await getFaqCmsWithMeta(requestedLocale, deps);
  const data = faqCmsPayloadToFaqData(first.payload);
  if (data) {
    return { payload: data, meta: first.meta };
  }

  if (requestedLocale !== "en") {
    const fallback = await getFaqCmsWithMeta("en", deps);
    const fbData = faqCmsPayloadToFaqData(fallback.payload);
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
 * Load FAQ page content from Supabase CMS for a geo locale.
 * Falls back to the global `en` row when no locale-specific content exists.
 */
export async function fetchFaqFromCms(locale = "en"): Promise<FAQData | null> {
  return (await fetchFaqFromCmsWithMeta(locale)).payload;
}
