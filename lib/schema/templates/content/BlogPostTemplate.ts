/**
 * Blog post template (`/resources/{category}/{post}`) (spec: A6.4 · A6.6 · D16 · R3).
 *
 * Emits `BlogPosting` (`isPartOf -> category URL`), 3–4 level breadcrumbs (`Home > Resources >
 * [Category] > Post`), and optional post FAQ.
 */
import type { BreadcrumbCrumb } from "@/lib/schema/templates/BasePageTemplate";
import type { ArticlePageSchemaInput } from "@/lib/schema/templates/PageSchemaInput";
import { ArticleTemplate } from "@/lib/schema/templates/content/ArticleTemplate";

export class BlogPostTemplate extends ArticleTemplate {
  readonly variant = "blogPost" as const;

  protected override buildArticleBreadcrumbs(
    input: ArticlePageSchemaInput,
    canonicalUrl: string,
  ): readonly BreadcrumbCrumb[] {
    if (input.categoryName) {
      const categoryUrl = this.toAbsoluteSiteUrl(input.categoryUrl ?? "/resources");
      return [
        this.resourcesBreadcrumbCrumb(),
        { name: input.categoryName, url: categoryUrl },
        { name: input.headline, url: canonicalUrl },
      ];
    }
    return [this.resourcesBreadcrumbCrumb(), { name: input.headline, url: canonicalUrl }];
  }

  protected override resolveCategoryPageUrl(input: ArticlePageSchemaInput): string | undefined {
    return this.toAbsoluteSiteUrl(input.categoryUrl ?? "/resources");
  }
}
