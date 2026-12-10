/**
 * Public entry point of `@/lib/schema` (spec: A6.1).
 *
 * Pages and layouts import only from `@/lib/schema` (or render `<PageSchema input={...} />`),
 * never from internal node classes or validator internals.
 */
export { SchemaPlatform, getSchemaPlatform } from "@/lib/schema/pipeline/SchemaPlatform";
export { LanguageService } from "@/lib/schema/services/LanguageService";
export { isNoIndexRobots, isNonSelfCanonical } from "@/lib/schema/core/robots";
export {
  resolveBreadcrumbLabels,
  type BreadcrumbLabels,
} from "@/lib/schema/config/breadcrumbs";
export {
  ORGANIZATION_AUTHOR_SLUGS,
  isConfiguredOrganizationAuthorSlug,
} from "@/lib/schema/config/organization";
export {
  buildUniqueQuestionIdKeys,
  hashQuestionText,
  resolveQuestionIdKey,
  sanitizeQuestionIdKey,
} from "@/lib/schema/ids";
export type {
  AboutPageSchemaInput,
  ArticlePageSchemaInput,
  AuthorInputProfile,
  AuthorPageSchemaInput,
  CollectionPageSchemaInput,
  ContactPageSchemaInput,
  FaqHubPageSchemaInput,
  FeaturesPageSchemaInput,
  HomePageSchemaInput,
  InfoPageSchemaInput,
  PageBase,
  PageFaqInput,
  PageSchemaInput,
  PricingPageSchemaInput,
  TemplateDispatchKey,
  UserManualPageSchemaInput,
} from "@/lib/schema/templates/PageSchemaInput";
export type {
  ArticleVariant,
  JsonLd,
  JsonLdDocument,
  TemplateCategory,
  TemplateId,
} from "@/lib/schema/core/types";
export type { ArticleAuthor } from "@/lib/schema/nodes/level2-parts/ArticleNode";
export type {
  AuthorContent,
  AuthorEntityType,
  CollectionPostSummary,
  CurrencyContext,
  FeaturesContent,
  FeaturesSectionSummary,
  HtmlAttributes,
  ImageInput,
  PlanCatalogEntry,
  PricingDataWithSource,
  ResolvedFaq,
  ResolvedFaqItem,
  SchemaServices,
} from "@/lib/schema/services/interfaces";
