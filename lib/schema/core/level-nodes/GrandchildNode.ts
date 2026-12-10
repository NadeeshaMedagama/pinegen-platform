import { SchemaNode } from "@/lib/schema/core/SchemaNode";

/** L4 grandchild: Offer, Answer. Embedded in its parent (spec: A6.2). */
export abstract class GrandchildNode<TInput extends object> extends SchemaNode<TInput> {
  readonly level = 4 as const;

  id(): string | undefined {
    return undefined;
  }
}
