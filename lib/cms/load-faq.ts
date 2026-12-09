import {
  MESSAGE_SEEDED_LOCALES,
  loadCmsRowWithMeta,
  type CmsPayloadWithMeta,
  type CmsRowLookupDeps,
} from "@/lib/cms/cms-loader-meta";
import { seedFaqFromMessages } from "@/lib/cms/seed-from-messages";
import type { FaqCmsPayload } from "./types";

function mergeFaqCmsPayload(
  defaults: Partial<FaqCmsPayload>,
  saved: Partial<FaqCmsPayload>,
): Partial<FaqCmsPayload> {
  const merged: Partial<FaqCmsPayload> = { ...defaults, ...saved };
  const stringFallbackKeys = [
    "introLinkLabel",
    "introLinkHref",
    "contactCtaTitle",
    "contactCtaDescription",
    "contactCtaButtonLabel",
    "startBuildingSectionTitle",
    "startBuildingSectionDescription",
    "startBuildingSectionCtaText",
  ] as const;

  for (const key of stringFallbackKeys) {
    if (!merged[key]?.trim() && defaults[key]?.trim()) {
      merged[key] = defaults[key];
    }
  }

  return merged;
}

/**
 * Fetch FAQ page CMS content along with storage metadata (`requestedLocale`, `servedLocale`,
 * `updatedAt`, `isFallback`) (spec: N23).
 */
export async function getFaqCmsWithMeta(
  locale: string,
  deps: CmsRowLookupDeps = {},
): Promise<CmsPayloadWithMeta<Partial<FaqCmsPayload> | null>> {
  const result = await loadCmsRowWithMeta<Partial<FaqCmsPayload> & Record<string, unknown>>(
    "faq",
    locale,
    ["en"],
    deps,
  );
  const loc = result.meta.requestedLocale;
  const defaults = seedFaqFromMessages(loc);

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

  return {
    payload: mergeFaqCmsPayload(defaults, result.payload),
    meta: result.meta,
  };
}

/**
 * Fetch FAQ page CMS content for the visitor's locale/region.
 *
 * Only the single locale row is fetched. Falls back to the global
 * English record when no locale-specific row exists.
 * Preview environments bypass the cache.
 */
export async function getFaqCms(
  locale: string,
): Promise<Partial<FaqCmsPayload> | null> {
  return (await getFaqCmsWithMeta(locale)).payload;
}
