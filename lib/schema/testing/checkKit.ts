/** Helpers for the runtime-check tests: a page, its rules, and a way to run one check on a hand-made graph. */
import type { JsonLd } from "@/lib/schema/core/types";
import { SchemaIds } from "@/lib/schema/ids";
import type { CheckFinding, SchemaCheck } from "@/lib/schema/pipeline/checks/SchemaCheck";
import type { SiteRules, TemplateRules, ValidatorRules } from "@/lib/schema/pipeline/rules";
import { TEST_ORIGIN } from "@/lib/schema/testing/createTestContext";

export const checkIds = new SchemaIds(TEST_ORIGIN);

export const PAGE_URL = "https://www.pinegen.ai/uk/pricing";

/** The rules of a pricing-like template: it may carry the product and its offers. */
export function pageRules(overrides: Partial<Omit<TemplateRules, "kind">> = {}): TemplateRules {
  return {
    kind: "page",
    templateId: "pricing",
    canonicalUrl: PAGE_URL,
    pageTypes: ["WebPage"],
    partTypes: ["BreadcrumbList", "FAQPage"],
    allowsProduct: true,
    allowsOffers: true,
    ...overrides,
  };
}

export const SITE_RULES: SiteRules = { kind: "site" };

export function runCheck(check: SchemaCheck, graph: readonly JsonLd[], rules: ValidatorRules = pageRules()): CheckFinding[] {
  return check.run(graph, { ids: checkIds, rules });
}

/** A valid page node of the default page. */
export function pageNode(extra: JsonLd = {}): JsonLd {
  return { "@type": "WebPage", "@id": `${PAGE_URL}#webpage`, url: PAGE_URL, name: "Pricing", ...extra };
}

/** A valid breadcrumb node of the default page. */
export function breadcrumbNode(extra: JsonLd = {}): JsonLd {
  return {
    "@type": "BreadcrumbList",
    "@id": `${PAGE_URL}#breadcrumb`,
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://www.pinegen.ai/uk" },
      { "@type": "ListItem", position: 2, name: "Pricing", item: PAGE_URL },
    ],
    ...extra,
  };
}

export function productNode(extra: JsonLd = {}): JsonLd {
  return { "@type": "SoftwareApplication", "@id": checkIds.product(), name: "PineGen AI", ...extra };
}
