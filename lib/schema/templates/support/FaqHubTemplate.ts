/**
 * FAQ hub template (`/help-center/frequently-asked-questions` and 14 regional copies)
 * (spec: A6.4 · A6.6 · D3 · S1 · S2 · S3 · S23).
 *
 * Emits `{canonical}#webpage` typed as `FAQPage` when the URL owns the FAQ set (D3) and has items;
 * otherwise emits a plain `WebPage` without `Question` entities, plus a 2-level `BreadcrumbList`.
 */
import { resolveBreadcrumbLabels } from "@/lib/schema/config/breadcrumbs";
import type { NodeLike } from "@/lib/schema/core/types";
import { buildUniqueQuestionIdKeys } from "@/lib/schema/ids";
import { FaqHubPageNode } from "@/lib/schema/nodes/level1-page/FaqHubPageNode";
import { WebPageNode } from "@/lib/schema/nodes/level1-page/WebPageNode";
import { AnswerNode } from "@/lib/schema/nodes/level4-grandchildren/AnswerNode";
import { QuestionNode } from "@/lib/schema/nodes/level3-children/QuestionNode";
import { SupportPageTemplate } from "@/lib/schema/templates/categories/SupportPageTemplate";
import type { TemplateBuildContext } from "@/lib/schema/templates/BasePageTemplate";
import type { FaqHubPageSchemaInput } from "@/lib/schema/templates/PageSchemaInput";

export class FaqHubTemplate extends SupportPageTemplate<FaqHubPageSchemaInput> {
  readonly templateId = "faqHub" as const;

  protected override allowedPageTypes(): readonly string[] {
    return ["FAQPage", "WebPage"];
  }

  protected override allowedPartTypes(): readonly string[] {
    return ["BreadcrumbList"];
  }

  /** spec: FaqHub template · FAQPage (when owned) or plain WebPage (D3) + BreadcrumbList. */
  protected override async buildNodes(
    input: FaqHubPageSchemaInput,
    { canonicalUrl, inLanguage, nodeContext }: TemplateBuildContext,
  ): Promise<readonly (NodeLike | null)[]> {
    const labels = resolveBreadcrumbLabels(input.page.region, inLanguage);
    const breadcrumb = this.buildBreadcrumbList(
      nodeContext,
      input.page.region,
      [{ name: input.breadcrumbLabel ?? labels.faq, url: canonicalUrl }],
      labels.home,
      inLanguage,
    );

    const normalizedQuestions = input.faq.ownsFaq
      ? this.services.faq.normalizeItems(input.faq.items)
      : [];

    const shellInput = this.buildPageShellInput(input, {
      inLanguage,
      hasBreadcrumb: breadcrumb !== null,
    });

    if (input.faq.ownsFaq && normalizedQuestions.length > 0) {
      const idKeys = buildUniqueQuestionIdKeys(normalizedQuestions);
      const questions = normalizedQuestions.map(
        (item, index) =>
          new QuestionNode(nodeContext, {
            n: idKeys[index],
            name: item.question,
            acceptedAnswer: new AnswerNode(nodeContext, { text: item.answer }),
          }),
      );
      const faqPage = new FaqHubPageNode(nodeContext, {
        ...shellInput,
        questions,
      });
      return [faqPage, breadcrumb];
    }

    const plainPage = new WebPageNode(nodeContext, shellInput);
    return [plainPage, breadcrumb];
  }
}
