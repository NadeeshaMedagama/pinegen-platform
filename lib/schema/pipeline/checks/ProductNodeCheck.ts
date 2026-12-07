import { stringProp, typesOf } from "@/lib/schema/core/graphWalk";
import type { JsonLd } from "@/lib/schema/core/types";
import type { CheckContext, CheckFinding, SchemaCheck } from "@/lib/schema/pipeline/checks/SchemaCheck";

/**
 * The product node only on Home, Features and Pricing, always with the id /#softwareapplication, never twice,
 * and its offers only where the template allows them (Home and Pricing).
 * spec: A10 "The product node only on home, features and pricing, always /#softwareapplication" · D2 · S4 · N3.
 */
export class ProductNodeCheck implements SchemaCheck {
  readonly name = "product-node";

  run(graph: readonly JsonLd[], { ids, rules }: CheckContext): CheckFinding[] {
    const findings: CheckFinding[] = [];
    let valid = 0;
    graph.forEach((node, nodeIndex) => {
      if (!typesOf(node).includes("SoftwareApplication")) return;
      if (rules.kind === "site" || !rules.allowsProduct) {
        findings.push(this.drop(nodeIndex, "the product node is only allowed on home, features and pricing"));
        return;
      }
      if (stringProp(node, "@id") !== ids.product()) {
        findings.push(this.drop(nodeIndex, `the product @id must be ${ids.product()}`));
        return;
      }
      valid += 1;
      if (valid > 1) {
        findings.push(this.drop(nodeIndex, "a page graph has one product node"));
        return;
      }
      if (!rules.allowsOffers && node.offers !== undefined) {
        findings.push({
          check: this.name,
          action: "dropField",
          nodeIndex,
          path: ["offers"],
          message: `offers are not allowed on the ${rules.templateId} template (Home and Pricing only)`,
        });
      }
    });
    return findings;
  }

  private drop(nodeIndex: number, message: string): CheckFinding {
    return { check: this.name, action: "dropNode", nodeIndex, path: [], message };
  }
}
