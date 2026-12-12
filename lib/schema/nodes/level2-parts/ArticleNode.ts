import { z } from "zod";
import { CONTENT_LANGUAGE } from "@/lib/schema/config/brand";
import { FALLBACK_PERSON_NAME } from "@/lib/schema/config/banned";
import { absoluteUrl, isoDate, nonEmptyText } from "@/lib/schema/core/fields";
import { PagePartNode } from "@/lib/schema/core/level-nodes/PagePartNode";
import { toPlainText } from "@/lib/schema/core/plainText";
import type { JsonLd } from "@/lib/schema/core/types";

/**
 * Who wrote the article (spec: Article.author · S21 · D8 · N29):
 * - person / organization: a Strapi author with an author page → inline {@id, name, url}
 * - name: a byline that exists only in the post text → a Person with the name only (P0-8)
 * - none: no author at all → a reference to the site Organization
 */
export const articleAuthorSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("person"), pageUrl: absoluteUrl, name: nonEmptyText }),
  z.object({ kind: z.literal("organization"), pageUrl: absoluteUrl, name: nonEmptyText }),
  z.object({ kind: z.literal("name"), name: nonEmptyText }),
  z.object({ kind: z.literal("none") }),
]);

export type ArticleAuthor = z.infer<typeof articleAuthorSchema>;

export const articleAuthorInputSchema = z.union([
  articleAuthorSchema,
  z.array(articleAuthorSchema).min(1).readonly(),
]);

export type ArticleAuthorInput = ArticleAuthor | readonly ArticleAuthor[];

function isArticleAuthorList(
  value: ArticleAuthorInput,
): value is readonly ArticleAuthor[] {
  return Array.isArray(value);
}

const articleSchema = z.object({
  variant: z.enum(["blogPost", "guide"]),
  /** The visible H1: the Strapi title, not the metatitle (S7). */
  headline: nonEmptyText,
  /** Strapi metadescription; HTML, Markdown and stray whitespace are removed (N15). */
  description: z.string().transform((value) => toPlainText(value)).optional(),
  /** The absolute cover URL. A relative or invalid one is dropped and logged (S8). */
  image: absoluteUrl.optional(),
  /** publishedAt, else createdAt (D16). */
  datePublished: isoDate.optional(),
  /** Strapi updatedAt. */
  dateModified: isoDate.optional(),
  author: articleAuthorInputSchema.optional(),
  /** Posts only: the category page's canonical URL, for isPartOf (R3). */
  categoryPageUrl: absoluteUrl.optional(),
  /** Posts only: the category's display name. */
  articleSection: nonEmptyText.optional(),
});

export type ArticleInput = z.infer<typeof articleSchema>;

/**
 * A blog post (BlogPosting) or a learn-in-depth guide (Article).
 * spec: Article rows · S7 · S8 · S20 · S21 · R3 · D4 · D16 · @id {canonical}#article
 * No HowTo and no Speakable.
 */
export class ArticleNode extends PagePartNode<ArticleInput> {
  protected schemaType(input: ArticleInput): string {
    return input.variant === "blogPost" ? "BlogPosting" : "Article";
  }

  id(): string | undefined {
    const canonical = this.canonical();
    return canonical === undefined ? undefined : this.ctx.ids.article(canonical);
  }

  protected inputSchema() {
    return articleSchema;
  }

  protected properties(input: ArticleInput): JsonLd {
    const canonical = this.canonical() ?? "";
    const isPost = input.variant === "blogPost";
    return {
      url: canonical,
      headline: input.headline,
      description: input.description,
      image: input.image,
      datePublished: input.datePublished,
      dateModified: input.dateModified,
      author: this.authorValue(input.author),
      publisher: { "@id": this.ctx.ids.organization() },
      mainEntityOfPage: { "@id": this.ctx.ids.page(canonical) },
      isPartOf: isPost ? this.categoryLink(input.categoryPageUrl) : { "@id": this.ctx.ids.website() },
      articleSection: isPost ? input.articleSection : undefined,
      inLanguage: CONTENT_LANGUAGE,
    };
  }

  private categoryLink(categoryPageUrl: string | undefined): JsonLd | undefined {
    return categoryPageUrl === undefined ? undefined : { "@id": this.ctx.ids.page(categoryPageUrl) };
  }

  private authorValue(author: ArticleAuthorInput | undefined): JsonLd | JsonLd[] {
    const organization = { "@id": this.ctx.ids.organization() };
    if (author === undefined) return organization;
    if (!isArticleAuthorList(author)) {
      return this.singleAuthorValue(author) ?? organization;
    }

    const resolved: JsonLd[] = [];
    const seen = new Set<string>();
    for (const entry of author) {
      const item = this.singleAuthorValue(entry);
      if (!item) continue;
      const key =
        typeof item["@id"] === "string"
          ? item["@id"]
          : typeof item.name === "string"
            ? item.name.toLowerCase()
            : JSON.stringify(item);
      if (seen.has(key)) continue;
      seen.add(key);
      resolved.push(item);
    }

    if (resolved.length === 0) return organization;
    return resolved.length === 1 ? resolved[0] : resolved;
  }

  private singleAuthorValue(author: ArticleAuthor): JsonLd | null {
    if (author.kind === "none") return null;
    if (author.name.toLowerCase() === FALLBACK_PERSON_NAME.toLowerCase()) {
      this.report("warn", "author replaced by the Organization: the fallback Person is not allowed", "author");
      return null;
    }
    switch (author.kind) {
      case "person":
        return { "@type": "Person", "@id": this.ctx.ids.person(author.pageUrl), name: author.name, url: author.pageUrl };
      case "organization":
        return {
          "@type": "Organization",
          "@id": this.ctx.ids.authorOrganization(author.pageUrl),
          name: author.name,
          url: author.pageUrl,
        };
      default:
        return { "@type": "Person", name: author.name };
    }
  }
}
