/** @jest-environment node */
import {
  UnitPriceSpecificationNode,
  type UnitPriceSpecificationInput,
} from "@/lib/schema/nodes/level5-leaves/UnitPriceSpecificationNode";
import { createTestContext } from "@/lib/schema/testing/createTestContext";
import { describeNode } from "@/lib/schema/testing/describeNode";

describeNode<UnitPriceSpecificationInput>({
  title: "UnitPriceSpecificationNode, monthly (spec: UnitPriceSpecification · D14 · S5)",
  make: (ctx, input) => new UnitPriceSpecificationNode(ctx, input),
  input: { period: "monthly", price: "30", priceCurrency: "GBP" },
  expected: {
    "@type": "UnitPriceSpecification",
    price: "30",
    priceCurrency: "GBP",
    billingDuration: "P1M",
    unitCode: "MON",
  },
  id: null,
  never: ["unitText"],
  required: [
    { field: "period", bad: "weekly" },
    { field: "price", bad: "£30" },
    { field: "priceCurrency", bad: "gbp" },
  ],
});

describe("UnitPriceSpecificationNode, yearly", () => {
  it("prints the yearly total with P1Y and ANN", () => {
    const { ctx } = createTestContext();
    expect(new UnitPriceSpecificationNode(ctx, { period: "yearly", price: "285", priceCurrency: "GBP" }).toJsonLd()).toEqual({
      "@type": "UnitPriceSpecification",
      price: "285",
      priceCurrency: "GBP",
      billingDuration: "P1Y",
      unitCode: "ANN",
    });
  });

  it("accepts a decimal price with a dot and refuses a comma or a thousands separator", () => {
    const { ctx } = createTestContext();
    expect(new UnitPriceSpecificationNode(ctx, { period: "monthly", price: "9.5", priceCurrency: "GBP" }).toJsonLd()).toMatchObject({ price: "9.5" });
    expect(new UnitPriceSpecificationNode(ctx, { period: "monthly", price: "1,965", priceCurrency: "TRY" }).toJsonLd()).toBeNull();
  });
});
