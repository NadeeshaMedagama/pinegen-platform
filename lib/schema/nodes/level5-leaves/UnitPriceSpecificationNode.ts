import { z } from "zod";
import { currencyCode, priceString } from "@/lib/schema/core/fields";
import { LeafNode } from "@/lib/schema/core/level-nodes/LeafNode";
import type { JsonLd } from "@/lib/schema/core/types";

const unitPriceSpecificationSchema = z.object({
  period: z.enum(["monthly", "yearly"]),
  price: priceString,
  priceCurrency: currencyCode,
});

export type UnitPriceSpecificationInput = z.infer<typeof unitPriceSpecificationSchema>;

/**
 * L5 leaf inside Offer.priceSpecification.
 * spec: UnitPriceSpecification rows · D14 · S5
 * monthly: price = the Offer price, billingDuration P1M, unitCode MON
 * yearly: price = the card's yearly total, billingDuration P1Y, unitCode ANN
 * Never unitText.
 */
export class UnitPriceSpecificationNode extends LeafNode<UnitPriceSpecificationInput> {
  protected schemaType(): string {
    return "UnitPriceSpecification";
  }

  protected inputSchema() {
    return unitPriceSpecificationSchema;
  }

  protected properties(input: UnitPriceSpecificationInput): JsonLd {
    const monthly = input.period === "monthly";
    return {
      price: input.price,
      priceCurrency: input.priceCurrency,
      billingDuration: monthly ? "P1M" : "P1Y",
      unitCode: monthly ? "MON" : "ANN",
    };
  }
}
