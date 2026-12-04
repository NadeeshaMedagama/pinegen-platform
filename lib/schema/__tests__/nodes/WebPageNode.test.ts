/** @jest-environment node */
import type { PageNodeInput } from "@/lib/schema/core/level-nodes/PageNode";
import { WebPageNode } from "@/lib/schema/nodes/level1-page/WebPageNode";
import { SoftwareApplicationNode } from "@/lib/schema/nodes/level2-parts/SoftwareApplicationNode";
import { createTestContext } from "@/lib/schema/testing/createTestContext";
import { describeNode } from "@/lib/schema/testing/describeNode";

const PAGE = "https://www.pinegen.ai/uk/pricing";
const OG_IMAGE = "https://www.pinegen.ai/og.png?v=20250330";

const basePage: PageNodeInput = {
  name: "PineGen AI Pricing",
  description: "Plans and prices for PineGen AI.",
  inLanguage: "en-GB",
};

describeNode<PageNodeInput>({
  title: "WebPageNode (spec: WebPage rows · R1 · R2 · S2 · S3 · S22 · N23)",
  canonicalUrl: PAGE,
  make: (ctx, input) => new WebPageNode(ctx, input),
  input: {
    ...basePage,
    hasBreadcrumb: true,
    primaryImage: { url: OG_IMAGE, width: 1200, height: 630 },
    dateModified: "2026-11-01",
    about: { "@id": "https://www.pinegen.ai/#organization" },
    mainEntity: { "@id": "https://www.pinegen.ai/#softwareapplication" },
    hasPart: { "@id": `${PAGE}#faq` },
  },
  expected: {
    "@type": "WebPage",
    "@id": `${PAGE}#webpage`,
    url: PAGE,
    name: "PineGen AI Pricing",
    description: "Plans and prices for PineGen AI.",
    inLanguage: "en-GB",
    isPartOf: { "@id": "https://www.pinegen.ai/#website" },
    breadcrumb: { "@id": `${PAGE}#breadcrumb` },
    primaryImageOfPage: { "@type": "ImageObject", url: OG_IMAGE, width: 1200, height: 630 },
    about: { "@id": "https://www.pinegen.ai/#organization" },
    mainEntity: { "@id": "https://www.pinegen.ai/#softwareapplication" },
    hasPart: { "@id": `${PAGE}#faq` },
    dateModified: "2026-11-01",
  },
  id: `${PAGE}#webpage`,
  never: ["publisher", "mainEntityOfPage"],
  droppable: [
    { field: "hasBreadcrumb", bad: "yes", property: "breadcrumb" },
    { field: "primaryImage", bad: { url: "/og.png" }, property: "primaryImageOfPage" },
    { field: "dateModified", bad: "today" },
    { field: "about", bad: 5 },
    { field: "mainEntity", bad: [] },
    { field: "hasPart", bad: "faq" },
  ],
  required: [
    { field: "name", bad: "" },
    { field: "description", bad: "  " },
    { field: "inLanguage", bad: "english uk" },
  ],
});

describe("WebPageNode links and dates", () => {
  it("keeps the region in url and @id (R1)", () => {
    const { ctx } = createTestContext({ canonicalUrl: "https://www.pinegen.ai/uk" });
    expect(new WebPageNode(ctx, basePage).toJsonLd()).toMatchObject({
      "@id": "https://www.pinegen.ai/uk#webpage",
      url: "https://www.pinegen.ai/uk",
    });
  });

  it("has no breadcrumb link unless the page asks for one (Home)", () => {
    const { ctx } = createTestContext({ canonicalUrl: "https://www.pinegen.ai/" });
    const json = new WebPageNode(ctx, basePage).toJsonLd();
    expect(json).not.toHaveProperty("breadcrumb");
    expect(json).toMatchObject({ "@id": "https://www.pinegen.ai/#webpage", url: "https://www.pinegen.ai/" });
  });

  it("prints no dateModified unless a real date is given", () => {
    const { ctx } = createTestContext({ canonicalUrl: PAGE });
    expect(new WebPageNode(ctx, basePage).toJsonLd()).not.toHaveProperty("dateModified");
  });

  it("turns a node in mainEntity into a reference", () => {
    const { ctx, ids } = createTestContext({ canonicalUrl: PAGE });
    const json = new WebPageNode(ctx, { ...basePage, mainEntity: new SoftwareApplicationNode(ctx, {}) }).toJsonLd();
    expect(json).toMatchObject({ mainEntity: { "@id": ids.product() } });
  });

  it("accepts several main entities", () => {
    const { ctx } = createTestContext({ canonicalUrl: PAGE });
    const refs = [{ "@id": `${PAGE}#a` }, { "@id": `${PAGE}#b` }];
    expect(new WebPageNode(ctx, { ...basePage, mainEntity: refs }).toJsonLd()).toMatchObject({ mainEntity: refs });
  });

  it("is null without a canonical URL", () => {
    const { ctx, logger } = createTestContext({ canonicalUrl: null });
    expect(new WebPageNode(ctx, basePage).toJsonLd()).toBeNull();
    expect(logger.find("error", "canonical URL")).toBeDefined();
  });
});
