import { z } from "zod";
import { nodeOfLevel, nonEmptyText } from "@/lib/schema/core/fields";
import type { JsonLd } from "@/lib/schema/core/types";
import { ItemListNode } from "@/lib/schema/nodes/level2-parts/ItemListNode";

const featuresItemListSchema = z.object({
  /** The page H1: the features CMS h1, else metaTitle, else "PineGen AI Features". */
  name: nonEmptyText,
  /** One FeatureListItemNode per visible section, in page order. */
  items: z.array(nodeOfLevel(3)).min(1),
});

export type FeaturesItemListInput = z.infer<typeof featuresItemListSchema>;

/**
 * The generated list of the /features sections.
 * spec: ItemList rows (features) · D10 · N2 · @id {canonical}#features-list. Never a description on the list itself.
 */
export class FeaturesItemListNode extends ItemListNode<FeaturesItemListInput> {
  id(): string | undefined {
    const canonical = this.canonical();
    return canonical === undefined ? undefined : this.ctx.ids.featuresList(canonical);
  }

  protected inputSchema() {
    return featuresItemListSchema;
  }

  protected properties(input: FeaturesItemListInput): JsonLd | null {
    const list = this.listProperties(input.items);
    if (list === null) return null;
    return { name: input.name, numberOfItems: list.numberOfItems, itemListElement: list.itemListElement };
  }
}
