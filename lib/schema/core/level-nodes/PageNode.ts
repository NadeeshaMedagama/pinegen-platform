import { z } from "zod";
import { isoDate, languageTag, link, nonEmptyText } from "@/lib/schema/core/fields";
import { SchemaNode } from "@/lib/schema/core/SchemaNode";
import type { JsonLd } from "@/lib/schema/core/types";
import { ImageObjectValue, imageObjectSchema } from "@/lib/schema/nodes/inline/ImageObjectValue";

/** The properties every page node shares (spec: WebPage rows). Subclasses extend this shape. */
export const pageNodeShape = {
  /** The meta title (spec: WebPage.name). */
  name: nonEmptyText,
  /** The meta description. */
  description: nonEmptyText,
  /** The language of the content the page renders (A9). */
  inLanguage: languageTag,
  /** True on every page except Home: links to {canonical}#breadcrumb (S22). */
  hasBreadcrumb: z.boolean().optional(),
  /** The page's og:image with its size (E4). */
  primaryImage: imageObjectSchema.optional(),
  /** Only a real creation date from Strapi/CMS when applicable (e.g. ProfilePage; spec: v8 · Q5). */
  dateCreated: isoDate.optional(),
  /** Only a real update date, never the build or request time (N23). */
  dateModified: isoDate.optional(),
  about: link.optional(),
  mainEntity: z.union([link, z.array(link).min(1)]).optional(),
  hasPart: link.optional(),
};

export const pageNodeSchema = z.object(pageNodeShape);

export type PageNodeInput = z.infer<typeof pageNodeSchema>;

/**
 * L1 page node: exactly one per page graph, with the id {canonical}#webpage. Everything else hangs off it.
 * spec: WebPage rows · R1 · R2 · S2 · S3 · S22 · N23
 * Never publisher or mainEntityOfPage. The hooks about(), mainEntity() and hasPart() let a page type decide its links.
 */
export abstract class PageNode<TInput extends PageNodeInput = PageNodeInput> extends SchemaNode<TInput> {
  readonly level = 1 as const;

  protected requiresCanonical(): boolean {
    return true;
  }

  id(): string | undefined {
    const canonical = this.canonical();
    return canonical === undefined ? undefined : this.ctx.ids.page(canonical);
  }

  protected inputSchema(): z.ZodType<TInput> {
    return pageNodeSchema as unknown as z.ZodType<TInput>;
  }

  /** spec: WebPage.about. Default: the input's link. */
  protected about(input: TInput): unknown {
    return input.about;
  }

  /** spec: WebPage.mainEntity. Default: the input's link. */
  protected mainEntity(input: TInput): unknown {
    return input.mainEntity;
  }

  /** spec: WebPage.hasPart. Default: the input's link. */
  protected hasPart(input: TInput): unknown {
    return input.hasPart;
  }

  protected properties(input: TInput): JsonLd {
    const canonical = this.canonical() ?? "";
    return {
      url: canonical,
      name: input.name,
      description: input.description,
      inLanguage: input.inLanguage,
      isPartOf: { "@id": this.ctx.ids.website() },
      breadcrumb: input.hasBreadcrumb ? { "@id": this.ctx.ids.breadcrumb(canonical) } : undefined,
      primaryImageOfPage: input.primaryImage ? new ImageObjectValue(this.ctx, input.primaryImage) : undefined,
      about: this.about(input),
      mainEntity: this.mainEntity(input),
      hasPart: this.hasPart(input),
      dateCreated: input.dateCreated,
      dateModified: input.dateModified,
    };
  }
}
