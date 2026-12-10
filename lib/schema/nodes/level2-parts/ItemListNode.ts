import { PagePartNode } from "@/lib/schema/core/level-nodes/PagePartNode";
import type { JsonLd, NodeLike } from "@/lib/schema/core/types";

export type ListProperties = {
  itemListElement: JsonLd[];
  numberOfItems: number;
};

/**
 * Base of the two ItemLists (posts and features). numberOfItems is counted from the items that were built,
 * never typed (spec: ItemList.numberOfItems). A list with no item is no list.
 */
export abstract class ItemListNode<TInput extends { items: NodeLike[] }> extends PagePartNode<TInput> {
  protected schemaType(): string {
    return "ItemList";
  }

  protected listProperties(items: readonly NodeLike[]): ListProperties | null {
    const built = items.map((item) => item.toJsonLd()).filter((json): json is JsonLd => json !== null);
    return built.length === 0 ? null : { itemListElement: built, numberOfItems: built.length };
  }
}
