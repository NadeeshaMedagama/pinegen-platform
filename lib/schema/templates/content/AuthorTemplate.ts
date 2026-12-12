/**
 * Author profile template (`/resources/authors/{author}`) (spec: A6.4 · A6.6 · D8 · D15 · S6 · S21).
 *
 * Emits `ProfilePage` (`mainEntity -> #person` or `#organization` per D8), 3-level `BreadcrumbList`
 * (`Home > Resources > Author`), full `Person` or author `Organization` node, and optional `ItemList`.
 */
import type { NodeLike } from "@/lib/schema/core/types";
import { ProfilePageNode } from "@/lib/schema/nodes/level1-page/ProfilePageNode";
import { AuthorOrganizationNode } from "@/lib/schema/nodes/level2-parts/AuthorOrganizationNode";
import { PersonNode } from "@/lib/schema/nodes/level2-parts/PersonNode";
import { ContentPageTemplate } from "@/lib/schema/templates/categories/ContentPageTemplate";
import type { TemplateBuildContext } from "@/lib/schema/templates/BasePageTemplate";
import type { AuthorPageSchemaInput } from "@/lib/schema/templates/PageSchemaInput";

export class AuthorTemplate extends ContentPageTemplate<AuthorPageSchemaInput> {
  readonly templateId = "author" as const;

  protected override allowedPageTypes(): readonly string[] {
    return ["ProfilePage"];
  }

  protected override allowedPartTypes(): readonly string[] {
    return ["BreadcrumbList", "Person", "Organization", "ItemList"];
  }

  /** spec: Author template · ProfilePage + BreadcrumbList + Person/Organization + optional ItemList. */
  protected override async buildNodes(
    input: AuthorPageSchemaInput,
    { canonicalUrl, inLanguage, nodeContext }: TemplateBuildContext,
  ): Promise<readonly (NodeLike | null)[]> {
    const breadcrumb = this.buildBreadcrumbList(nodeContext, input.page.region, [
      this.resourcesBreadcrumbCrumb(),
      { name: input.author.name, url: canonicalUrl },
    ]);

    const authorUrl = input.author.pageUrl
      ? this.toAbsoluteSiteUrl(input.author.pageUrl)
      : canonicalUrl;

    const authorNode: NodeLike =
      input.author.type === "Organization"
        ? new AuthorOrganizationNode(nodeContext, {
            pageUrl: authorUrl,
            name: input.author.name,
          })
        : new PersonNode(nodeContext, {
            pageUrl: authorUrl,
            name: input.author.name,
            description: input.author.bio,
            image: input.author.image,
            sameAs: input.author.sameAs ? [...input.author.sameAs] : undefined,
            jobTitle: input.author.jobTitle,
          });

    const itemList = this.buildPostItems(nodeContext, input.posts ?? []);

    const profilePage = new ProfilePageNode(nodeContext, {
      ...this.buildPageShellInput(input, {
        inLanguage,
        hasBreadcrumb: breadcrumb !== null,
        mainEntity: authorNode.ref() ?? undefined,
      }),
      dateCreated: input.page.dateCreated ?? input.author.dateCreated,
      dateModified: input.page.dateModified ?? input.author.dateModified,
    });

    return [profilePage, breadcrumb, authorNode, itemList];
  }
}
