import { PageNode, type PageNodeInput } from "@/lib/schema/core/level-nodes/PageNode";

/** The Contact page. spec: WebPage rows · S27 · N26. about defaults to the site Organization (its contactPoint). */
export class ContactPageNode extends PageNode {
  protected schemaType(): string {
    return "ContactPage";
  }

  protected about(input: PageNodeInput): unknown {
    return input.about ?? { "@id": this.ctx.ids.organization() };
  }
}
