/**
 * The Organization facts (spec: Organization rows · D7). sameAs and the email come from config/social-links.ts,
 * the one list the footer shares.
 */
import { SUPPORT_EMAIL, getSameAsLinks } from "@/config/social-links";
import { SCHEMA_BRAND_NAME, type SchemaIds } from "@/lib/schema/ids";
import type { OrganizationInput } from "@/lib/schema/nodes/level0-site/OrganizationNode";

export const ORGANIZATION_FACTS = {
  /** /logo-icon.png is 1014×1014 px (D7). */
  logoPath: "/logo-icon.png",
  logoWidth: 1014,
  logoHeight: 1014,
  contactType: "customer support",
  contactPath: "/help-center/contact-us",
  availableLanguage: "en",
  parentName: "Ranga Technologies (Pvt) Ltd",
  parentSameAs: "https://www.linkedin.com/company/rangatechnologies",
} as const;

/** One sentence about the company provided in Phase 10 (D7 · P0-12). */
export const ORGANIZATION_DESCRIPTION: string | undefined =
  "PineGen AI makes an AI tool that turns plain-English trading ideas into Pine Script v6 code for TradingView. It is a product of Ranga Technologies (Pvt) Ltd.";

/**
 * Explicit list of Strapi `/api/authors` slugs that represent an `Organization` rather than a `Person`
 * when Strapi's `type` field has not yet been populated (spec: Q2 · D8 · N31).
 * Remove once Strapi's `/api/authors` content type includes and populates `type: "Organization"`.
 */
export const ORGANIZATION_AUTHOR_SLUGS: readonly string[] = [
  "ranga-technologies",
];

export function isConfiguredOrganizationAuthorSlug(
  slug: string | undefined | null,
): boolean {
  if (typeof slug !== "string") return false;
  const normalized = slug.trim().toLowerCase();
  return Boolean(normalized && ORGANIZATION_AUTHOR_SLUGS.includes(normalized));
}

/** The Organization node's input (spec: Organization rows). */
export function buildOrganizationInput(ids: SchemaIds): OrganizationInput {
  return {
    name: SCHEMA_BRAND_NAME,
    url: ids.absolute("/"),
    logo: {
      url: ids.absolute(ORGANIZATION_FACTS.logoPath),
      width: ORGANIZATION_FACTS.logoWidth,
      height: ORGANIZATION_FACTS.logoHeight,
    },
    description: ORGANIZATION_DESCRIPTION,
    email: SUPPORT_EMAIL,
    sameAs: getSameAsLinks(),
    contactPoint: {
      contactType: ORGANIZATION_FACTS.contactType,
      url: ids.absolute(ORGANIZATION_FACTS.contactPath),
      email: SUPPORT_EMAIL,
      availableLanguage: ORGANIZATION_FACTS.availableLanguage,
    },
    parentOrganization: {
      name: ORGANIZATION_FACTS.parentName,
      sameAs: ORGANIZATION_FACTS.parentSameAs,
    },
  };
}
