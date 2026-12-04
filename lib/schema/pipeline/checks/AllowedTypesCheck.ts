import { stringProp, typesOf } from "@/lib/schema/core/graphWalk";
import type { JsonLd } from "@/lib/schema/core/types";
import type { CheckContext, CheckFinding, SchemaCheck } from "@/lib/schema/pipeline/checks/SchemaCheck";

const SITE_TYPES: readonly string[] = ["Organization", "WebSite"];

/**
 * Only the template's allowed L1 and L2 types (spec: A6.4 table; A10 "Only the template's allowed L1 and L2 types").
 * The product node is decided by ProductNodeCheck. A page node (@id ends with #webpage) is checked against pageTypes,
 * every other top-level node against partTypes.
 */
export class AllowedTypesCheck implements SchemaCheck {
  readonly name = "allowed-types";

  run(graph: readonly JsonLd[], { rules }: CheckContext): CheckFinding[] {
    const findings: CheckFinding[] = [];
    graph.forEach((node, nodeIndex) => {
      const type = typesOf(node)[0] ?? "";
      if (rules.kind === "site") {
        if (!SITE_TYPES.includes(type)) findings.push(this.drop(nodeIndex, `the root script may only hold Organization and WebSite, not ${type || "an untyped node"}`));
        return;
      }
      if (type === "SoftwareApplication") return;
      const isPage = (stringProp(node, "@id") ?? "").endsWith("#webpage");
      const allowed = isPage ? rules.pageTypes : rules.partTypes;
      if (!allowed.includes(type)) {
        findings.push(
          this.drop(nodeIndex, `${type || "an untyped node"} is not an allowed ${isPage ? "page node" : "page part"} on the ${rules.templateId} template`),
        );
      }
    });
    return findings;
  }

  private drop(nodeIndex: number, message: string): CheckFinding {
    return { check: this.name, action: "dropNode", nodeIndex, path: [], message };
  }
}
