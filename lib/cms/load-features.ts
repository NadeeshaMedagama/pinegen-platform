import {
  loadCmsRowWithMeta,
  normalizeCmsLocale,
  type CmsPayloadWithMeta,
  type CmsRowLookupDeps,
} from "@/lib/cms/cms-loader-meta";
import { normalizeFeaturesCmsPayload } from "@/lib/cms/normalize-cms-payload";
import { seedFeaturesDefaults } from "@/lib/cms/seed-features-defaults";
import type { FeaturesCmsPayload } from "./types";

/**
 * Fetch features page CMS content along with storage metadata (`requestedLocale`, `servedLocale`,
 * `updatedAt`, `isFallback`) (spec: N23).
 */
export async function getFeaturesCmsWithMeta(
  locale: string = "en",
  deps: CmsRowLookupDeps = {},
): Promise<CmsPayloadWithMeta<Partial<FeaturesCmsPayload> | null>> {
  const loc = normalizeCmsLocale(locale);
  const defaults = seedFeaturesDefaults();

  try {
    const result = await loadCmsRowWithMeta<Partial<FeaturesCmsPayload> & Record<string, unknown>>(
      "features",
      loc,
      ["en", "us"],
      deps,
    );
    if (!result.payload) {
      return {
        payload: defaults,
        meta: {
          requestedLocale: loc,
          servedLocale: "en",
          updatedAt: undefined,
          isFallback: loc !== "en",
        },
      };
    }

    const fromDb = normalizeFeaturesCmsPayload(result.payload);
    return {
      payload: { ...defaults, ...fromDb },
      meta: result.meta,
    };
  } catch {
    return {
      payload: defaults,
      meta: {
        requestedLocale: loc,
        servedLocale: "en",
        updatedAt: undefined,
        isFallback: loc !== "en",
      },
    };
  }
}

/**
 * Fetch features page CMS content for the visitor's locale/region.
 */
export async function getFeaturesCms(
  locale: string = "en",
): Promise<Partial<FeaturesCmsPayload> | null> {
  return (await getFeaturesCmsWithMeta(locale)).payload;
}
