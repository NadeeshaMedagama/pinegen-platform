/**
 * FeaturesService: resolves visible features sections (`isVisible !== false`) in page order, each
 * section's first-sentence summary, and the shared page H1 (`resolveFeaturesPageH1`) (spec: A6.5 · D10 · N2 · N23).
 */
import type { RegionCode } from "@/config/regions";
import {
  normalizeCmsLocale,
  type CmsLoadMeta,
  type CmsPayloadWithMeta,
} from "@/lib/cms/cms-loader-meta";
import { getFeaturesCmsWithMeta } from "@/lib/cms/load-features";
import { cmsArrayFromKeyedMap } from "@/lib/cms/normalize-cms-payload";
import { resolveFeaturesPageH1 } from "@/lib/cms/page-headings";
import type {
  FeaturesCmsPayload,
  FeaturesSectionItem,
} from "@/lib/cms/types";
import { toPlainText } from "@/lib/schema/core/plainText";
import { requestMemo } from "@/lib/schema/core/requestMemo";
import type {
  FeaturesContent,
  FeaturesSectionSummary,
  IFeaturesService,
} from "@/lib/schema/services/interfaces";

export interface FeaturesServiceDeps {
  readonly loadFeaturesWithMeta?: (
    locale: string,
  ) => Promise<CmsPayloadWithMeta<Partial<FeaturesCmsPayload> | null>>;
}

function extractFirstSentence(raw: string | undefined): string | undefined {
  if (typeof raw !== "string" || raw.trim() === "") return undefined;
  const plain = toPlainText(raw);
  if (!plain) return undefined;
  const match = /^([\s\S]*?[.!?])(?=\s|$)/.exec(plain);
  return (match ? match[1] : plain).trim() || undefined;
}

function resolveSectionDescription(
  section: FeaturesSectionItem,
): string | undefined {
  const candidates = [
    section.body,
    section.whatIsIt?.body?.[0],
    section.subtitle,
  ];
  for (const candidate of candidates) {
    const sentence = extractFirstSentence(candidate);
    if (sentence) return sentence;
  }
  return undefined;
}

export class FeaturesService implements IFeaturesService {
  private readonly loadFeaturesWithMeta: NonNullable<
    FeaturesServiceDeps["loadFeaturesWithMeta"]
  >;
  private readonly getFeaturesMemoized: (locale: string) => Promise<FeaturesContent>;

  constructor(deps: FeaturesServiceDeps = {}) {
    this.loadFeaturesWithMeta = deps.loadFeaturesWithMeta ?? getFeaturesCmsWithMeta;
    this.getFeaturesMemoized = requestMemo(async (locale: string) => {
      const { payload, meta } = await this.loadFeaturesWithMeta(locale);
      return this.fromPayload(payload, meta);
    });
  }

  /**
   * Load the features CMS row for `region` (once per request) and return visible sections in
   * page order plus the shared H1 and CMS metadata (spec: SoftwareApplication.featureList · ItemList · D10 · N2).
   */
  async getFeatures(region: RegionCode | string = "global"): Promise<FeaturesContent> {
    const trimmed = (region || "global").trim().toLowerCase();
    const locale = trimmed === "global" || trimmed === "" ? "en" : normalizeCmsLocale(trimmed);
    return this.getFeaturesMemoized(locale);
  }

  /**
   * Convert an already-loaded `FeaturesCmsPayload` into `FeaturesContent` without triggering a second
   * CMS fetch (spec: D10 · N2 · A7 ItemList of features).
   */
  fromPayload(
    payload: Partial<FeaturesCmsPayload> | null | undefined,
    meta: CmsLoadMeta = {
      requestedLocale: "en",
      servedLocale: "en",
      isFallback: false,
    },
  ): FeaturesContent {
    const rawSections = cmsArrayFromKeyedMap<FeaturesSectionItem>(payload?.sections);
    const sections: FeaturesSectionSummary[] = [];

    for (const section of rawSections) {
      if (!section || section.isVisible === false) continue;
      const id = section.id?.trim();
      const title = toPlainText(section.title ?? "");
      if (!id || !title) continue;

      const description = resolveSectionDescription(section);
      sections.push({
        id,
        title,
        ...(description ? { description } : {}),
      });
    }

    return {
      h1: resolveFeaturesPageH1(payload),
      sections,
      featureList: sections.map((section) => section.title),
      meta,
    };
  }
}
