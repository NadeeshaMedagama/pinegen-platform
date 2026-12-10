/**
 * Info template (6 public company/support/legal pages: `/earn-credit`, `/help-center/support`,
 * `/partner-program`, `/privacy`, `/refund`, `/terms-and-conditions`) (spec: A6.4 · A6.6 · S19 · S27).
 *
 * Emits `WebPage` (with `dateModified` on legal pages), 2-level `BreadcrumbList`, and optional
 * `FAQPage` block (`/earn-credit` referral FAQ).
 */
import type { NodeLike } from "@/lib/schema/core/types";
import { WebPageNode } from "@/lib/schema/nodes/level1-page/WebPageNode";
import { CompanyPageTemplate } from "@/lib/schema/templates/categories/CompanyPageTemplate";
import type { TemplateBuildContext } from "@/lib/schema/templates/BasePageTemplate";
import type { InfoPageSchemaInput } from "@/lib/schema/templates/PageSchemaInput";

export class InfoTemplate extends CompanyPageTemplate<InfoPageSchemaInput> {
  readonly templateId = "info" as const;

  protected override allowedPageTypes(): readonly string[] {
    return ["WebPage"];
  }

  protected override allowedPartTypes(): readonly string[] {
    return ["BreadcrumbList", "FAQPage"];
  }

  /** spec: Info template · WebPage + BreadcrumbList + optional FAQPage (/earn-credit). */
  protected override async buildNodes(
    input: InfoPageSchemaInput,
    { canonicalUrl, inLanguage, nodeContext }: TemplateBuildContext,
  ): Promise<readonly (NodeLike | null)[]> {
    const breadcrumb = this.buildBreadcrumbList(nodeContext, input.page.region, [
      { name: input.breadcrumbLabel ?? input.page.title, url: canonicalUrl },
    ]);

    const faqSection = this.buildFaqSection(nodeContext, canonicalUrl, inLanguage, input.faq);

    const webPage = new WebPageNode(
      nodeContext,
      this.buildPageShellInput(input, {
        inLanguage,
        hasBreadcrumb: breadcrumb !== null,
        hasPart: faqSection?.ref() ?? undefined,
      }),
    );

    return [webPage, breadcrumb, faqSection];
  }
}
