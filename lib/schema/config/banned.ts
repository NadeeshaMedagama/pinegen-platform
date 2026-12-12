/**
 * What the platform must never print (spec: "Removed or not planned" · A2 rule 14).
 * The BannedCheck uses these lists on every render; the tests check every template's output against them.
 */
import { typesOf } from "@/lib/schema/core/graphWalk";
import type { JsonLd } from "@/lib/schema/core/types";
import { SCHEMA_BRAND_NAME } from "@/lib/schema/ids";

/** SpeakableSpecification, HowTo and HowToStep (D4), the search box (D4), Service and WebApplication nodes. */
export const BANNED_TYPES: readonly string[] = [
  "SpeakableSpecification",
  "HowTo",
  "HowToStep",
  "SearchAction",
  "Service",
  "WebApplication",
];

/** Banned on every node: no genuine ratings, one price for every country, wrong value types. */
export const BANNED_PROPERTIES_EVERYWHERE: readonly string[] = [
  "aggregateRating",
  "review",
  "eligibleRegion",
  "areaServed",
  "unitText",
  "subjectOf",
];

/** The L1 page node types. They never print publisher or mainEntityOfPage. */
const PAGE_NODE_TYPES: readonly string[] = ["WebPage", "AboutPage", "ContactPage", "CollectionPage", "ProfilePage"];

/** Country codes that are not language tags for this site (S3). */
export const BARE_COUNTRY_CODES: readonly string[] = ["ca", "sa", "ae", "za", "ph"];

/** The name of the fallback Person that must never be printed (spec: Person · fallback Person). */
export const FALLBACK_PERSON_NAME: string = SCHEMA_BRAND_NAME;

/** The properties this node must not have, by its type and id. */
export function bannedPropertiesFor(node: JsonLd): string[] {
  const types = typesOf(node);
  const id = typeof node["@id"] === "string" ? node["@id"] : "";
  const banned = [...BANNED_PROPERTIES_EVERYWHERE];
  if (types.includes("Organization") || types.includes("SoftwareApplication")) banned.push("inLanguage");
  if (types.includes("WebSite")) banned.push("potentialAction");
  const isPageNode = id.endsWith("#webpage") || types.some((type) => PAGE_NODE_TYPES.includes(type));
  if (isPageNode) banned.push("publisher", "mainEntityOfPage");
  if (types.includes("FAQPage") && id.endsWith("#faq")) banned.push("url", "name", "about", "publisher");
  return banned;
}
