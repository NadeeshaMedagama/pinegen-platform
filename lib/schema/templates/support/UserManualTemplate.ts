/**
 * User manual template (`/help-center/user-manual` and 11 regional copies)
 * (spec: A6.4 · A6.6 · N10 · S22 · S27).
 *
 * Emits `WebPage` (`mainEntity -> #manual`), 2-level `BreadcrumbList` (`/help-center` is a
 * redirect so never a crumb), and `TechArticle` (`{canonical}#manual`, `about -> #softwareapplication`).
 */
import { resolveBreadcrumbLabels } from "@/lib/schema/config/breadcrumbs";
import type { NodeLike } from "@/lib/schema/core/types";
import { WebPageNode } from "@/lib/schema/nodes/level1-page/WebPageNode";
import { TechArticleNode } from "@/lib/schema/nodes/level2-parts/TechArticleNode";
import { SupportPageTemplate } from "@/lib/schema/templates/categories/SupportPageTemplate";
import type { TemplateBuildContext } from "@/lib/schema/templates/BasePageTemplate";
import type { UserManualPageSchemaInput } from "@/lib/schema/templates/PageSchemaInput";

export class UserManualTemplate extends SupportPageTemplate<UserManualPageSchemaInput> {
  readonly templateId = "userManual" as const;

  protected override allowedPageTypes(): readonly string[] {
    return ["WebPage"];
  }

  protected override allowedPartTypes(): readonly string[] {
    return ["BreadcrumbList", "TechArticle"];
  }

  /** spec: UserManual template · WebPage + BreadcrumbList + TechArticle. */
  protected override async buildNodes(
    input: UserManualPageSchemaInput,
    { canonicalUrl, inLanguage, nodeContext }: TemplateBuildContext,
  ): Promise<readonly (NodeLike | null)[]> {
    const resolvedImage = this.services.image.ogImage(
      input.image ?? input.page.ogImage,
    ).url;

    const manual = new TechArticleNode(nodeContext, {
      headline: input.headline,
      description: input.manualDescription ?? input.page.description,
      image: resolvedImage,
      datePublished: input.datePublished,
      dateModified: input.page.dateModified,
      inLanguage,
    });

    const labels = resolveBreadcrumbLabels(input.page.region, inLanguage);
    const breadcrumb = this.buildBreadcrumbList(
      nodeContext,
      input.page.region,
      [
        {
          name: input.breadcrumbLabel ?? labels.userManual,
          url: canonicalUrl,
        },
      ],
      labels.home,
      inLanguage,
    );

    const webPage = new WebPageNode(
      nodeContext,
      this.buildPageShellInput(input, {
        inLanguage,
        hasBreadcrumb: breadcrumb !== null,
        mainEntity: manual.ref() ?? undefined,
      }),
    );

    return [webPage, breadcrumb, manual];
  }
}
