import { PageNode, type PageNodeInput } from "@/lib/schema/core/level-nodes/PageNode";

/** The About page. spec: WebPage rows · S18. about and mainEntity default to the site Organization (A6.4). */
export class AboutPageNode extends PageNode {
  protected schemaType(): string {
    return "AboutPage";
  }

  protected about(input: PageNodeInput): unknown {
    return input.about ?? { "@id": this.ctx.ids.organization() };
  }

  protected mainEntity(input: PageNodeInput): unknown {
    return input.mainEntity ?? { "@id": this.ctx.ids.organization() };
  }
}
