import { z } from "zod";
import { currencyCode, nodeOfLevel, nonEmptyText } from "@/lib/schema/core/fields";
import { ChildNode } from "@/lib/schema/core/level-nodes/ChildNode";
import type { JsonLd } from "@/lib/schema/core/types";

const aggregateOfferSchema = z.object({
  priceCurrency: currencyCode,
  /** The page's own currency note, word for word, only when the page shows one. */
  description: nonEmptyText.optional(),
  offers: z.array(nodeOfLevel(4)).min(1),
});

export type AggregateOfferInput = z.infer<typeof aggregateOfferSchema>;

interface PricedOffer {
  readonly json: JsonLd;
  readonly value: number;
}

/**
 * The AggregateOffer inside SoftwareApplication.offers (Home and Pricing only).
 * spec: AggregateOffer rows · D6 · N17
 * lowPrice and highPrice are the lowest and highest Offer price (so "0" while Basic is on sale), offerCount is the
 * number of Offers that were built. An Offer in another currency than the page's is dropped and logged.
 */
export class AggregateOfferNode extends ChildNode<AggregateOfferInput> {
  protected requiresCanonical(): boolean {
    return true;
  }

  protected schemaType(): string {
    return "AggregateOffer";
  }

  id(): string | undefined {
    const canonical = this.canonical();
    return canonical === undefined ? undefined : this.ctx.ids.offers(canonical);
  }

  protected inputSchema() {
    return aggregateOfferSchema;
  }

  protected properties(input: AggregateOfferInput): JsonLd | null {
    const offers = this.pricedOffers(input);
    if (offers.length === 0) return null;
    const byPrice = [...offers].sort((a, b) => a.value - b.value);
    return {
      priceCurrency: input.priceCurrency,
      lowPrice: byPrice[0].json.price,
      highPrice: byPrice[byPrice.length - 1].json.price,
      offerCount: offers.length,
      description: input.description,
      offers: offers.map((offer) => offer.json),
    };
  }

  private pricedOffers(input: AggregateOfferInput): PricedOffer[] {
    const priced: PricedOffer[] = [];
    for (const node of input.offers) {
      const json = node.toJsonLd();
      if (json === null) continue;
      if (json.priceCurrency !== input.priceCurrency) {
        this.report("warn", `offer dropped: its currency ${String(json.priceCurrency)} is not the page's ${input.priceCurrency}`, "offers");
        continue;
      }
      priced.push({ json, value: Number(json.price) });
    }
    return priced;
  }
}
