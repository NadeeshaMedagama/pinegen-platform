/** Buckets for the CMS Meta & SEO tab (page-group navigation). */
export type SeoRouteCategoryId =
  | "home"
  | "pricing"
  | "resources"
  | "company"
  | "legal"
  | "product"
  | "account"
  | "other";

export const SEO_ROUTE_CATEGORY_ORDER: SeoRouteCategoryId[] = [
  "home",
  "pricing",
  "resources",
  "company",
  "legal",
  "product",
  "account",
  "other",
];

export const SEO_ROUTE_CATEGORY_LABEL: Record<SeoRouteCategoryId, string> = {
  home: "Home & regional hubs",
  pricing: "Pricing",
  resources: "Resources & guides",
  company: "About, contact, support & FAQ",
  legal: "Legal & policies",
  product: "Free trial & manual",
  account: "Login, signup & account",
  other: "Other routes",
};

/** Active geo region prefixes (legacy language locales archived). */
const LOCALE_SEGMENT = new Set([
  "us",
  "uk",
  "au",
  "sg",
  "ar",
]);

/**
 * Assign each marketing pathname to one CMS category for grouped editing.
 */
export function seoRouteCategory(pathname: string): SeoRouteCategoryId {
  const raw = pathname.trim() || "/";
  const n = raw === "/" ? "/" : raw.replace(/\/+$/, "") || "/";
  const seg = n.split("/").filter(Boolean);
  const last = seg[seg.length - 1] ?? "";

  if (n === "/" || (seg.length === 1 && LOCALE_SEGMENT.has(seg[0]!))) {
    return "home";
  }

  if (last === "pricing") return "pricing";

  if (seg.includes("resources")) return "resources";

  if (
    last === "privacy" ||
    last === "terms-and-conditions" ||
    last === "refund"
  ) {
    return "legal";
  }

  if (last === "trial" || last === "manual") return "product";

  if (
    last === "login" ||
    last === "signup" ||
    last === "activate" ||
    last === "email-unsubscribe"
  ) {
    return "account";
  }

  if (
    last === "about-us" ||
    last === "contact-us" ||
    last === "support" ||
    last === "faq"
  ) {
    return "company";
  }

  return "other";
}
