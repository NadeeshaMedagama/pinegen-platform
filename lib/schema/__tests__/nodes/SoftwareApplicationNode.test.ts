/** @jest-environment node */
import { AggregateOfferNode } from "@/lib/schema/nodes/level3-children/AggregateOfferNode";
import { OfferNode } from "@/lib/schema/nodes/level4-grandchildren/OfferNode";
import {
  SoftwareApplicationNode,
  type SoftwareApplicationInput,
} from "@/lib/schema/nodes/level2-parts/SoftwareApplicationNode";
import { createTestContext, TEST_CANONICAL } from "@/lib/schema/testing/createTestContext";
import { describeNode } from "@/lib/schema/testing/describeNode";

const SCREENSHOT = "https://www.pinegen.ai/images/key-features/InstantCodeGeneration.webp";
const OG_IMAGE = "https://www.pinegen.ai/og.png?v=20250330";

describeNode<SoftwareApplicationInput>({
  title: "SoftwareApplicationNode (spec: SoftwareApplication rows · D2 · S4 · N2 · N3)",
  make: (ctx, input) => new SoftwareApplicationNode(ctx, input),
  input: ({ ctx }) => ({
    description: "A fixture description, not the production text.",
    featureList: ["Instant Code Generation", "Live Preview"],
    screenshotUrl: SCREENSHOT,
    imageUrl: OG_IMAGE,
    offers: new AggregateOfferNode(ctx, {
      priceCurrency: "USD",
      offers: [new OfferNode(ctx, { name: "Basic", price: "0", priceCurrency: "USD", url: TEST_CANONICAL })],
    }),
  }),
  expected: ({ ids }) => ({
    "@type": "SoftwareApplication",
    "@id": ids.product(),
    name: "PineGen AI",
    url: "https://www.pinegen.ai/",
    applicationCategory: "FinanceApplication",
    applicationSubCategory: "Pine Script code generator for TradingView",
    operatingSystem: "Web",
    description: "A fixture description, not the production text.",
    featureList: ["Instant Code Generation", "Live Preview"],
    screenshot: { "@type": "ImageObject", url: SCREENSHOT },
    image: OG_IMAGE,
    creator: { "@id": ids.organization() },
    publisher: { "@id": ids.organization() },
    offers: {
      "@type": "AggregateOffer",
      "@id": ids.offers(TEST_CANONICAL),
      priceCurrency: "USD",
      lowPrice: "0",
      highPrice: "0",
      offerCount: 1,
      offers: [{ "@type": "Offer", name: "Basic", price: "0", priceCurrency: "USD", url: TEST_CANONICAL }],
    },
  }),
  id: ({ ids }) => ids.product(),
  never: ["inLanguage", "aggregateRating", "review"],
  droppable: [
    { field: "description", bad: "" },
    { field: "featureList", bad: [] },
    { field: "screenshotUrl", bad: "/images/key-features/InstantCodeGeneration.webp", property: "screenshot" },
    { field: "imageUrl", bad: "/og.png", property: "image" },
    { field: "offers", bad: "USD 0" },
  ],
});

describe("SoftwareApplicationNode as a site-wide node", () => {
  it("keeps the site-wide @id and the site root url on any page", () => {
    const { ctx, ids } = createTestContext({ canonicalUrl: "https://www.pinegen.ai/uk/features" });
    const json = new SoftwareApplicationNode(ctx, {}).toJsonLd();
    expect(json).toMatchObject({ "@id": ids.product(), url: "https://www.pinegen.ai/" });
  });

  it("needs no canonical URL, and prints no offers without one (the AggregateOffer id needs it)", () => {
    const { ctx, ids } = createTestContext({ canonicalUrl: null });
    const offers = new AggregateOfferNode(ctx, {
      priceCurrency: "USD",
      offers: [new OfferNode(ctx, { name: "Basic", price: "0", priceCurrency: "USD" })],
    });
    const json = new SoftwareApplicationNode(ctx, { offers }).toJsonLd();
    expect(json).toMatchObject({ "@id": ids.product() });
    expect(json).not.toHaveProperty("offers");
  });

  it("prints no description until one is provided (P0-13)", () => {
    const { ctx } = createTestContext();
    expect(new SoftwareApplicationNode(ctx, {}).toJsonLd()).not.toHaveProperty("description");
  });
});
