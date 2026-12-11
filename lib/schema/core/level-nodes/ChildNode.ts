import { SchemaNode } from "@/lib/schema/core/SchemaNode";

/** L3 child: AggregateOffer, Question, ListItem. Embedded in its parent (spec: A6.2). */
export abstract class ChildNode<TInput extends object> extends SchemaNode<TInput> {
  readonly level = 3 as const;
}
