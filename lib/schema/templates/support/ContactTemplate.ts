/**
 * Contact template (`/help-center/contact-us` and 14 regional contact pages)
 * (spec: A6.4 · A6.6 · D3 · N26 · N27 · S27).
 *
 * Emits `ContactPage` (`about -> #organization`, `hasPart -> #faq` if owned),
 * 2-level `BreadcrumbList`, and optional owned `FAQPage` block.
 */
import { resolveBreadcrumbLabels } from "@/lib/schema/config/breadcrumbs";
import type { NodeLike } from "@/lib/schema/core/types";
import { ContactPageNode } from "@/lib/schema/nodes/level1-page/ContactPageNode";
import { SupportPageTemplate } from "@/lib/schema/templates/categories/SupportPageTemplate";
import type { TemplateBuildContext } from "@/lib/schema/templates/BasePageTemplate";
import type { ContactPageSchemaInput } from "@/lib/schema/templates/PageSchemaInput";

export class ContactTemplate extends SupportPageTemplate<ContactPageSchemaInput> {
  readonly templateId = "contact" as const;

  protected override allowedPageTypes(): readonly string[] {
    return ["ContactPage"];
  }

  protected override allowedPartTypes(): readonly string[] {
    return ["BreadcrumbList", "FAQPage"];
  }

  /** spec: Contact template · ContactPage + BreadcrumbList + optional owned FAQPage. */
  protected override async buildNodes(
    input: ContactPageSchemaInput,
    { canonicalUrl, inLanguage, nodeContext }: TemplateBuildContext,
  ): Promise<readonly (NodeLike | null)[]> {
    const labels = resolveBreadcrumbLabels(input.page.region, inLanguage);
    const breadcrumb = this.buildBreadcrumbList(
      nodeContext,
      input.page.region,
      [{ name: input.breadcrumbLabel ?? labels.contactUs, url: canonicalUrl }],
      labels.home,
      inLanguage,
    );

    const faqSection = this.buildFaqSection(nodeContext, canonicalUrl, inLanguage, input.faq);

    const contactPage = new ContactPageNode(
      nodeContext,
      this.buildPageShellInput(input, {
        inLanguage,
        hasBreadcrumb: breadcrumb !== null,
        hasPart: faqSection?.ref() ?? undefined,
      }),
    );

    return [contactPage, breadcrumb, faqSection];
  }
}
