/**
 * Service interfaces for the schema platform (spec: A6.5 Services).
 * Every data source sits behind an interface so templates and tests can inject fakes without touching the network,
 * environment variables or databases.
 */
import type { PricingCurrencyContext } from "@/app/components/pricing/pricingCurrencyContext";
import type { LearnInDepthSectionConfig } from "@/app/lib/LearnInDepth";
import type { ResourceBlogPost } from "@/app/lib/resourcePosts";
import type { ResourceSectionId } from "@/app/lib/resourceSections";
import type { PricingPlanId } from "@/app/lib/centralizedPricingPlans";
import type { RegionCode } from "@/config/regions";
import type { CmsLoadMeta } from "@/lib/cms/cms-loader-meta";
import type {
  FeaturesCmsPayload,
  ManualCmsPayload,
  PricingPlanCmsOverride,
} from "@/lib/cms/types";
import type {
  ExchangeRateSource,
  ResolvedExchangeRate,
} from "@/lib/currency/rates.server";
import type { FAQData } from "@/lib/faq/types";
import type { PricingData, PricingDataSource } from "@/lib/pricing.service";
import type {
  PlanCardPriceNumbers,
  UsdTierPrices,
} from "@/lib/pricing/cardPrices";
import type { SchemaLogger } from "@/lib/schema/core/logger";
import type { NodeContext } from "@/lib/schema/core/SchemaNode";
import type { ArticleVariant, TemplateId } from "@/lib/schema/core/types";
import type { SchemaIds } from "@/lib/schema/ids";
import type { ImageObjectInput } from "@/lib/schema/nodes/inline/ImageObjectValue";
import type { ArticleAuthorInput } from "@/lib/schema/nodes/level2-parts/ArticleNode";
import type {
  AggregateOfferInput,
  AggregateOfferNode,
} from "@/lib/schema/nodes/level3-children/AggregateOfferNode";
import type { GraphLinker } from "@/lib/schema/pipeline/GraphLinker";
import type { SchemaValidator } from "@/lib/schema/pipeline/SchemaValidator";

export type {
  CmsLoadMeta,
  ExchangeRateSource,
  ImageObjectInput,
  PricingData,
  PricingDataSource,
  PlanCardPriceNumbers,
  ResolvedExchangeRate,
  UsdTierPrices,
};

/** USD prices from `/tier-plan` with an explicit source flag (spec: A6.5 · A8 · N19). */
export interface PricingDataWithSource extends PricingData {
  readonly source: PricingDataSource;
}

/** spec: A6.5 PricingDataService */
export interface IPricingDataService {
  getPricing(): Promise<PricingDataWithSource>;
}

/** One plan on sale, in rank order, with its resolved card title for the region (spec: A6.5 · A8). */
export interface PlanCatalogEntry {
  readonly id: PricingPlanId;
  readonly rank: number;
  readonly title: string;
}

/** CMS `planOverrides` can be an array or a keyed map (`{ "0": {...} }` or `{ "pro": {...} }`). */
export type PlanOverridesInput =
  | readonly PricingPlanCmsOverride[]
  | Readonly<Record<string, unknown>>
  | null;

export interface PlanCatalogOptions {
  readonly pricingPlanOverrides?: PlanOverridesInput;
  readonly homePlanOverrides?: PlanOverridesInput;
}

/** spec: A6.5 PlanCatalogService */
export interface IPlanCatalogService {
  /** Resolve the plans on sale and their titles using provided CMS overrides (or message defaults). */
  resolveAvailablePlans(
    region: RegionCode | string,
    options?: PlanCatalogOptions,
  ): readonly PlanCatalogEntry[];

  /** Load CMS plan overrides when not passed in `options`, then return the plans on sale in rank order. */
  getAvailablePlans(
    region: RegionCode | string,
    options?: PlanCatalogOptions,
  ): Promise<readonly PlanCatalogEntry[]>;
}

/** spec: A6.5 ExchangeRateService */
export interface IExchangeRateService {
  getRate(currency: string): Promise<ResolvedExchangeRate | null>;
}

/** The page's currency context: currency, symbol, exchangeRate, disclaimer and rateSource (spec: A6.5 · A8). */
export type CurrencyContext = PricingCurrencyContext;

/** spec: A6.5 CurrencyContextService */
export interface ICurrencyContextService {
  forRegion(region: RegionCode | string): Promise<CurrencyContext | null>;
}

export interface BuildOffersParams {
  readonly region: RegionCode;
  readonly pricing: PricingDataWithSource;
  readonly plans: readonly PlanCatalogEntry[];
  readonly currencyContext: CurrencyContext | null;
  readonly nodeContext: NodeContext;
}

/** spec: A6.5 PriceCalculator */
export interface IPriceCalculator {
  /** Convert a single plan's USD monthly and yearly amounts at the given rate (1 for USD). */
  forPlan(
    planId: PricingPlanId,
    pricing: UsdTierPrices,
    exchangeRate?: number | null,
  ): PlanCardPriceNumbers;

  /** Convert all tier prices for the UI price cards. */
  displayPricing<T extends UsdTierPrices>(
    pricing: T,
    currencyContext?: { readonly exchangeRate: number } | null,
  ): T;

  /**
   * Build the AggregateOffer input for a Home or Pricing page (spec: A7 · A8 · D6 · D14 · N19).
   * Returns `null` and logs a warning if `pricing.source === "fallback"`.
   */
  buildOffersInput(params: BuildOffersParams): AggregateOfferInput | null;

  /**
   * Build the AggregateOfferNode for a Home or Pricing page (spec: A7 · A8 · D6 · D14 · N19).
   * Returns `null` and logs a warning if `pricing.source === "fallback"`.
   */
  buildAggregateOfferNode(params: BuildOffersParams): AggregateOfferNode | null;
}

// ─── Phase 3 service interfaces ───────────────────────────────────────────────

/** `<html lang dir>` pair returned by `LanguageService.htmlAttributes(pathname)` (spec: A9). */
export interface HtmlAttributes {
  readonly lang: string;
  readonly dir: "ltr" | "rtl";
}

/** spec: A6.5 LanguageService · A9 · D5 · N23 */
export interface ILanguageService {
  contentLanguage(
    region: RegionCode | string,
    template: TemplateId,
    servedLocale?: string,
  ): string;
  htmlAttributes(pathname: string): HtmlAttributes;
  hreflangFor(region: RegionCode): string;
}

/** spec: A6.5 CanonicalUrlService · S2 · R1 */
export interface ICanonicalUrlService {
  build(region: RegionCode, globalPath: string): string;
  validate(
    canonicalUrl: string,
    context?: { readonly template?: TemplateId | string },
  ): string | null;
}

/** Accepted `ogImage` input shape on `PageBase` (spec: A6.7 · E4). */
export interface ImageInput {
  readonly url: string;
  readonly width?: number;
  readonly height?: number;
}

/** spec: A6.5 ImageService · S8 · D7 · E4 */
export interface IImageService {
  ogImage(override?: ImageInput | string | null): ImageObjectInput;
  logo(): ImageObjectInput;
  screenshot(): ImageObjectInput;
  toAbsoluteStrapiMediaUrl(
    media: unknown,
    context?: {
      readonly template?: TemplateId | string;
      readonly canonicalUrl?: string;
    },
  ): string | null;
  extractPostCoverImage?(
    attributes: unknown,
    context?: {
      readonly template?: TemplateId | string;
      readonly canonicalUrl?: string;
    },
  ): ImageInput | null;
  extractPostCoverUrl(
    attributes: unknown,
    context?: {
      readonly template?: TemplateId | string;
      readonly canonicalUrl?: string;
    },
  ): string | null;
}

export type FaqSetName =
  | "home"
  | "pricing"
  | "contact"
  | "hub"
  | "referral"
  | "post";

export interface RawFaqInputItem {
  readonly id?: unknown;
  readonly documentId?: unknown;
  readonly question?: unknown;
  readonly Question?: unknown;
  readonly answer?: unknown;
  readonly Answer?: unknown;
  readonly isVisible?: unknown;
}

export interface ResolvedFaqItem {
  /** Optional CMS/Strapi question identifier used to build `{canonical}#faq-question-{id}` (spec: v8 · Q5). */
  readonly id?: string;
  readonly question: string;
  /** Plain text stripped through `toPlainText` (spec: Answer.text · S25). */
  readonly answer: string;
  /** Unstripped text preserved for UI renderers that parse Markdown/HTML. */
  readonly rawAnswer?: string;
}

export interface ResolvedFaq {
  readonly set: FaqSetName;
  readonly items: readonly ResolvedFaqItem[];
  readonly servedLocale: string;
  readonly ownsFaq: boolean;
  /** Initial active category slug rendered at load on the FAQ hub (spec: S1). */
  readonly initialCategorySlug?: string;
  /** Full grouped data for the FAQ hub page UI when resolved from `hub`. */
  readonly hubData?: FAQData | null;
}

export interface ResolveFaqParams {
  readonly set: FaqSetName;
  readonly region?: RegionCode | string;
  /** Optional pre-loaded CMS/Strapi items (avoids duplicate fetches when already loaded by caller). */
  readonly rawItems?:
    | readonly RawFaqInputItem[]
    | Readonly<Record<string, unknown>>
    | null;
  readonly servedLocale?: string;
  /** Optional pre-loaded FAQ hub data. */
  readonly hubData?: FAQData | null;
}

/** spec: A6.5 FaqService · A6.7 · D3 · S1 · S13 · S23 · S25 */
export interface IFaqService {
  resolve(params: ResolveFaqParams): Promise<ResolvedFaq>;
  normalizeItems(rawItems: readonly RawFaqInputItem[]): readonly ResolvedFaqItem[];
}

export interface FeaturesSectionSummary {
  readonly id: string;
  readonly title: string;
  readonly description?: string;
}

export interface FeaturesContent {
  readonly h1: string;
  readonly sections: readonly FeaturesSectionSummary[];
  readonly featureList: readonly string[];
  readonly meta: CmsLoadMeta;
}

/** spec: A6.5 FeaturesService · D10 · N2 */
export interface IFeaturesService {
  getFeatures(region?: RegionCode | string): Promise<FeaturesContent>;
  fromPayload(
    payload: Partial<FeaturesCmsPayload> | null | undefined,
    meta?: CmsLoadMeta,
  ): FeaturesContent;
}

export interface ManualContent {
  readonly h1: string;
  readonly publishedAt?: string;
  readonly updatedAt?: string;
  readonly servedLocale: string;
  readonly isFallback: boolean;
  readonly meta: CmsLoadMeta;
}

/** spec: A6.5 ManualService · S27 · N23 */
export interface IManualService {
  getManual(region?: RegionCode | string): Promise<ManualContent>;
  fromPayload(
    payload: Partial<ManualCmsPayload> | null | undefined,
    meta?: CmsLoadMeta,
  ): ManualContent;
}

export interface CollectionPostSummary {
  readonly title: string;
  readonly url: string;
}

export interface CollectionTrail {
  readonly categoryId?: ResourceSectionId;
  readonly categoryTitle?: string;
  readonly categoryUrl?: string;
}

export interface ResourceCategoryInfo {
  readonly id: ResourceSectionId;
  readonly title: string;
  readonly description: string;
  readonly metaTitle: string;
  readonly metaDescription: string;
  readonly canonicalUrl: string;
}

export interface ArticleContent {
  readonly variant: ArticleVariant;
  readonly headline: string;
  readonly description?: string;
  readonly image?: string;
  readonly imageWidth?: number;
  readonly imageHeight?: number;
  readonly datePublished?: string;
  readonly dateModified?: string;
  readonly author: ArticleAuthorInput;
  readonly categoryId?: ResourceSectionId;
  readonly categoryPageUrl?: string;
  readonly articleSection?: string;
  readonly faqItems?: readonly ResolvedFaqItem[];
}

/** spec: A6.5 ContentService · S7 · S8 · R3 · D16 · E3 · N15 */
export interface IContentService {
  listPosts(): Promise<readonly ResourceBlogPost[]>;
  filterCollectionPosts(options: {
    readonly posts: readonly ResourceBlogPost[];
    readonly categoryIdOrTitle?: string;
    readonly searchQuery?: string;
    readonly limit?: number;
  }): readonly CollectionPostSummary[];
  resolveCategory(idOrTitle: string): ResourceCategoryInfo | null;
  getGuideBySection(sectionId: string): Promise<{
    readonly section: LearnInDepthSectionConfig | null;
    readonly article: ArticleContent | null;
  }>;
  toBlogPostContent(
    post: ResourceBlogPost,
    options?: {
      readonly categoryId?: ResourceSectionId;
      readonly author?: ArticleAuthorInput;
    },
  ): Promise<ArticleContent | null>;
  toGuideArticleContent(
    section: LearnInDepthSectionConfig,
    rawEntry: unknown,
    options?: { readonly author?: ArticleAuthorInput },
  ): Promise<ArticleContent | null>;
}

export type AuthorEntityType = "Person" | "Organization";

export interface AuthorContent {
  readonly slug: string;
  readonly name: string;
  readonly pageUrl: string;
  readonly bio?: string;
  readonly type: AuthorEntityType;
  /** D8 fields — present only when Strapi carries them. */
  readonly image?: string;
  readonly sameAs?: readonly string[];
  readonly jobTitle?: string;
  /** Strapi author record timestamps for `ProfilePage.dateCreated` / `dateModified` (spec: v8 · Q5). */
  readonly dateCreated?: string;
  readonly dateModified?: string;
}

/** spec: A6.5 AuthorService · D8 · D15 · S21 · N29 */
export interface IAuthorService {
  getBySlug(slug: string): Promise<AuthorContent | null>;
  listForSitemap(): Promise<readonly AuthorContent[]>;
  normalizeRecord(raw: unknown): AuthorContent | null;
  resolveForPost(attributes: unknown): Promise<ArticleAuthorInput>;
  resolveExistingRecordSlugs(): Promise<ReadonlySet<string>>;
}

/** Complete service container supplied to every page template (spec: A6.5). */
export interface SchemaServices {
  readonly ids: SchemaIds;
  readonly logger: SchemaLogger;
  readonly canonicalUrl: ICanonicalUrlService;
  readonly language: ILanguageService;
  readonly image: IImageService;
  readonly pricingData: IPricingDataService;
  readonly planCatalog: IPlanCatalogService;
  readonly exchangeRate: IExchangeRateService;
  readonly currencyContext: ICurrencyContextService;
  readonly priceCalculator: IPriceCalculator;
  readonly faq: IFaqService;
  readonly features: IFeaturesService;
  readonly manual: IManualService;
  readonly content: IContentService;
  readonly author: IAuthorService;
  readonly linker: GraphLinker;
  readonly validator: SchemaValidator;
}
