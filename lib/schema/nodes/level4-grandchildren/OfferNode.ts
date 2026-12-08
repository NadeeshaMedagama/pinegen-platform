import { z } from "zod";
import { absoluteUrl, currencyCode, nodeOfLevel, nonEmptyText, priceString } from "@/lib/schema/core/fields";
import { GrandchildNode } from "@/lib/schema/core/level-nodes/GrandchildNode";
import type { JsonLd } from "@/lib/schema/core/types";

const offerSchema = z.object({
  name: nonEmptyText,
  price: priceString,
  priceCurrency: currencyCode,
  url: absoluteUrl.optional(),
  priceSpecification: z.array(nodeOfLevel(5)).optional(),
});

export type OfferInput = z.infer<typeof offerSchema>;

/**
 * L4 grandchild inside AggregateOffer.offers: one Offer per plan on sale.
 * spec: Offer rows · D6 · D14 · N16
 * price is the number on the card as a plain string ("0" for Basic); paid plans carry the monthly and the yearly
 * UnitPriceSpecification, Basic carries none. Never description, eligibleRegion or areaServed (N18).
 */
export class OfferNode extends GrandchildNode<OfferInput> {
  protected schemaType(): string {
    return "Offer";
  }

  protected inputSchema() {
    return offerSchema;
  }

  protected properties(input: OfferInput): JsonLd {
    return {
      name: input.name,
      price: input.price,
      priceCurrency: input.priceCurrency,
      priceSpecification: input.priceSpecification,
      url: input.url,
    };
  }
}
