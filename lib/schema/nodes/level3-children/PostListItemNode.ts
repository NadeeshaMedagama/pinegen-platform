import { z } from "zod";
import { absoluteUrl, nonEmptyText, positiveInt } from "@/lib/schema/core/fields";
import type { JsonLd } from "@/lib/schema/core/types";
import { ListItemNode } from "@/lib/schema/nodes/level3-children/ListItemNode";

const postListItemSchema = z.object({
  position: positiveInt,
  url: absoluteUrl,
  name: nonEmptyText,
});

export type PostListItemInput = z.infer<typeof postListItemSchema>;

/**
 * One post in a collection's ItemList.
 * spec: ListItem rows (posts) · E3. url is the post's canonical URL, name the post title as shown.
 */
export class PostListItemNode extends ListItemNode<PostListItemInput> {
  protected inputSchema() {
    return postListItemSchema;
  }

  protected properties(input: PostListItemInput): JsonLd {
    return { position: input.position, url: input.url, name: input.name };
  }
}
