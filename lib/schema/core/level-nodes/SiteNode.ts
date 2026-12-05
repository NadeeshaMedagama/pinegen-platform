import { SchemaNode } from "@/lib/schema/core/SchemaNode";

/** L0 site node: Organization and WebSite. Only SchemaPlatform.buildSiteGraph() creates these (spec: A6.2). */
export abstract class SiteNode<TInput extends object> extends SchemaNode<TInput> {
  readonly level = 0 as const;
}
