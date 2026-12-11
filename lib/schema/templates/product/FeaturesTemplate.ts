/**
 * Features template (`/features` and 14 regional features pages) (spec: A6.4 · A6.6 · D10 · N2 · S27).
 *
 * Emits `WebPage` (`about -> #softwareapplication`, `mainEntity -> #features-list`),
 * `BreadcrumbList`, `FeaturesItemList` with `{canonical}#{section.id}` items, and
 * `SoftwareApplication` with `featureList` and NO offers.
 */
import { resolveBreadcrumbLabels } from "@/lib/schema/config/breadcrumbs";
import type { NodeLike } from "@/lib/schema/core/types";
import { WebPageNode } from "@/lib/schema/nodes/level1-page/WebPageNode";
import { FeaturesItemListNode } from "@/lib/schema/nodes/level2-parts/FeaturesItemListNode";
import { FeatureListItemNode } from "@/lib/schema/nodes/level3-children/FeatureListItemNode";
import type { FeaturesSectionSummary } from "@/lib/schema/services/interfaces";
import { ProductPageTemplate } from "@/lib/schema/templates/categories/ProductPageTemplate";
import type { TemplateBuildContext } from "@/lib/schema/templates/BasePageTemplate";
import type { FeaturesPageSchemaInput } from "@/lib/schema/templates/PageSchemaInput";

export class FeaturesTemplate extends ProductPageTemplate<FeaturesPageSchemaInput> {
  readonly templateId = "features" as const;

  protected override allowedPageTypes(): readonly string[] {
    return ["WebPage"];
  }

  protected override allowedPartTypes(): readonly string[] {
    return ["BreadcrumbList", "ItemList"];
  }

  /** spec: Features template · WebPage + BreadcrumbList + FeaturesItemList + SoftwareApplication (no offers). */
  protected override async buildNodes(
    input: FeaturesPageSchemaInput,
    { canonicalUrl, nodeContext, inLanguage }: TemplateBuildContext,
  ): Promise<readonly (NodeLike | null)[]> {
    const resolvedContent = await this.resolveSections(input);
    const sections = resolvedContent.sections;
    const listName = input.heading?.trim() || resolvedContent.heading;

    const itemList =
      sections.length > 0
        ? new FeaturesItemListNode(nodeContext, {
            name: listName,
            items: sections.map(
              (section, index) =>
                new FeatureListItemNode(nodeContext, {
                  position: index + 1,
                  name: section.title,
                  url: `${canonicalUrl}#${section.id}`,
                  description: section.description,
                }),
            ),
          })
        : null;

    const featureTitles =
      input.featureList ??
      sections.map((section) => section.title.trim()).filter((title) => title.length > 0);

    const product = await this.buildSharedProductNode(nodeContext, {
      region: input.page.region,
      includeOffers: false,
      featureList: featureTitles,
    });

    const labels = resolveBreadcrumbLabels(input.page.region, inLanguage);
    const breadcrumb = this.buildBreadcrumbList(
      nodeContext,
      input.page.region,
      [{ name: input.breadcrumbLabel ?? labels.features, url: canonicalUrl }],
      labels.home,
      inLanguage,
    );

    const webPage = new WebPageNode(
      nodeContext,
      this.buildPageShellInput(input, {
        inLanguage,
        hasBreadcrumb: breadcrumb !== null,
        about: { "@id": nodeContext.ids.product() },
        mainEntity: itemList?.ref() ?? undefined,
      }),
    );

    return [webPage, breadcrumb, itemList, product];
  }

  private async resolveSections(input: FeaturesPageSchemaInput): Promise<{
    readonly heading: string;
    readonly sections: readonly FeaturesSectionSummary[];
  }> {
    if (input.sections && input.sections.length > 0) {
      return {
        heading: input.heading?.trim() || input.page.title,
        sections: input.sections,
      };
    }
    const content = await this.services.features.getFeatures(input.page.region);
    return {
      heading: content.h1,
      sections: content.sections,
    };
  }
}
