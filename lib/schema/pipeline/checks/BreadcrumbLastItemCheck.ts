import { isRecord, type JsonLd } from "@/lib/schema/core/types";
import { typesOf } from "@/lib/schema/core/graphWalk";
import type { CheckContext, CheckFinding, SchemaCheck } from "@/lib/schema/pipeline/checks/SchemaCheck";

/**
 * The last breadcrumb item is this page.
 * spec: A10 "Breadcrumb: the last item is this page; labels are visible text" (runtime: last item) · S22.
 */
export class BreadcrumbLastItemCheck implements SchemaCheck {
  readonly name = "breadcrumb-last-item";

  run(graph: readonly JsonLd[], { ids, rules }: CheckContext): CheckFinding[] {
    if (rules.kind !== "page") return [];
    const base = ids.pageBase(rules.canonicalUrl);
    const findings: CheckFinding[] = [];
    graph.forEach((node, nodeIndex) => {
      if (!typesOf(node).includes("BreadcrumbList")) return;
      const items = Array.isArray(node.itemListElement) ? node.itemListElement : [];
      const last: unknown = items[items.length - 1];
      const item = isRecord(last) ? last.item : undefined;
      if (typeof item !== "string" || ids.pageBase(item) !== base) {
        findings.push({
          check: this.name,
          action: "dropNode",
          nodeIndex,
          path: [],
          message: `the last breadcrumb item must be this page (${base})`,
        });
      }
    });
    return findings;
  }
}
