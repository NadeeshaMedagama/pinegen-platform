/**
 * Category base T1 for product templates (`Home`, `Features`, `Pricing`) (spec: A6.4 · A6.6 · A8).
 *
 * Shared product behavior lives here once: building the one site-wide `SoftwareApplication` node
 * (`/#softwareapplication`) with localized `featureList`, optional `offers`, and screenshots.
 */
import type { RegionCode } from "@/config/regions";
import { PRODUCT_DESCRIPTION } from "@/lib/schema/config/brand";
import type { NodeContext } from "@/lib/schema/core/SchemaNode";
import { SoftwareApplicationNode } from "@/lib/schema/nodes/level2-parts/SoftwareApplicationNode";
import type { AggregateOfferNode } from "@/lib/schema/nodes/level3-children/AggregateOfferNode";
import type {
  CurrencyContext,
  PlanCatalogEntry,
  PricingDataWithSource,
} from "@/lib/schema/services/interfaces";
import { BasePageTemplate } from "@/lib/schema/templates/BasePageTemplate";
import type {
  FeaturesPageSchemaInput,
  HomePageSchemaInput,
  PricingPageSchemaInput,
} from "@/lib/schema/templates/PageSchemaInput";

export type ProductTemplateInput =
  | HomePageSchemaInput
  | FeaturesPageSchemaInput
  | PricingPageSchemaInput;

export interface BuildProductOptions {
  readonly region: RegionCode;
  readonly includeOffers: boolean;
  readonly featureList?: readonly string[];
  readonly currencyContext?: CurrencyContext | null;
  readonly pricing?: PricingDataWithSource;
  readonly plans?: readonly PlanCatalogEntry[];
}

export abstract class ProductPageTemplate<
  TInput extends ProductTemplateInput,
> extends BasePageTemplate<TInput> {
  readonly category = "product" as const;

  protected override allowsProduct(): boolean {
    return true;
  }

  /** Build the shared `/#softwareapplication` node for Home, Features, or Pricing (spec: A6.6 · D2 · D6). */
  protected async buildSharedProductNode(
    nodeContext: NodeContext,
    options: BuildProductOptions,
  ): Promise<SoftwareApplicationNode> {
    const resolvedFeatures = await this.resolveFeatureList(options.region, options.featureList);

    let offers: AggregateOfferNode | undefined;
    if (options.includeOffers) {
      const pricing = options.pricing ?? (await this.services.pricingData.getPricing());
      const plans =
        options.plans ?? (await this.services.planCatalog.getAvailablePlans(options.region));
      const aggregate = this.services.priceCalculator.buildAggregateOfferNode({
        region: options.region,
        pricing,
        plans,
        currencyContext: options.currencyContext ?? null,
        nodeContext,
      });
      if (aggregate) {
        offers = aggregate;
      }
    }

    return new SoftwareApplicationNode(nodeContext, {
      description: PRODUCT_DESCRIPTION,
      featureList: resolvedFeatures ? [...resolvedFeatures] : undefined,
      screenshotUrl: this.services.image.screenshot().url,
      imageUrl: this.services.image.ogImage().url,
      offers,
    });
  }

  private async resolveFeatureList(
    region: RegionCode,
    override?: readonly string[],
  ): Promise<readonly string[] | undefined> {
    if (override !== undefined) {
      return override.length > 0 ? override : undefined;
    }
    const content = await this.services.features.getFeatures(region);
    const titles = content.sections
      .map((section) => section.title.trim())
      .filter((title) => title.length > 0);
    return titles.length > 0 ? titles : undefined;
  }
}
