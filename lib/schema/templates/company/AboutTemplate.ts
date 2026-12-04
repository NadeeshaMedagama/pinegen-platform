/**
 * About template (`/about-us`) (spec: A6.4 · A6.6 · R2 · S18 · S22).
 *
 * Emits `AboutPage` (`about -> #organization`, `mainEntity -> #organization`) and 2-level `BreadcrumbList`.
 */
import type { NodeLike } from "@/lib/schema/core/types";
import { AboutPageNode } from "@/lib/schema/nodes/level1-page/AboutPageNode";
import { CompanyPageTemplate } from "@/lib/schema/templates/categories/CompanyPageTemplate";
import type { TemplateBuildContext } from "@/lib/schema/templates/BasePageTemplate";
import type { AboutPageSchemaInput } from "@/lib/schema/templates/PageSchemaInput";

export class AboutTemplate extends CompanyPageTemplate<AboutPageSchemaInput> {
  readonly templateId = "about" as const;

  protected override allowedPageTypes(): readonly string[] {
    return ["AboutPage"];
  }

  protected override allowedPartTypes(): readonly string[] {
    return ["BreadcrumbList"];
  }

  /** spec: About template · AboutPage + BreadcrumbList. */
  protected override async buildNodes(
    input: AboutPageSchemaInput,
    { canonicalUrl, inLanguage, nodeContext }: TemplateBuildContext,
  ): Promise<readonly (NodeLike | null)[]> {
    const breadcrumb = this.buildBreadcrumbList(nodeContext, input.page.region, [
      { name: input.breadcrumbLabel ?? "About us", url: canonicalUrl },
    ]);

    const aboutPage = new AboutPageNode(
      nodeContext,
      this.buildPageShellInput(input, {
        inLanguage,
        hasBreadcrumb: breadcrumb !== null,
      }),
    );

    return [aboutPage, breadcrumb];
  }
}
