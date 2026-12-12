/**
 * Brand and product constants of the schema platform (spec: A6.1 config/brand.ts).
 * The only place, with organization.ts, where the platform may keep hand-written facts (A2 rule 11).
 */
import { SCHEMA_BRAND_NAME, type SchemaIds } from "@/lib/schema/ids";
import type { WebSiteInput } from "@/lib/schema/nodes/level0-site/WebSiteNode";

export { SCHEMA_BRAND_NAME };

/** spec: SoftwareApplication.applicationCategory, applicationSubCategory, operatingSystem, screenshot (S16). */
export const PRODUCT_FACTS = {
  applicationCategory: "FinanceApplication",
  applicationSubCategory: "Pine Script code generator for TradingView",
  operatingSystem: "Web",
  /** An existing product image; ImageService turns it into an absolute URL. */
  screenshotPath: "/images/key-features/InstantCodeGeneration.webp",
} as const;

/**
 * One text for the product on every page (S16 · P0-13 · Phase 10):
 * the short candidate from `bugfix/nisal`, matching the homepage meta description.
 */
export const PRODUCT_DESCRIPTION: string | undefined =
  "Turn plain-English trading ideas into compiler-validated Pine Script v6 for TradingView. Generate, fix and backtest without coding.";

/** Posts, guides, collections and authors are always English (A9). */
export const CONTENT_LANGUAGE = "en";

/** spec: WebSite.inLanguage. Each page states its own language on its WebPage. */
export const WEBSITE_LANGUAGE = "en";

/** D7: WebSite alternateName stays off. Set the flag to true to turn it on. */
export const WEBSITE_ALTERNATE_NAME = "PineGen";
export const WEBSITE_ALTERNATE_NAME_ENABLED = false as boolean;

/** The WebSite node's input (spec: WebSite rows). */
export function buildWebSiteInput(ids: SchemaIds): WebSiteInput {
  return {
    name: SCHEMA_BRAND_NAME,
    url: ids.absolute("/"),
    inLanguage: WEBSITE_LANGUAGE,
    alternateName: WEBSITE_ALTERNATE_NAME_ENABLED ? WEBSITE_ALTERNATE_NAME : undefined,
  };
}
