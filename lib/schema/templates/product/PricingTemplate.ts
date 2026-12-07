/**
 * Pricing template (`/pricing` and 14 regional pricing pages) (spec: A6.4 · A6.6 · D2 · D3 · D6 · D14).
 *
 * Emits `WebPage` (`mainEntity -> #softwareapplication`, `hasPart -> #faq` if owned, no `about`),
 * `BreadcrumbList`, shared `SoftwareApplication` with currency-matched `offers`, and optional `FAQPage`.
 */
import { resolveBreadcrumbLabels } from "@/lib/schema/config/breadcrumbs";
import type { NodeLike } from "@/lib/schema/core/types";
import { WebPageNode } from "@/lib/schema/nodes/level1-page/WebPageNode";
import { ProductPageTemplate } from "@/lib/schema/templates/categories/ProductPageTemplate";
import type { TemplateBuildContext } from "@/lib/schema/templates/BasePageTemplate";
import type { PricingPageSchemaInput } from "@/lib/schema/templates/PageSchemaInput";

export class PricingTemplate extends ProductPageTemplate<PricingPageSchemaInput> {
  readonly templateId = "pricing" as const;

  protected override allowedPageTypes(): readonly string[] {
    return ["WebPage"];
  }

  protected override allowedPartTypes(): readonly string[] {
    return ["BreadcrumbList", "FAQPage"];
  }

  protected override allowsOffers(): boolean {
    return true;
  }

  /** spec: Pricing template · WebPage + BreadcrumbList + SoftwareApplication (with offers) + optional owned FAQPage. */
  protected override async buildNodes(
    input: PricingPageSchemaInput,
    { canonicalUrl, inLanguage, nodeContext }: TemplateBuildContext,
  ): Promise<readonly (NodeLike | null)[]> {
    const labels = resolveBreadcrumbLabels(input.page.region, inLanguage);
    const breadcrumb = this.buildBreadcrumbList(
      nodeContext,
      input.page.region,
      [{ name: input.breadcrumbLabel ?? labels.pricing, url: canonicalUrl }],
      labels.home,
      inLanguage,
    );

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
        hasBreadcrumb: breadcrumb !== null,
        mainEntity: { "@id": nodeContext.ids.product() },
        hasPart: faqSection?.ref() ?? undefined,
      }),
    );

    return [webPage, breadcrumb, product, faqSection];
  }
}
