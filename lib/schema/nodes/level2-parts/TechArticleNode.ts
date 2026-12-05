import { z } from "zod";
import { absoluteUrl, isoDate, languageTag, nonEmptyText } from "@/lib/schema/core/fields";
import { PagePartNode } from "@/lib/schema/core/level-nodes/PagePartNode";
import type { JsonLd } from "@/lib/schema/core/types";

const techArticleSchema = z.object({
  /** The visible H1: the manual CMS h1, else "User Manual" ("Manuel PineGen AI" on /fr). */
  headline: nonEmptyText,
  /** The meta description. */
  description: nonEmptyText,
  /** The manual page's og:image URL (spec: v8 · Q5). */
  image: absoluteUrl.optional(),
  /** The manual CMS row's publishedAt, else createdAt (spec: v8 · Q5 · D16). */
  datePublished: isoDate.optional(),
  /** The manual CMS row's updatedAt (N23). */
  dateModified: isoDate.optional(),
  /** The manual's real language. */
  inLanguage: languageTag,
});

export type TechArticleInput = z.infer<typeof techArticleSchema>;

/**
 * The user manual as a TechArticle.
 * spec: TechArticle rows · S27 · N23 · v8 · @id {canonical}#manual. Never hasPart per section.
 */
export class TechArticleNode extends PagePartNode<TechArticleInput> {
  protected schemaType(): string {
    return "TechArticle";
  }

  id(): string | undefined {
    const canonical = this.canonical();
    return canonical === undefined ? undefined : this.ctx.ids.manual(canonical);
  }

  protected inputSchema() {
    return techArticleSchema;
  }

  protected properties(input: TechArticleInput): JsonLd {
    const organization = { "@id": this.ctx.ids.organization() };
    return {
      headline: input.headline,
      description: input.description,
      image: input.image,
      about: { "@id": this.ctx.ids.product() },
      author: organization,
      publisher: organization,
      datePublished: input.datePublished,
      dateModified: input.dateModified,
      inLanguage: input.inLanguage,
      mainEntityOfPage: { "@id": this.ctx.ids.page(this.canonical() ?? "") },
    };
  }
}
