import { z } from "zod";
import { languageTag, nodeOfLevel } from "@/lib/schema/core/fields";
import { PagePartNode } from "@/lib/schema/core/level-nodes/PagePartNode";
import type { JsonLd } from "@/lib/schema/core/types";

const faqSectionSchema = z.object({
  inLanguage: languageTag,
  /** The QuestionNodes, exactly as rendered in the server HTML. */
  questions: z.array(nodeOfLevel(3)).min(1),
});

export type FaqSectionInput = z.infer<typeof faqSectionSchema>;

/**
 * An FAQ section of a page that owns its FAQ (D3).
 * spec: FAQPage rows (section) · S1 · S13 · S23 · @id {canonical}#faq
 * Never url, name, about, publisher or category ItemLists.
 */
export class FaqSectionNode extends PagePartNode<FaqSectionInput> {
  protected schemaType(): string {
    return "FAQPage";
  }

  id(): string | undefined {
    const canonical = this.canonical();
    return canonical === undefined ? undefined : this.ctx.ids.faq(canonical);
  }

  protected inputSchema() {
    return faqSectionSchema;
  }

  protected properties(input: FaqSectionInput): JsonLd {
    const canonical = this.canonical() ?? "";
    return {
      isPartOf: { "@id": this.ctx.ids.page(canonical) },
      inLanguage: input.inLanguage,
      mainEntity: input.questions,
    };
  }
}
