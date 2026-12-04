/** @jest-environment node */
import type { NodeContext } from "@/lib/schema/core/SchemaNode";
import type { JsonLd } from "@/lib/schema/core/types";
import { AggregateOfferNode, type AggregateOfferInput } from "@/lib/schema/nodes/level3-children/AggregateOfferNode";
import { OfferNode } from "@/lib/schema/nodes/level4-grandchildren/OfferNode";
import { UnitPriceSpecificationNode } from "@/lib/schema/nodes/level5-leaves/UnitPriceSpecificationNode";
import { createTestContext, TEST_CANONICAL } from "@/lib/schema/testing/createTestContext";
import { describeNode } from "@/lib/schema/testing/describeNode";

const PRICING_URL = "https://www.pinegen.ai/pricing";

/** Fixture offers with made-up numbers: never hard-code real prices (A8). */
function offer(ctx: NodeContext, name: string, price: string, yearly?: string, currency = "GBP"): OfferNode {
  return new OfferNode(ctx, {
    name,
    price,
    priceCurrency: currency,
    url: PRICING_URL,
    priceSpecification: yearly
      ? [
          new UnitPriceSpecificationNode(ctx, { period: "monthly", price, priceCurrency: currency }),
          new UnitPriceSpecificationNode(ctx, { period: "yearly", price: yearly, priceCurrency: currency }),
        ]
      : undefined,
  });
}

function offerJson(name: string, price: string, yearly?: string): JsonLd {
  return {
    "@type": "Offer",
    name,
    price,
    priceCurrency: "GBP",
    ...(yearly
      ? {
          priceSpecification: [
            { "@type": "UnitPriceSpecification", price, priceCurrency: "GBP", billingDuration: "P1M", unitCode: "MON" },
            { "@type": "UnitPriceSpecification", price: yearly, priceCurrency: "GBP", billingDuration: "P1Y", unitCode: "ANN" },
          ],
        }
      : {}),
    url: PRICING_URL,
  };
}

describeNode<AggregateOfferInput>({
  title: "AggregateOfferNode (spec: AggregateOffer rows · D6 · N17)",
  make: (ctx, input) => new AggregateOfferNode(ctx, input),
  input: ({ ctx }) => ({
    priceCurrency: "GBP",
    description: "Prices shown in GBP. Billed in USD",
    offers: [offer(ctx, "Basic", "0"), offer(ctx, "Pro", "30", "285"), offer(ctx, "Business", "75", "715")],
  }),
  expected: ({ ids }) => ({
    "@type": "AggregateOffer",
    "@id": ids.offers(TEST_CANONICAL),
    priceCurrency: "GBP",
    lowPrice: "0",
    highPrice: "75",
    offerCount: 3,
    description: "Prices shown in GBP. Billed in USD",
    offers: [offerJson("Basic", "0"), offerJson("Pro", "30", "285"), offerJson("Business", "75", "715")],
  }),
  id: ({ ids }) => ids.offers(TEST_CANONICAL),
  droppable: [{ field: "description", bad: "" }],
  required: [
    { field: "priceCurrency", bad: "gbp" },
    { field: "offers", bad: [] },
  ],
});

describe("AggregateOfferNode numbers", () => {
  it("takes lowPrice and highPrice by value, not by position, and counts the offers", () => {
    const { ctx } = createTestContext();
    const json = new AggregateOfferNode(ctx, {
      priceCurrency: "GBP",
      offers: [offer(ctx, "Business", "75"), offer(ctx, "Basic", "0"), offer(ctx, "Pro", "30")],
    }).toJsonLd();
    expect(json).toMatchObject({ lowPrice: "0", highPrice: "75", offerCount: 3 });
  });

  it("compares 9.5 and 30 as numbers", () => {
    const { ctx } = createTestContext();
    const json = new AggregateOfferNode(ctx, { priceCurrency: "GBP", offers: [offer(ctx, "Pro", "9.5"), offer(ctx, "Plus", "30")] }).toJsonLd();
    expect(json).toMatchObject({ lowPrice: "9.5", highPrice: "30" });
  });

  it("lowPrice is the lowest Offer price when there is no free plan", () => {
    const { ctx } = createTestContext();
    const json = new AggregateOfferNode(ctx, { priceCurrency: "GBP", offers: [offer(ctx, "Pro", "30"), offer(ctx, "Business", "75")] }).toJsonLd();
    expect(json).toMatchObject({ lowPrice: "30", highPrice: "75", offerCount: 2 });
  });

  it("drops an offer in another currency than the page's, and logs it", () => {
    const { ctx, logger } = createTestContext();
    const json = new AggregateOfferNode(ctx, {
      priceCurrency: "GBP",
      offers: [offer(ctx, "Basic", "0"), offer(ctx, "Pro", "39", undefined, "USD")],
    }).toJsonLd();
    expect(json).toMatchObject({ offerCount: 1, highPrice: "0" });
    expect(logger.find("warn", "offer dropped")).toBeDefined();
  });

  it("is null when no offer is left", () => {
    const { ctx, logger } = createTestContext();
    const json = new AggregateOfferNode(ctx, { priceCurrency: "GBP", offers: [offer(ctx, "Pro", "39", undefined, "USD")] }).toJsonLd();
    expect(json).toBeNull();
    expect(logger.find("error", "no valid content")).toBeDefined();
  });
});
