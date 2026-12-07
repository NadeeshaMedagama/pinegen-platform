/**
 * Public input union for `PageSchema` and `SchemaPlatform` (spec: A6.7 · Phase 4).
 *
 * Every template takes a `page: PageBase` shell plus template-specific content. Runtime validation
 * uses Zod `safeParse` so malformed inputs log through `SchemaLogger` and drop cleanly rather than
 * throwing in SSR render paths (A12).
 */
import { z } from "zod";
import type { RegionCode } from "@/config/regions";
import type { ArticleVariant, TemplateId } from "@/lib/schema/core/types";
import {
  articleAuthorInputSchema,
  type ArticleAuthorInput,
} from "@/lib/schema/nodes/level2-parts/ArticleNode";
import type {
  AuthorEntityType,
  CollectionPostSummary,
  CurrencyContext,
  FeaturesSectionSummary,
  ImageInput,
  PlanCatalogEntry,
  PricingDataWithSource,
  ResolvedFaq,
  ResolvedFaqItem,
} from "@/lib/schema/services/interfaces";

/** Common page metadata shared across all 11 templates (spec: A6.7 · Q4 · Q5). */
export interface PageBase {
  canonicalUrl: string;
  /** Optional actual page URL when verifying self-canonicalization (spec: Q4). */
  pageUrl?: string;
  title: string;
  description: string;
  region: RegionCode;
  servedLocale?: string;
  dateCreated?: string;
  dateModified?: string;
  ogImage?: ImageInput | null;
  /** Resolved robots directive from CMS, route metadata, or page code (spec: Q4). */
  robots?: unknown;
}

/** Optional or resolved FAQ payload passed to templates that may render an inline `#faq` block. */
export type PageFaqInput =
  | ResolvedFaq
  | {
      readonly items: readonly ResolvedFaqItem[];
      readonly ownsFaq?: boolean;
    };

/** Author profile accepted by `AuthorTemplate` (superset-compatible with `AuthorContent`). */
export interface AuthorInputProfile {
  readonly slug?: string;
  readonly type: AuthorEntityType;
  readonly name: string;
  readonly pageUrl?: string;
  readonly bio?: string;
  readonly image?: string;
  readonly sameAs?: readonly string[];
  readonly jobTitle?: string;
  readonly dateCreated?: string;
  readonly dateModified?: string;
}

export interface HomePageSchemaInput {
  template: "home";
  page: PageBase;
  currencyContext: CurrencyContext | null;
  pricing?: PricingDataWithSource;
  plans?: readonly PlanCatalogEntry[];
  featureList?: readonly string[];
  faq?: PageFaqInput;
}

export interface FeaturesPageSchemaInput {
  template: "features";
  page: PageBase;
  heading?: string;
  sections?: readonly FeaturesSectionSummary[];
  featureList?: readonly string[];
  breadcrumbLabel?: string;
}

export interface PricingPageSchemaInput {
  template: "pricing";
  page: PageBase;
  currencyContext: CurrencyContext | null;
  pricing?: PricingDataWithSource;
  plans?: readonly PlanCatalogEntry[];
  featureList?: readonly string[];
  faq?: PageFaqInput;
  breadcrumbLabel?: string;
}

export interface FaqHubPageSchemaInput {
  template: "faqHub";
  page: PageBase;
  faq: ResolvedFaq;
  breadcrumbLabel?: string;
}

export interface ContactPageSchemaInput {
  template: "contact";
  page: PageBase;
  faq?: PageFaqInput;
  breadcrumbLabel?: string;
}

export interface UserManualPageSchemaInput {
  template: "userManual";
  page: PageBase;
  headline: string;
  manualDescription?: string;
  datePublished?: string;
  image?: ImageInput | string | null;
  breadcrumbLabel?: string;
}

export interface AboutPageSchemaInput {
  template: "about";
  page: PageBase;
  breadcrumbLabel?: string;
}

export interface InfoPageSchemaInput {
  template: "info";
  page: PageBase;
  breadcrumbLabel?: string;
  faq?: PageFaqInput;
}

export interface CollectionPageSchemaInput {
  template: "collection";
  page: PageBase;
  categoryName?: string;
  posts: readonly CollectionPostSummary[];
  breadcrumbLabel?: string;
}

export interface ArticlePageSchemaInput {
  template: "article";
  variant: ArticleVariant;
  page: PageBase;
  headline: string;
  articleDescription?: string;
  image?: ImageInput | string | null;
  datePublished?: string;
  dateModified?: string;
  author: ArticleAuthorInput;
  categoryName?: string;
  categoryUrl?: string;
  articleSection?: string;
  faq?: PageFaqInput;
}

export interface AuthorPageSchemaInput {
  template: "author";
  page: PageBase;
  author: AuthorInputProfile;
  posts?: readonly CollectionPostSummary[];
}

export type PageSchemaInput =
  | HomePageSchemaInput
  | FeaturesPageSchemaInput
  | PricingPageSchemaInput
  | FaqHubPageSchemaInput
  | ContactPageSchemaInput
  | UserManualPageSchemaInput
  | AboutPageSchemaInput
  | InfoPageSchemaInput
  | CollectionPageSchemaInput
  | ArticlePageSchemaInput
  | AuthorPageSchemaInput;

export type TemplateDispatchKey = TemplateId | `article:${ArticleVariant}`;

export const REGION_CODES: readonly RegionCode[] = [
  "global",
  "us",
  "uk",
  "au",
  "sg",
  "ar",
  "tr",
  "ca",
  "sa",
  "ae",
  "za",
  "ph",
  "th",
  "pl",
  "nl",
  "fr",
];

const regionCodeSchema = z.enum([
  "global",
  "us",
  "uk",
  "au",
  "sg",
  "ar",
  "tr",
  "ca",
  "sa",
  "ae",
  "za",
  "ph",
  "th",
  "pl",
  "nl",
  "fr",
]);

const imageObjectSchema = z.object({
  url: z.string().min(1),
  width: z.number().positive().optional(),
  height: z.number().positive().optional(),
});

export const pageBaseSchema = z.object({
  canonicalUrl: z.string().min(1),
  pageUrl: z.string().optional(),
  title: z.string().min(1),
  description: z.string(),
  region: regionCodeSchema,
  servedLocale: z.string().optional(),
  dateCreated: z.string().optional(),
  dateModified: z.string().optional(),
  ogImage: imageObjectSchema.nullish(),
  robots: z.unknown().optional(),
});

const faqSetSchema = z.enum(["home", "pricing", "contact", "hub", "referral", "post"]);

const faqItemSchema = z.object({
  id: z.union([z.string(), z.number()]).optional(),
  question: z.string(),
  answer: z.string(),
});

const resolvedFaqSchema = z.object({
  set: faqSetSchema,
  items: z.array(faqItemSchema),
  servedLocale: z.string(),
  ownsFaq: z.boolean(),
  reason: z.string().optional(),
});

const optionalFaqInputSchema = z.union([
  resolvedFaqSchema,
  z.object({
    items: z.array(faqItemSchema),
    ownsFaq: z.boolean().optional(),
  }),
]);

const currencyContextSchema = z.object({
  currency: z.string().min(1),
  currencySymbol: z.string().min(1),
  exchangeRate: z.number().positive(),
  disclaimer: z.string(),
  rateSource: z.enum(["peg", "live", "static"]).optional(),
});

const pricingDataSchema = z.object({
  proMonthly: z.number(),
  proYearly: z.number(),
  businessMonthly: z.number(),
  businessYearly: z.number(),
  enterpriseMonthly: z.number(),
  enterpriseYearly: z.number(),
  lastUpdated: z.string().optional(),
  source: z.enum(["live", "fallback"]),
});

const planCatalogEntrySchema = z.object({
  id: z.enum(["hobby", "pro", "business", "enterprise"]),
  rank: z.number(),
  title: z.string().min(1),
});

const featureSectionSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().optional(),
});

const collectionPostSchema = z.object({
  title: z.string().min(1),
  url: z.string().min(1),
});

const authorProfileSchema = z.object({
  slug: z.string().optional(),
  type: z.enum(["Person", "Organization"]),
  name: z.string().min(1),
  pageUrl: z.string().optional(),
  bio: z.string().optional(),
  image: z.string().optional(),
  sameAs: z.array(z.string()).optional(),
  jobTitle: z.string().optional(),
  dateCreated: z.string().optional(),
  dateModified: z.string().optional(),
});

export const templateInputSchemas = {
  home: z.object({
    template: z.literal("home"),
    page: pageBaseSchema,
    currencyContext: currencyContextSchema.nullable(),
    pricing: pricingDataSchema.optional(),
    plans: z.array(planCatalogEntrySchema).optional(),
    featureList: z.array(z.string()).optional(),
    faq: optionalFaqInputSchema.optional(),
  }),
  features: z.object({
    template: z.literal("features"),
    page: pageBaseSchema,
    heading: z.string().optional(),
    sections: z.array(featureSectionSchema).optional(),
    featureList: z.array(z.string()).optional(),
    breadcrumbLabel: z.string().optional(),
  }),
  pricing: z.object({
    template: z.literal("pricing"),
    page: pageBaseSchema,
    currencyContext: currencyContextSchema.nullable(),
    pricing: pricingDataSchema.optional(),
    plans: z.array(planCatalogEntrySchema).optional(),
    featureList: z.array(z.string()).optional(),
    faq: optionalFaqInputSchema.optional(),
    breadcrumbLabel: z.string().optional(),
  }),
  faqHub: z.object({
    template: z.literal("faqHub"),
    page: pageBaseSchema,
    faq: resolvedFaqSchema,
    breadcrumbLabel: z.string().optional(),
  }),
  contact: z.object({
    template: z.literal("contact"),
    page: pageBaseSchema,
    faq: optionalFaqInputSchema.optional(),
    breadcrumbLabel: z.string().optional(),
  }),
  userManual: z.object({
    template: z.literal("userManual"),
    page: pageBaseSchema,
    headline: z.string().min(1),
    manualDescription: z.string().optional(),
    datePublished: z.string().optional(),
    image: z.union([imageObjectSchema, z.string(), z.null()]).optional(),
    breadcrumbLabel: z.string().optional(),
  }),
  about: z.object({
    template: z.literal("about"),
    page: pageBaseSchema,
    breadcrumbLabel: z.string().optional(),
  }),
  info: z.object({
    template: z.literal("info"),
    page: pageBaseSchema,
    breadcrumbLabel: z.string().optional(),
    faq: optionalFaqInputSchema.optional(),
  }),
  collection: z.object({
    template: z.literal("collection"),
    page: pageBaseSchema,
    categoryName: z.string().optional(),
    posts: z.array(collectionPostSchema),
    breadcrumbLabel: z.string().optional(),
  }),
  article: z.object({
    template: z.literal("article"),
    variant: z.enum(["blogPost", "guide"]),
    page: pageBaseSchema,
    headline: z.string().min(1),
    articleDescription: z.string().optional(),
    image: z.union([imageObjectSchema, z.string(), z.null()]).optional(),
    datePublished: z.string().optional(),
    dateModified: z.string().optional(),
    author: articleAuthorInputSchema,
    categoryName: z.string().optional(),
    categoryUrl: z.string().optional(),
    articleSection: z.string().optional(),
    faq: optionalFaqInputSchema.optional(),
  }),
  author: z.object({
    template: z.literal("author"),
    page: pageBaseSchema,
    author: authorProfileSchema,
    posts: z.array(collectionPostSchema).optional(),
  }),
} as const;

export type TemplateInputParseResult<TInput> =
  | { readonly success: true; readonly data: TInput }
  | { readonly success: false; readonly issues: readonly string[] };

/** Validate raw input with the schema for `templateId` using Zod `safeParse` only (spec: A12). */
export function parseTemplateInput<TInput extends PageSchemaInput>(
  templateId: TemplateId,
  rawInput: unknown,
): TemplateInputParseResult<TInput> {
  const schema = templateInputSchemas[templateId] as z.ZodType;
  const parsed = schema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      issues: parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`),
    };
  }
  return {
    success: true,
    data: parsed.data as TInput,
  };
}
