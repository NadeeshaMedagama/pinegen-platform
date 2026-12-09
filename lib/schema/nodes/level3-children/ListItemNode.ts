import { ChildNode } from "@/lib/schema/core/level-nodes/ChildNode";

/**
 * Base of every ListItem (L3): inside a BreadcrumbList or an ItemList. It has no @id and a 1-based integer position.
 * spec: ListItem rows · S22
 */
export abstract class ListItemNode<TInput extends { position: number }> extends ChildNode<TInput> {
  protected schemaType(): string {
    return "ListItem";
  }

  id(): string | undefined {
    return undefined;
  }
}
