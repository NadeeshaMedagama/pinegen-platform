import { PageNode } from "@/lib/schema/core/level-nodes/PageNode";

/** A plain WebPage: Home, Features, Pricing, the user manual, info pages, posts, guides (spec: A6.4). */
export class WebPageNode extends PageNode {
  protected schemaType(): string {
    return "WebPage";
  }
}
