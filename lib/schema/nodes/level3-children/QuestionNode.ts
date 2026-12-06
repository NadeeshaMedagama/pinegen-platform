import { z } from "zod";
import { nodeOfLevel, nonEmptyText, positiveInt } from "@/lib/schema/core/fields";
import { ChildNode } from "@/lib/schema/core/level-nodes/ChildNode";
import type { JsonLd } from "@/lib/schema/core/types";

const questionSchema = z.object({
  /** Question identifier key (CMS id, question-text hash, or 1-based position); part of the @id (spec: v8 · Q5). */
  n: z.union([positiveInt, nonEmptyText]),
  name: nonEmptyText,
  acceptedAnswer: nodeOfLevel(4),
});

export type QuestionInput = z.infer<typeof questionSchema>;

/**
 * One FAQ question, inside FAQPage.mainEntity.
 * spec: Question rows · S2 · S23 · v8. @id is {canonical}#faq-question-{key}. Never subjectOf.
 */
export class QuestionNode extends ChildNode<QuestionInput> {
  protected requiresCanonical(): boolean {
    return true;
  }

  protected schemaType(): string {
    return "Question";
  }

  id(): string | undefined {
    const canonical = this.canonical();
    const n = (this.input as { n?: unknown }).n;
    if (canonical === undefined) return undefined;
    if (typeof n === "number" && Number.isInteger(n) && n >= 1) {
      return this.ctx.ids.question(canonical, n);
    }
    if (typeof n === "string" && n.trim().length > 0) {
      return this.ctx.ids.question(canonical, n.trim());
    }
    return undefined;
  }

  protected inputSchema() {
    return questionSchema;
  }

  protected properties(input: QuestionInput): JsonLd {
    return { name: input.name, acceptedAnswer: input.acceptedAnswer };
  }
}
