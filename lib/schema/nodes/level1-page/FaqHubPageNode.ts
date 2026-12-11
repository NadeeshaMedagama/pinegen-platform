import { z } from "zod";
import { nodeOfLevel } from "@/lib/schema/core/fields";
import { PageNode, pageNodeSchema } from "@/lib/schema/core/level-nodes/PageNode";

const faqHubSchema = pageNodeSchema.extend({
  /** The QuestionNodes in the server HTML at load (only the category shown at load, S1). */
  questions: z.array(nodeOfLevel(3)).min(1),
});

export type FaqHubInput = z.infer<typeof faqHubSchema>;

/**
 * The FAQ hub: the page node itself is the FAQPage, so there is one page node (S23).
 * spec: FAQPage rows (hub) · S1 · S2 · S3 · S23. On a regional English copy the template uses a plain WebPage (D3).
 */
export class FaqHubPageNode extends PageNode<FaqHubInput> {
  protected schemaType(): string {
    return "FAQPage";
  }

  protected inputSchema() {
    return faqHubSchema;
  }

  protected mainEntity(input: FaqHubInput): unknown {
    return input.questions;
  }
}
