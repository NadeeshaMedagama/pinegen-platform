import { z } from "zod";
import { absoluteUrl, nonEmptyText, positiveInt } from "@/lib/schema/core/fields";
import type { JsonLd } from "@/lib/schema/core/types";
import { ListItemNode } from "@/lib/schema/nodes/level3-children/ListItemNode";

const breadcrumbItemSchema = z.object({
  position: positiveInt,
  name: nonEmptyText,
  item: absoluteUrl,
});

export type BreadcrumbItemInput = z.infer<typeof breadcrumbItemSchema>;

/**
 * One level of a breadcrumb trail.
 * spec: ListItem rows (breadcrumb) · S22 · S2
 * name is the visible label, item the absolute canonical URL of that level; the last item is the page itself.
 */
export class BreadcrumbItemNode extends ListItemNode<BreadcrumbItemInput> {
  protected inputSchema() {
    return breadcrumbItemSchema;
  }

  protected properties(input: BreadcrumbItemInput): JsonLd {
    return { position: input.position, name: input.name, item: input.item };
  }
}
