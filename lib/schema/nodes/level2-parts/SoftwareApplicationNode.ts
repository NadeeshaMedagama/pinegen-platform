import { z } from "zod";
import { PRODUCT_FACTS, SCHEMA_BRAND_NAME } from "@/lib/schema/config/brand";
import { absoluteUrl, nodeOfLevel, nonEmptyText } from "@/lib/schema/core/fields";
import { PagePartNode } from "@/lib/schema/core/level-nodes/PagePartNode";
import type { JsonLd } from "@/lib/schema/core/types";
import { ImageObjectValue } from "@/lib/schema/nodes/inline/ImageObjectValue";

const softwareApplicationSchema = z.object({
  /** One constant text, the same on every page (S16). Left out until the SEO owner provides it. */
  description: nonEmptyText.optional(),
  /** The visible features section titles, in page order (FeaturesService). */
  featureList: z.array(nonEmptyText).min(1).optional(),
  /** An existing product image as an absolute URL. */
  screenshotUrl: absoluteUrl.optional(),
  /** The absolute og:image URL. */
  imageUrl: absoluteUrl.optional(),
  /** The AggregateOffer: Home and Pricing only. */
  offers: nodeOfLevel(3).optional(),
});

export type SoftwareApplicationInput = z.infer<typeof softwareApplicationSchema>;

/**
 * The one product node, printed in full on Home, Features and Pricing only.
 * spec: SoftwareApplication rows · D2 · S4 · N2 · N3
 * Its @id is the site-wide https://www.pinegen.ai/#softwareapplication and its url is the site root: it identifies
 * the product, not the page. Never inLanguage, aggregateRating or review.
 */
export class SoftwareApplicationNode extends PagePartNode<SoftwareApplicationInput> {
  protected requiresCanonical(): boolean {
    return false;
  }

  protected schemaType(): string {
    return "SoftwareApplication";
  }

  id(): string {
    return this.ctx.ids.product();
  }

  protected inputSchema() {
    return softwareApplicationSchema;
  }

  protected properties(input: SoftwareApplicationInput): JsonLd {
    const organization = { "@id": this.ctx.ids.organization() };
    return {
      name: SCHEMA_BRAND_NAME,
      url: this.ctx.ids.absolute("/"),
      applicationCategory: PRODUCT_FACTS.applicationCategory,
      applicationSubCategory: PRODUCT_FACTS.applicationSubCategory,
      operatingSystem: PRODUCT_FACTS.operatingSystem,
      description: input.description,
      featureList: input.featureList,
      screenshot: input.screenshotUrl ? new ImageObjectValue(this.ctx, { url: input.screenshotUrl }) : undefined,
      image: input.imageUrl,
      creator: organization,
      publisher: organization,
      offers: input.offers,
    };
  }
}
