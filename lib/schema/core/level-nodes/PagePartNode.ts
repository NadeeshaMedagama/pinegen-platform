import { SchemaNode } from "@/lib/schema/core/SchemaNode";

/**
 * L2 page part: a top-level entry of the page graph with the id {canonical}#{fragment}
 * (the product node and the author nodes override this). Spec: A6.2.
 */
export abstract class PagePartNode<TInput extends object> extends SchemaNode<TInput> {
  readonly level = 2 as const;

  protected requiresCanonical(): boolean {
    return true;
  }
}
