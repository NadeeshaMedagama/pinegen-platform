import { SchemaNode } from "@/lib/schema/core/SchemaNode";

/** L5 leaf: UnitPriceSpecification. Embedded in its parent (spec: A6.2). */
export abstract class LeafNode<TInput extends object> extends SchemaNode<TInput> {
  readonly level = 5 as const;

  id(): string | undefined {
    return undefined;
  }
}
