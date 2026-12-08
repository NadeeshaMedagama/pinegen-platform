/** @jest-environment node */
import { OfferNode, type OfferInput } from "@/lib/schema/nodes/level4-grandchildren/OfferNode";
import { UnitPriceSpecificationNode } from "@/lib/schema/nodes/level5-leaves/UnitPriceSpecificationNode";
import { createTestContext } from "@/lib/schema/testing/createTestContext";
import { describeNode } from "@/lib/schema/testing/describeNode";

const PRICING_URL = "https://www.pinegen.ai/uk/pricing";

describeNode<OfferInput>({
  title: "OfferNode, a paid plan (spec: Offer rows · D6 · D14 · N16)",
  make: (ctx, input) => new OfferNode(ctx, input),
  input: ({ ctx }) => ({
    name: "Pro",
    price: "30",
    priceCurrency: "GBP",
    url: PRICING_URL,
    priceSpecification: [
      new UnitPriceSpecificationNode(ctx, { period: "monthly", price: "30", priceCurrency: "GBP" }),
      new UnitPriceSpecificationNode(ctx, { period: "yearly", price: "285", priceCurrency: "GBP" }),
    ],
  }),
  expected: {
    "@type": "Offer",
    name: "Pro",
    price: "30",
    priceCurrency: "GBP",
    priceSpecification: [
      { "@type": "UnitPriceSpecification", price: "30", priceCurrency: "GBP", billingDuration: "P1M", unitCode: "MON" },
      { "@type": "UnitPriceSpecification", price: "285", priceCurrency: "GBP", billingDuration: "P1Y", unitCode: "ANN" },
    ],
    url: PRICING_URL,
  },
  id: null,
  never: ["description", "eligibleRegion", "areaServed"],
  droppable: [
    { field: "url", bad: "/uk/pricing" },
    { field: "priceSpecification", bad: "monthly" },
  ],
  required: [
    { field: "name", bad: "" },
    { field: "price", bad: "30,5" },
    { field: "priceCurrency", bad: "GB" },
  ],
});

describe("OfferNode, the free plan", () => {
  it("prints price 0 and no priceSpecification", () => {
    const { ctx } = createTestContext();
    expect(new OfferNode(ctx, { name: "Basic", price: "0", priceCurrency: "USD", url: "https://www.pinegen.ai/pricing" }).toJsonLd()).toEqual({
      "@type": "Offer",
      name: "Basic",
      price: "0",
      priceCurrency: "USD",
      url: "https://www.pinegen.ai/pricing",
    });
  });
});
