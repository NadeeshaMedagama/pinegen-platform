import { PageNode } from "@/lib/schema/core/level-nodes/PageNode";

/** The /resources hub and the category pages. spec: WebPage rows · S6 · E3. mainEntity links to #itemlist. */
export class CollectionPageNode extends PageNode {
  protected schemaType(): string {
    return "CollectionPage";
  }
}
