/**
 * Hermetic fake service suite for Phase 3–9 schema tests (spec: A6.5 · DECISIONS P0-5 · Phase 3 step 5).
 * Never touches the network, Supabase, Strapi, or environment variables, and uses fake Business prices.
 */
import type { ResourceBlogPost } from "@/app/lib/resourcePosts";
import type { CmsPayloadWithMeta } from "@/lib/cms/cms-loader-meta";
import type {
  ContactCmsPayload,
  FeaturesCmsPayload,
  HomeCmsPayload,
  ManualCmsPayload,
  PricingCmsPayload,
} from "@/lib/cms/types";
import type { FAQData } from "@/lib/faq/types";
import {
  PEGGED_EXCHANGE_RATES,
  STATIC_BUILD_EXCHANGE_RATES,
} from "@/lib/currency/rates.server";
import {
  createInMemoryLogger,
  type InMemorySchemaLogger,
} from "@/lib/schema/core/logger";
import { SchemaIds } from "@/lib/schema/ids";
import { GraphLinker } from "@/lib/schema/pipeline/GraphLinker";
import { SchemaValidator } from "@/lib/schema/pipeline/SchemaValidator";
import { AuthorService } from "@/lib/schema/services/AuthorService";
import { CanonicalUrlService } from "@/lib/schema/services/CanonicalUrlService";
import { ContentService } from "@/lib/schema/services/ContentService";
import { CurrencyContextService } from "@/lib/schema/services/CurrencyContextService";
import { FaqService } from "@/lib/schema/services/FaqService";
import { FeaturesService } from "@/lib/schema/services/FeaturesService";
import { ImageService } from "@/lib/schema/services/ImageService";
import type {
  IExchangeRateService,
  PricingDataWithSource,
  ResolvedExchangeRate,
  SchemaServices,
} from "@/lib/schema/services/interfaces";
import { LanguageService } from "@/lib/schema/services/LanguageService";
import { ManualService } from "@/lib/schema/services/ManualService";
import { PlanCatalogService } from "@/lib/schema/services/PlanCatalogService";
import { PriceCalculator } from "@/lib/schema/services/PriceCalculator";
import { PricingDataService } from "@/lib/schema/services/PricingDataService";
import { TEST_ORIGIN } from "@/lib/schema/testing/createTestContext";

export const DEFAULT_FAKE_STRAPI_URL = "https://cms.example.test";

/** Default live USD prices for tests (fake Business prices `120 / 1200`, spec A8). */
export const DEFAULT_FAKE_LIVE_PRICING: PricingDataWithSource = {
  proMonthly: 39,
  proYearly: 375,
  businessMonthly: 120,
  businessYearly: 1200,
  enterpriseMonthly: 999,
  enterpriseYearly: 9990,
  source: "live",
  lastUpdated: "2026-11-19T00:00:00.000Z",
};

const DEFAULT_FAKE_RATES: Readonly<Record<string, ResolvedExchangeRate>> = {
  USD: { currency: "USD", rate: 1, source: "peg" },
  AED: { currency: "AED", rate: PEGGED_EXCHANGE_RATES.AED, source: "peg" },
  SAR: { currency: "SAR", rate: PEGGED_EXCHANGE_RATES.SAR, source: "peg" },
  ...Object.fromEntries(
    Object.entries(STATIC_BUILD_EXCHANGE_RATES)
      .filter(([code]) => code !== "AED" && code !== "SAR")
      .map(([code, rate]) => [
        code,
        { currency: code, rate, source: "live" as const, rateDate: "2026-11-19" },
      ]),
  ),
};

export interface FakeServicesOptions {
  readonly siteOrigin?: string;
  readonly strapiBaseUrl?: string;
  readonly logger?: InMemorySchemaLogger;
  readonly pricing?: PricingDataWithSource;
  readonly rates?: Readonly<Record<string, ResolvedExchangeRate | null>>;
  readonly homeCms?: Readonly<Record<string, CmsPayloadWithMeta<Partial<HomeCmsPayload> | null>>>;
  readonly pricingCms?: Readonly<Record<string, CmsPayloadWithMeta<Partial<PricingCmsPayload> | null>>>;
  readonly contactCms?: Readonly<Record<string, CmsPayloadWithMeta<Partial<ContactCmsPayload> | null>>>;
  readonly faqHub?: Readonly<Record<string, CmsPayloadWithMeta<FAQData | null>>>;
  readonly featuresCms?: Readonly<Record<string, CmsPayloadWithMeta<Partial<FeaturesCmsPayload> | null>>>;
  readonly manualCms?: Readonly<Record<string, CmsPayloadWithMeta<Partial<ManualCmsPayload> | null>>>;
  readonly posts?: readonly ResourceBlogPost[];
  readonly guidesBySection?: Readonly<Record<string, unknown>>;
  readonly authors?: readonly Record<string, unknown>[];
  readonly overrides?: Partial<SchemaServices>;
}

export interface FakeSchemaServices extends SchemaServices {
  readonly logger: InMemorySchemaLogger;
}

function emptyCmsResult<T>(requestedLocale: string): CmsPayloadWithMeta<T | null> {
  return {
    payload: null,
    meta: {
      requestedLocale,
      servedLocale: requestedLocale === "global" ? "en" : requestedLocale,
      isFallback: false,
    },
  };
}

function lookupCmsMap<T>(
  map: Readonly<Record<string, CmsPayloadWithMeta<T | null>>> | undefined,
  locale: string,
): CmsPayloadWithMeta<T | null> {
  const key = (locale || "en").trim().toLowerCase();
  if (map?.[key]) return map[key];
  if (key !== "en" && map?.en) {
    return {
      payload: map.en.payload,
      meta: {
        requestedLocale: key,
        servedLocale: map.en.meta.servedLocale,
        updatedAt: map.en.meta.updatedAt,
        isFallback: true,
      },
    };
  }
  return emptyCmsResult<T>(key);
}

/**
 * Create a complete, hermetic fake `SchemaServices` container for unit and template tests.
 * Defaults can be overridden per domain (CMS rows, exchange rates, pricing, Strapi records).
 */
export function createFakeServices(
  options: FakeServicesOptions = {},
): FakeSchemaServices {
  const siteOrigin = options.siteOrigin ?? TEST_ORIGIN;
  const strapiBaseUrl = options.strapiBaseUrl ?? DEFAULT_FAKE_STRAPI_URL;
  const logger = options.logger ?? createInMemoryLogger();
  const ids = options.overrides?.ids ?? new SchemaIds(siteOrigin);

  const canonicalUrl =
    options.overrides?.canonicalUrl ??
    new CanonicalUrlService({ siteOrigin, logger });
  const language = options.overrides?.language ?? new LanguageService();
  const image =
    options.overrides?.image ??
    new ImageService({ ids, logger, strapiBaseUrl });

  const pricing = options.pricing ?? DEFAULT_FAKE_LIVE_PRICING;
  const pricingData =
    options.overrides?.pricingData ??
    new PricingDataService(async () => pricing);

  const planCatalog =
    options.overrides?.planCatalog ??
    new PlanCatalogService({
      loadHomeCms: async (loc) => lookupCmsMap(options.homeCms, loc).payload,
      loadPricingCms: async (loc) => lookupCmsMap(options.pricingCms, loc).payload,
    });

  const rateTable = options.rates ?? {};
  const exchangeRate: IExchangeRateService =
    options.overrides?.exchangeRate ?? {
      async getRate(currency: string): Promise<ResolvedExchangeRate | null> {
        const code = (currency || "").trim().toUpperCase();
        if (code in rateTable) return rateTable[code];
        return DEFAULT_FAKE_RATES[code] ?? null;
      },
    };

  const currencyContext =
    options.overrides?.currencyContext ??
    new CurrencyContextService(exchangeRate);
  const priceCalculator =
    options.overrides?.priceCalculator ?? new PriceCalculator();

  const faq =
    options.overrides?.faq ??
    new FaqService({
      loadHomeWithMeta: async (loc) => lookupCmsMap(options.homeCms, loc),
      loadPricingWithMeta: async (loc) => lookupCmsMap(options.pricingCms, loc),
      loadContactWithMeta: async (loc) => lookupCmsMap(options.contactCms, loc),
      loadHubWithMeta: async (loc) => lookupCmsMap(options.faqHub, loc),
    });

  const features =
    options.overrides?.features ??
    new FeaturesService({
      loadFeaturesWithMeta: async (loc) => lookupCmsMap(options.featuresCms, loc),
    });

  const manual =
    options.overrides?.manual ??
    new ManualService({
      loadManualWithMeta: async (loc) => lookupCmsMap(options.manualCms, loc),
    });

  const authorList = options.authors ?? [];
  const author =
    options.overrides?.author ??
    new AuthorService({
      ids,
      logger,
      imageService: image,
      strapiBaseUrl,
      fetchAuthorBySlugFn: async (_base, slug) => {
        const lower = slug.trim().toLowerCase();
        return (
          authorList.find((record) => {
            const inner =
              record.attributes && typeof record.attributes === "object"
                ? (record.attributes as Record<string, unknown>)
                : record;
            return String(inner.slug ?? "").trim().toLowerCase() === lower;
          }) ?? null
        );
      },
      fetchAllAuthorsForSiteMapFn: async () => authorList,
    });

  const content =
    options.overrides?.content ??
    new ContentService({
      ids,
      logger,
      imageService: image,
      authorService: author,
      faqService: faq,
      strapiBaseUrl,
      fetchAllResourcePostsFn: async () => [...(options.posts ?? [])],
      fetchGuideBySectionFn: async (sectionId) =>
        options.guidesBySection?.[sectionId] ?? null,
    });

  const linker = options.overrides?.linker ?? new GraphLinker(logger);
  const validator =
    options.overrides?.validator ?? new SchemaValidator(logger, ids);

  return {
    ids,
    logger,
    canonicalUrl,
    language,
    image,
    pricingData,
    planCatalog,
    exchangeRate,
    currencyContext,
    priceCalculator,
    faq,
    features,
    manual,
    content,
    author,
    linker,
    validator,
  };
}
