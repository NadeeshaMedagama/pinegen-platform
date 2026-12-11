/**
 * Category base T1 for editorial content templates (`Collection`, `Article`, `Author`) (spec: A6.4 · A6.6).
 *
 * Shared helpers cover `/resources` breadcrumb anchoring and `PostItemListNode` creation so
 * `CollectionTemplate` and `AuthorTemplate` share one list-building path.
 */
import type { NodeContext } from "@/lib/schema/core/SchemaNode";
import { PostItemListNode } from "@/lib/schema/nodes/level2-parts/PostItemListNode";
import { PostListItemNode } from "@/lib/schema/nodes/level3-children/PostListItemNode";
import type { CollectionPostSummary } from "@/lib/schema/services/interfaces";
import { BasePageTemplate, type BreadcrumbCrumb } from "@/lib/schema/templates/BasePageTemplate";
import type {
  ArticlePageSchemaInput,
  AuthorPageSchemaInput,
  CollectionPageSchemaInput,
} from "@/lib/schema/templates/PageSchemaInput";

export type ContentTemplateInput =
  | CollectionPageSchemaInput
  | ArticlePageSchemaInput
  | AuthorPageSchemaInput;

export abstract class ContentPageTemplate<
  TInput extends ContentTemplateInput,
> extends BasePageTemplate<TInput> {
  readonly category = "content" as const;

  /** Shared `/resources` hub crumb for collections, blog posts, and author profiles (spec: A6.4). */
  protected resourcesBreadcrumbCrumb(label = "Resources"): BreadcrumbCrumb {
    return {
      name: label,
      url: this.services.ids.absolute("/resources"),
    };
  }

  /** Resolve a post or category URL to an absolute site URL if passed as a relative path. */
  protected toAbsoluteSiteUrl(urlOrPath: string): string {
    const trimmed = urlOrPath.trim();
    if (/^https?:\/\//i.test(trimmed)) {
      return trimmed;
    }
    return this.services.ids.absolute(trimmed);
  }

  /** Build `{canonical}#itemlist` when one or more posts are present on the page (spec: ItemList · E3). */
  protected buildPostItems(
    nodeContext: NodeContext,
    posts: readonly CollectionPostSummary[],
  ): PostItemListNode | null {
    if (posts.length === 0) {
      return null;
    }
    const items = posts.map(
      (post, index) =>
        new PostListItemNode(nodeContext, {
          position: index + 1,
          name: post.title,
          url: this.toAbsoluteSiteUrl(post.url),
        }),
    );
    return new PostItemListNode(nodeContext, { items });
  }
}
