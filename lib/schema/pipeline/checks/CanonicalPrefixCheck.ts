import { stringProp } from "@/lib/schema/core/graphWalk";
import type { JsonLd } from "@/lib/schema/core/types";
import type { CheckContext, CheckFinding, SchemaCheck } from "@/lib/schema/pipeline/checks/SchemaCheck";

/**
 * Every page-specific @id starts with the page's canonical URL, and the page node's url is exactly the canonical URL.
 * spec: A10 "Every page url and @id starts with the canonical URL" · R1 · S2.
 * Site-wide ids are exempt. This covers the top-level nodes only, not links to other pages (A6.2, DECISIONS A6 note 2).
 */
export class CanonicalPrefixCheck implements SchemaCheck {
  readonly name = "canonical-prefix";

  run(graph: readonly JsonLd[], { ids, rules }: CheckContext): CheckFinding[] {
    if (rules.kind !== "page") return [];
    const base = ids.pageBase(rules.canonicalUrl);
    const findings: CheckFinding[] = [];
    graph.forEach((node, nodeIndex) => {
      const id = stringProp(node, "@id");
      if (id === undefined) return;
      if (!ids.isSiteWide(id) && !id.startsWith(base)) {
        findings.push(this.drop(nodeIndex, `@id ${id} does not start with the canonical URL ${base}`));
        return;
      }
      const url = stringProp(node, "url");
      if (id.endsWith("#webpage") && url !== undefined && url !== base) {
        findings.push(this.drop(nodeIndex, `the page url ${url} is not exactly the canonical URL ${base}`));
      }
    });
    return findings;
  }

  private drop(nodeIndex: number, message: string): CheckFinding {
    return { check: this.name, action: "dropNode", nodeIndex, path: [], message };
  }
}
