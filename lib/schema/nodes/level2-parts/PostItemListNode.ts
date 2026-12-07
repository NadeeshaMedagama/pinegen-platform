import { z } from "zod";
import { nodeOfLevel } from "@/lib/schema/core/fields";
import type { JsonLd } from "@/lib/schema/core/types";
import { ItemListNode } from "@/lib/schema/nodes/level2-parts/ItemListNode";

const postItemListSchema = z.object({
  /** One PostListItemNode per post in the server HTML. */
  items: z.array(nodeOfLevel(3)).min(1),
});

export type PostItemListInput = z.infer<typeof postItemListSchema>;

/**
 * The list of posts on a collection page (or an author page).
 * spec: ItemList rows (posts) · E3 · @id {canonical}#itemlist
 */
export class PostItemListNode extends ItemListNode<PostItemListInput> {
  id(): string | undefined {
    const canonical = this.canonical();
    return canonical === undefined ? undefined : this.ctx.ids.itemList(canonical);
  }

  protected inputSchema() {
    return postItemListSchema;
  }

  protected properties(input: PostItemListInput): JsonLd | null {
    return this.listProperties(input.items);
  }
}
