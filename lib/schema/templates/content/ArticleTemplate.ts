/**
 * Abstract T2 template for editorial articles (`BlogPostTemplate` and `GuideTemplate`)
 * (spec: A6.4 · A6.6 · D4 · D16 · R3 · S7 · S8 · S17 · S21 · S24 · S25).
 */
import type { ArticleVariant, NodeLike } from "@/lib/schema/core/types";
import { WebPageNode } from "@/lib/schema/nodes/level1-page/WebPageNode";
import { ArticleNode } from "@/lib/schema/nodes/level2-parts/ArticleNode";
import { ContentPageTemplate } from "@/lib/schema/templates/categories/ContentPageTemplate";
import type { BreadcrumbCrumb, TemplateBuildContext } from "@/lib/schema/templates/BasePageTemplate";
import type { ArticlePageSchemaInput } from "@/lib/schema/templates/PageSchemaInput";

export abstract class ArticleTemplate extends ContentPageTemplate<ArticlePageSchemaInput> {
  readonly templateId = "article" as const;
  abstract readonly variant: ArticleVariant;

  protected override allowedPageTypes(): readonly string[] {
    return ["WebPage"];
  }

  protected override allowedPartTypes(): readonly string[] {
    return ["BreadcrumbList", "BlogPosting", "Article", "FAQPage"];
  }

  /** Build variant-specific breadcrumb items (`Home > Resources > Category > Post` or `Home > Guide`). */
  protected abstract buildArticleBreadcrumbs(
    input: ArticlePageSchemaInput,
    canonicalUrl: string,
  ): readonly BreadcrumbCrumb[];

  /** Resolve variant-specific `isPartOf` category page URL (R3: only blog posts belong to `/resources/...`). */
  protected abstract resolveCategoryPageUrl(input: ArticlePageSchemaInput): string | undefined;

  /** spec: Article template · WebPage + BreadcrumbList + BlogPosting/Article + optional FAQPage. */
  protected override async buildNodes(
    input: ArticlePageSchemaInput,
    { canonicalUrl, inLanguage, nodeContext }: TemplateBuildContext,
  ): Promise<readonly (NodeLike | null)[]> {
    const trail = this.buildArticleBreadcrumbs(input, canonicalUrl);
    const breadcrumb = this.buildBreadcrumbList(nodeContext, input.page.region, trail);

    const image = this.resolveArticleImage(input, canonicalUrl);
    const categoryPageUrl = this.resolveCategoryPageUrl(input);

    const article = new ArticleNode(nodeContext, {
      variant: this.variant,
      headline: input.headline,
      description: input.articleDescription ?? input.page.description,
      image,
      datePublished: input.datePublished,
      dateModified: input.dateModified ?? input.page.dateModified ?? input.datePublished,
      author: input.author,
      categoryPageUrl,
      articleSection: input.articleSection ?? input.categoryName,
    });

    const faqSection = this.buildFaqSection(nodeContext, canonicalUrl, inLanguage, input.faq);

    const webPage = new WebPageNode(
      nodeContext,
      this.buildPageShellInput(input, {
        inLanguage,
        hasBreadcrumb: breadcrumb !== null,
        mainEntity: article.ref() ?? undefined,
        hasPart: faqSection?.ref() ?? undefined,
      }),
    );

    return [webPage, breadcrumb, article, faqSection];
  }

  /**
   * Resolve the article's cover image: absolute URL or absent (spec: Article.image · S8).
   * Never falls back to `/og.png` or `/placeholder-image.jpg`; invalid or relative unresolvable
   * URLs are logged and omitted.
   */
  private resolveArticleImage(
    input: ArticlePageSchemaInput,
    canonicalUrl: string,
  ): string | undefined {
    const raw =
      typeof input.image === "string"
        ? input.image
        : input.image?.url;
    if (!raw) {
      return undefined;
    }
    return (
      this.services.image.toAbsoluteStrapiMediaUrl(raw, {
        template: "article",
        canonicalUrl,
      }) ?? undefined
    );
  }
}
