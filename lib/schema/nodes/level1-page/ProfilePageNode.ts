import { PageNode } from "@/lib/schema/core/level-nodes/PageNode";

/** An author page. spec: WebPage rows · D8 · D15. mainEntity links to the Person (#person). */
export class ProfilePageNode extends PageNode {
  protected schemaType(): string {
    return "ProfilePage";
  }
}
