import { stringProp, typesOf } from "@/lib/schema/core/graphWalk";
import type { JsonLd } from "@/lib/schema/core/types";
import type { CheckContext, CheckFinding, SchemaCheck } from "@/lib/schema/pipeline/checks/SchemaCheck";

/**
 * No Organization or WebSite copy in a page graph; exactly one of each in the root script.
 * spec: A10 "No Organization or WebSite in page graphs; exactly one of each in the root script" · S15 · D2.
 */
export class SiteNodesCheck implements SchemaCheck {
  readonly name = "site-nodes";

  run(graph: readonly JsonLd[], { ids, rules }: CheckContext): CheckFinding[] {
    return rules.kind === "page" ? this.pageGraph(graph, ids.organization(), ids.website()) : this.siteGraph(graph, ids.organization(), ids.website());
  }

  private pageGraph(graph: readonly JsonLd[], organizationId: string, websiteId: string): CheckFinding[] {
    const findings: CheckFinding[] = [];
    graph.forEach((node, nodeIndex) => {
      const id = stringProp(node, "@id");
      if (typesOf(node).includes("WebSite") || id === organizationId || id === websiteId) {
        findings.push({
          check: this.name,
          action: "dropNode",
          nodeIndex,
          path: [],
          message: "a page graph must not repeat the site Organization or WebSite (the root layout prints them)",
        });
      }
    });
    return findings;
  }

  private siteGraph(graph: readonly JsonLd[], organizationId: string, websiteId: string): CheckFinding[] {
    return [
      ...this.exactlyOne(graph, "Organization", organizationId),
      ...this.exactlyOne(graph, "WebSite", websiteId),
    ];
  }

  private exactlyOne(graph: readonly JsonLd[], type: string, id: string): CheckFinding[] {
    const indexes = graph.flatMap((node, nodeIndex) =>
      typesOf(node).includes(type) && stringProp(node, "@id") === id ? [nodeIndex] : [],
    );
    if (indexes.length === 0) {
      return [{ check: this.name, action: "report", nodeIndex: -1, path: [], message: `the root script has no ${type}` }];
    }
    return indexes.slice(1).map((nodeIndex) => ({
      check: this.name,
      action: "dropNode" as const,
      nodeIndex,
      path: [],
      message: `the root script has more than one ${type}`,
    }));
  }
}
