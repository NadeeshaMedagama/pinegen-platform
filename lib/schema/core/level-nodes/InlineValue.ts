import { SchemaNode } from "@/lib/schema/core/SchemaNode";

/** An inline value (ImageObject, ContactPoint, parent Organization): no @id, may appear at any level (spec: A6.2). */
export abstract class InlineValue<TInput extends object> extends SchemaNode<TInput> {
  readonly level = "inline" as const;

  id(): string | undefined {
    return undefined;
  }
}
