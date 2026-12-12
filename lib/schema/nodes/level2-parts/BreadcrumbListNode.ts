import { z } from "zod";
import { nodeOfLevel } from "@/lib/schema/core/fields";
import { PagePartNode } from "@/lib/schema/core/level-nodes/PagePartNode";
import type { JsonLd } from "@/lib/schema/core/types";

const breadcrumbListSchema = z.object({
  /** The BreadcrumbItemNodes, first level first. The last one is the page itself. */
  items: z.array(nodeOfLevel(3)).min(1),
});

export type BreadcrumbListInput = z.infer<typeof breadcrumbListSchema>;

/**
 * The breadcrumb trail of a page (every page except Home).
 * spec: BreadcrumbList rows · S22 · @id {canonical}#breadcrumb
 */
export class BreadcrumbListNode extends PagePartNode<BreadcrumbListInput> {
  protected schemaType(): string {
    return "BreadcrumbList";
  }

  id(): string | undefined {
    const canonical = this.canonical();
    return canonical === undefined ? undefined : this.ctx.ids.breadcrumb(canonical);
  }

  protected inputSchema() {
    return breadcrumbListSchema;
  }

  protected properties(input: BreadcrumbListInput): JsonLd {
    return { itemListElement: input.items };
  }
}
