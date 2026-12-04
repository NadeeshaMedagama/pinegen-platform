import { z } from "zod";
import { toPlainText } from "@/lib/schema/core/plainText";
import { GrandchildNode } from "@/lib/schema/core/level-nodes/GrandchildNode";
import type { JsonLd } from "@/lib/schema/core/types";

const answerSchema = z.object({
  text: z
    .string()
    .transform((value) => toPlainText(value))
    .pipe(z.string().min(1, "must not be empty")),
});

export type AnswerInput = z.infer<typeof answerSchema>;

/**
 * L4 grandchild inside Question.acceptedAnswer.
 * spec: Answer.text · S25. The text is plain: HTML and Markdown are removed by the one shared helper.
 */
export class AnswerNode extends GrandchildNode<AnswerInput> {
  protected schemaType(): string {
    return "Answer";
  }

  protected inputSchema() {
    return answerSchema;
  }

  protected properties(input: AnswerInput): JsonLd {
    return { text: input.text };
  }
}
