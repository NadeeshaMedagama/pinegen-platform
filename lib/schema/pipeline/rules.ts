/** The rules the SchemaValidator checks a graph against (spec: A6.4 table, A10 runtime column). */

/** What a template may print: its allowed L1 and L2 types and whether it may carry the product and its offers. */
export interface TemplateRules {
  readonly kind: "page";
  readonly templateId: string;
  /** The page's canonical URL: every page-specific @id starts with it. */
  readonly canonicalUrl: string;
  /** Allowed @type of the L1 page node, for example ["WebPage"] or ["FAQPage", "WebPage"]. */
  readonly pageTypes: readonly string[];
  /** Allowed @type of the other top-level nodes (L2), for example ["BreadcrumbList", "FAQPage"]. */
  readonly partTypes: readonly string[];
  /** Home, Features and Pricing only (D2). */
  readonly allowsProduct: boolean;
  /** Home and Pricing only: the product's AggregateOffer (D6). */
  readonly allowsOffers: boolean;
}

/** The root layout script: exactly one Organization and one WebSite, nothing else. */
export interface SiteRules {
  readonly kind: "site";
}

export type ValidatorRules = TemplateRules | SiteRules;
