import {
  MESSAGE_SEEDED_LOCALES,
  loadCmsRowWithMeta,
  type CmsPayloadWithMeta,
  type CmsRowLookupDeps,
} from "@/lib/cms/cms-loader-meta";
import { normalizePricingCmsPayload } from "@/lib/cms/normalize-cms-payload";
import { mergePricingCmsPayload } from "@/lib/cms/pricing-plan-merge";
import { seedPricingFromMessages } from "@/lib/cms/seed-from-messages";
import type { PricingCmsPayload } from "./types";

/**
 * Fetch pricing page CMS content along with storage metadata (`requestedLocale`, `servedLocale`,
 * `updatedAt`, `isFallback`) (spec: N23).
 */
export async function getPricingCmsWithMeta(
  locale: string,
  deps: CmsRowLookupDeps = {},
): Promise<CmsPayloadWithMeta<Partial<PricingCmsPayload> | null>> {
  const result = await loadCmsRowWithMeta<Partial<PricingCmsPayload> & Record<string, unknown>>(
    "pricing",
    locale,
    ["en"],
    deps,
  );
  const loc = result.meta.requestedLocale;
  const defaults = seedPricingFromMessages(loc);

  if (!result.payload) {
    const servedLocale = MESSAGE_SEEDED_LOCALES.has(loc) ? loc : "en";
    return {
      payload: defaults,
      meta: {
        requestedLocale: loc,
        servedLocale,
        updatedAt: undefined,
        isFallback: servedLocale !== loc,
      },
    };
  }

  const fromDb = normalizePricingCmsPayload(result.payload);
  const payload = result.meta.isFallback
    ? mergePricingCmsPayload(fromDb, defaults)
    : mergePricingCmsPayload(defaults, fromDb);

  return { payload, meta: result.meta };
}

/**
 * Fetch pricing page CMS content for the visitor's locale/region.
 *
 * Only the single row matching this locale is fetched and cached.
 * Falls back to the global English record so new locales display
 * default content before editors update them.
 * Preview environments bypass the cache so editors see draft changes immediately.
 */
export async function getPricingCms(
  locale: string,
): Promise<Partial<PricingCmsPayload> | null> {
  return (await getPricingCmsWithMeta(locale)).payload;
}
