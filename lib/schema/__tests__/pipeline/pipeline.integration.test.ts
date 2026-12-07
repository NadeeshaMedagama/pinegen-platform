/** @jest-environment node */
/**
 * The whole pipeline end to end on two real graphs: the root script (D7) and a regional pricing page (D6, D14).
 * Phase 4 adds the templates and the golden tests; this proves the nodes, the linker and the validator fit together.
 */
import { buildWebSiteInput } from "@/lib/schema/config/brand";
import { buildOrganizationInput } from "@/lib/schema/config/organization";
import type { JsonLd } from "@/lib/schema/core/types";
import { OrganizationNode } from "@/lib/schema/nodes/level0-site/OrganizationNode";
import { WebSiteNode } from "@/lib/schema/nodes/level0-site/WebSiteNode";
import { WebPageNode } from "@/lib/schema/nodes/level1-page/WebPageNode";
import { BreadcrumbListNode } from "@/lib/schema/nodes/level2-parts/BreadcrumbListNode";
import { FaqSectionNode } from "@/lib/schema/nodes/level2-parts/FaqSectionNode";
import { SoftwareApplicationNode } from "@/lib/schema/nodes/level2-parts/SoftwareApplicationNode";
import { AggregateOfferNode } from "@/lib/schema/nodes/level3-children/AggregateOfferNode";
import { BreadcrumbItemNode } from "@/lib/schema/nodes/level3-children/BreadcrumbItemNode";
import { QuestionNode } from "@/lib/schema/nodes/level3-children/QuestionNode";
import { AnswerNode } from "@/lib/schema/nodes/level4-grandchildren/AnswerNode";
import { OfferNode } from "@/lib/schema/nodes/level4-grandchildren/OfferNode";
import { UnitPriceSpecificationNode } from "@/lib/schema/nodes/level5-leaves/UnitPriceSpecificationNode";
import { GraphLinker } from "@/lib/schema/pipeline/GraphLinker";
import { SchemaValidator } from "@/lib/schema/pipeline/SchemaValidator";
import { createTestContext } from "@/lib/schema/testing/createTestContext";

describe("pipeline: the root script", () => {
  it("prints one Organization and one WebSite, as D7 says", () => {
    const { ctx, ids, logger } = createTestContext({ canonicalUrl: null, template: "site" });
    const graph = new GraphLinker(logger).link([
      new OrganizationNode(ctx, buildOrganizationInput(ids)),
      new WebSiteNode(ctx, buildWebSiteInput(ids)),
    ]);
    const document = new SchemaValidator(logger, ids).check(graph, { kind: "site" });
    expect(logger.entries).toEqual([]);
    const nodes = document?.["@graph"] ?? [];
    expect(nodes.map((node) => node["@type"])).toEqual(["Organization", "WebSite"]);
    const [organization, website] = nodes as [JsonLd, JsonLd];
    expect(organization).not.toHaveProperty("inLanguage");
    expect(organization).toMatchObject({ logo: { width: 1014, height: 1014 }, email: "info@pinegen.ai" });
    expect(website).not.toHaveProperty("potentialAction");
    expect(website).toMatchObject({ publisher: { "@id": ids.organization() }, inLanguage: "en" });
  });
});

describe("pipeline: /uk/pricing with fixture numbers", () => {
  const canonicalUrl = "https://www.pinegen.ai/uk/pricing";

  function build() {
    const { ctx, ids, logger } = createTestContext({ canonicalUrl, template: "pricing" });
    const spec = (period: "monthly" | "yearly", price: string) => new UnitPriceSpecificationNode(ctx, { period, price, priceCurrency: "GBP" });
    const offer = (name: string, price: string, yearly?: string) =>
      new OfferNode(ctx, {
        name,
        price,
        priceCurrency: "GBP",
        url: ids.absolute("/uk/pricing"),
        priceSpecification: yearly ? [spec("monthly", price), spec("yearly", yearly)] : undefined,
      });
    const product = new SoftwareApplicationNode(ctx, {
      offers: new AggregateOfferNode(ctx, {
        priceCurrency: "GBP",
        description: "Prices shown in GBP. Billed in USD",
        offers: [offer("Basic", "0"), offer("Pro", "30", "285"), offer("Business", "75", "715")],
      }),
    });
    const faq = new FaqSectionNode(ctx, {
      inLanguage: "en-GB",
      questions: [new QuestionNode(ctx, { n: 1, name: "Is there a free plan?", acceptedAnswer: new AnswerNode(ctx, { text: "<p>Yes.</p>" }) })],
    });
    const page = new WebPageNode(ctx, {
      name: "PineGen AI Pricing",
      description: "Plans and prices.",
      inLanguage: "en-GB",
      hasBreadcrumb: true,
      mainEntity: product,
      hasPart: faq,
    });
    const trail = new BreadcrumbListNode(ctx, {
      items: [
        new BreadcrumbItemNode(ctx, { position: 1, name: "Home", item: ids.absolute("/uk") }),
        new BreadcrumbItemNode(ctx, { position: 2, name: "Pricing", item: canonicalUrl }),
      ],
    });
    const graph = new GraphLinker(logger).link([page, trail, product, faq]);
    const document = new SchemaValidator(logger, ids).check(graph, {
      kind: "page",
      templateId: "pricing",
      canonicalUrl,
      pageTypes: ["WebPage"],
      partTypes: ["BreadcrumbList", "FAQPage"],
      allowsProduct: true,
      allowsOffers: true,
    });
    return { document, logger, ids };
  }

  it("builds a page graph that passes every runtime check without a single drop", () => {
    const { document, logger } = build();
    expect(logger.entries).toEqual([]);
    expect(document?.["@graph"].map((node) => node["@type"])).toEqual(["WebPage", "BreadcrumbList", "SoftwareApplication", "FAQPage"]);
  });

  it("keeps the region in every page-specific @id and url (R1)", () => {
    const { document } = build();
    const page = document?.["@graph"][0] as JsonLd;
    expect(page).toMatchObject({ "@id": `${canonicalUrl}#webpage`, url: canonicalUrl });
  });

  it("links the page to the shared product and to its FAQ by @id only (R2, S4)", () => {
    const { document, ids } = build();
    const page = document?.["@graph"][0] as JsonLd;
    expect(page).toMatchObject({ mainEntity: { "@id": ids.product() }, hasPart: { "@id": `${canonicalUrl}#faq` }, isPartOf: { "@id": ids.website() } });
    expect(page).not.toHaveProperty("publisher");
  });

  it("prints the offers in the page's currency with both price specifications (D6, D14)", () => {
    const { document } = build();
    const product = document?.["@graph"][2] as JsonLd;
    const aggregate = product.offers as JsonLd;
    expect(aggregate).toMatchObject({ priceCurrency: "GBP", lowPrice: "0", highPrice: "75", offerCount: 3 });
    const pro = (aggregate.offers as JsonLd[])[1];
    expect(pro).toMatchObject({ name: "Pro", price: "30" });
    expect(pro.priceSpecification).toEqual([
      expect.objectContaining({ price: "30", billingDuration: "P1M", unitCode: "MON" }),
      expect.objectContaining({ price: "285", billingDuration: "P1Y", unitCode: "ANN" }),
    ]);
  });
});
