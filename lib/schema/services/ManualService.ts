/**
 * ManualService: resolves the User Manual's visible H1 (`resolveManualPageH1`), its real `updatedAt`
 * timestamp, and the locale of the CMS row that was served (spec: A6.5 · TechArticle · S27 · N23).
 */
import type { RegionCode } from "@/config/regions";
import {
  normalizeCmsLocale,
  type CmsLoadMeta,
  type CmsPayloadWithMeta,
} from "@/lib/cms/cms-loader-meta";
import { getManualCmsWithMeta } from "@/lib/cms/load-manual";
import { manualCmsPayloadToView } from "@/lib/cms/manual-cms-transform";
import { resolveManualPageH1 } from "@/lib/cms/page-headings";
import type { ManualCmsPayload } from "@/lib/cms/types";
import { requestMemo } from "@/lib/schema/core/requestMemo";
import type {
  IManualService,
  ManualContent,
} from "@/lib/schema/services/interfaces";

export interface ManualServiceDeps {
  readonly loadManualWithMeta?: (
    locale: string,
  ) => Promise<CmsPayloadWithMeta<Partial<ManualCmsPayload> | null>>;
}

export class ManualService implements IManualService {
  private readonly loadManualWithMeta: NonNullable<
    ManualServiceDeps["loadManualWithMeta"]
  >;
  private readonly getManualMemoized: (locale: string) => Promise<ManualContent>;

  constructor(deps: ManualServiceDeps = {}) {
    this.loadManualWithMeta = deps.loadManualWithMeta ?? getManualCmsWithMeta;
    this.getManualMemoized = requestMemo(async (locale: string) => {
      const requestedLocale = normalizeCmsLocale(locale);
      const first = await this.loadManualWithMeta(requestedLocale);

      if (first.payload && (manualCmsPayloadToView(first.payload) || first.payload.h1?.trim())) {
        return this.fromPayload(first.payload, first.meta);
      }

      if (requestedLocale !== "en") {
        const fallback = await this.loadManualWithMeta("en");
        if (fallback.payload) {
          return this.fromPayload(fallback.payload, {
            requestedLocale,
            servedLocale: fallback.meta.servedLocale,
            publishedAt: fallback.meta.publishedAt,
            updatedAt: fallback.meta.updatedAt,
            isFallback: true,
          });
        }
      }

      return this.fromPayload(first.payload, first.meta);
    });
  }

  /**
   * Load the manual CMS row for `region` (once per request) and return H1, `updatedAt`, and
   * `servedLocale` (spec: TechArticle.headline, dateModified, inLanguage · S27 · N23).
   */
  async getManual(region: RegionCode | string = "global"): Promise<ManualContent> {
    const trimmed = (region || "global").trim().toLowerCase();
    const locale = trimmed === "global" || trimmed === "" ? "en" : normalizeCmsLocale(trimmed);
    return this.getManualMemoized(locale);
  }

  /**
   * Build `ManualContent` from an already-loaded `ManualCmsPayload` and storage metadata
   * (spec: TechArticle · S27 · N23).
   */
  fromPayload(
    payload: Partial<ManualCmsPayload> | null | undefined,
    meta: CmsLoadMeta = {
      requestedLocale: "en",
      servedLocale: "en",
      isFallback: false,
    },
  ): ManualContent {
    const h1 = resolveManualPageH1(payload, meta.servedLocale);
    return {
      h1,
      publishedAt: meta.publishedAt,
      updatedAt: meta.updatedAt,
      servedLocale: meta.servedLocale,
      isFallback: meta.isFallback,
      meta,
    };
  }
}
