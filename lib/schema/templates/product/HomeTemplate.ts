/**
 * Home template (`/` and 15 regional homes) (spec: A6.4 · A6.6 · D3 · R1 · R2 · N16).
 *
 * Emits `WebPage` (`about -> #organization`, `mainEntity -> #softwareapplication`, no breadcrumb),
 * shared `SoftwareApplication` with offers in the page's currency, and `FAQPage` only when owned (D3).
 */
import type { NodeLike } from "@/lib/schema/core/types";
import { WebPageNode } from "@/lib/schema/nodes/level1-page/WebPageNode";
import { ProductPageTemplate } from "@/lib/schema/templates/categories/ProductPageTemplate";
import type { TemplateBuildContext } from "@/lib/schema/templates/BasePageTemplate";
import { type HomePageSchemaInput } from "@/lib/schema/templates/PageSchemaInput";

export class HomeTemplate extends ProductPageTemplate<HomePageSchemaInput> {
  readonly templateId = "home" as const;

  protected override allowedPageTypes(): readonly string[] {
    return ["WebPage"];
  }

  protected override allowedPartTypes(): readonly string[] {
    return ["FAQPage"];
  }

  protected override allowsOffers(): boolean {
    return true;
  }

  /** spec: Home template · WebPage + SoftwareApplication (with offers) + optional owned FAQPage. */
  protected override async buildNodes(
    input: HomePageSchemaInput,
    { canonicalUrl, inLanguage, nodeContext }: TemplateBuildContext,
  ): Promise<readonly (NodeLike | null)[]> {
    const product = await this.buildSharedProductNode(nodeContext, {
      region: input.page.region,
      includeOffers: true,
      featureList: input.featureList,
      currencyContext: input.currencyContext,
      pricing: input.pricing,
      plans: input.plans,
    });

    const faqSection = this.buildFaqSection(nodeContext, canonicalUrl, inLanguage, input.faq);

    const webPage = new WebPageNode(
      nodeContext,
      this.buildPageShellInput(input, {
        inLanguage,
        hasBreadcrumb: false,
        about: { "@id": nodeContext.ids.organization() },
        mainEntity: { "@id": nodeContext.ids.product() },
        hasPart: faqSection?.ref() ?? undefined,
      }),
    );

    return [webPage, product, faqSection];
  }
}
