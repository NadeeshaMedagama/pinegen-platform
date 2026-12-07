import { z } from "zod";
import { FALLBACK_PERSON_NAME } from "@/lib/schema/config/banned";
import { absoluteUrl, nonEmptyText } from "@/lib/schema/core/fields";
import { PagePartNode } from "@/lib/schema/core/level-nodes/PagePartNode";
import { toPlainText } from "@/lib/schema/core/plainText";
import type { JsonLd } from "@/lib/schema/core/types";

const personSchema = z.object({
  /** The author page's URL: the @id and the url start with it. */
  pageUrl: absoluteUrl,
  name: nonEmptyText.refine(
    (value) => value.toLowerCase() !== FALLBACK_PERSON_NAME.toLowerCase(),
    "the fallback Person is not allowed",
  ),
  /** The bio. */
  description: z.string().transform((value) => toPlainText(value)).optional(),
  /** D8 fields: only printed when the Strapi author has them. */
  image: absoluteUrl.optional(),
  sameAs: z.array(absoluteUrl).min(1).optional(),
  jobTitle: nonEmptyText.optional(),
});

export type PersonInput = z.infer<typeof personSchema>;

/**
 * The author on an author page.
 * spec: Person rows · D8 · S21 · @id {author page}#person
 * Never the fallback Person named "PineGen AI".
 */
export class PersonNode extends PagePartNode<PersonInput> {
  protected requiresCanonical(): boolean {
    return false;
  }

  protected schemaType(): string {
    return "Person";
  }

  id(): string | undefined {
    const pageUrl = (this.input as { pageUrl?: unknown }).pageUrl;
    return typeof pageUrl === "string" && absoluteUrl.safeParse(pageUrl).success
      ? this.ctx.ids.person(pageUrl)
      : undefined;
  }

  protected inputSchema() {
    return personSchema;
  }

  protected properties(input: PersonInput): JsonLd {
    return {
      name: input.name,
      url: input.pageUrl,
      description: input.description,
      image: input.image,
      sameAs: input.sameAs,
      jobTitle: input.jobTitle,
      worksFor: { "@id": this.ctx.ids.organization() },
    };
  }
}
