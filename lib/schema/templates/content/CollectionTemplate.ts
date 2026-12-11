/**
 * Collection template (`/resources` and `/resources/{category}`) (spec: A6.4 · A6.6 · E3 · S6 · S22 · S27).
 *
 * Emits `CollectionPage` (with its own canonical URL and `mainEntity -> #itemlist` when posts exist),
 * 2- or 3-level `BreadcrumbList`, and `PostItemList` (`{canonical}#itemlist`).
 */
import type { NodeLike } from "@/lib/schema/core/types";
import { CollectionPageNode } from "@/lib/schema/nodes/level1-page/CollectionPageNode";
import { ContentPageTemplate } from "@/lib/schema/templates/categories/ContentPageTemplate";
import type { TemplateBuildContext } from "@/lib/schema/templates/BasePageTemplate";
import type { CollectionPageSchemaInput } from "@/lib/schema/templates/PageSchemaInput";

export class CollectionTemplate extends ContentPageTemplate<CollectionPageSchemaInput> {
  readonly templateId = "collection" as const;

  protected override allowedPageTypes(): readonly string[] {
    return ["CollectionPage"];
  }

  protected override allowedPartTypes(): readonly string[] {
    return ["BreadcrumbList", "ItemList"];
  }

  /** spec: Collection template · CollectionPage + BreadcrumbList (2–3 levels) + optional ItemList. */
  protected override async buildNodes(
    input: CollectionPageSchemaInput,
    { canonicalUrl, inLanguage, nodeContext }: TemplateBuildContext,
  ): Promise<readonly (NodeLike | null)[]> {
    const trail = input.categoryName
      ? [
          this.resourcesBreadcrumbCrumb(),
          { name: input.breadcrumbLabel ?? input.categoryName, url: canonicalUrl },
        ]
      : [{ name: input.breadcrumbLabel ?? "Resources", url: canonicalUrl }];

    const breadcrumb = this.buildBreadcrumbList(nodeContext, input.page.region, trail);
    const itemList = this.buildPostItems(nodeContext, input.posts);

    const collectionPage = new CollectionPageNode(
      nodeContext,
      this.buildPageShellInput(input, {
        inLanguage,
        hasBreadcrumb: breadcrumb !== null,
        mainEntity: itemList?.ref() ?? undefined,
      }),
    );

    return [collectionPage, breadcrumb, itemList];
  }
}
