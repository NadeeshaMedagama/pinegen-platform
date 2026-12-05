import { stringProp, walkObjects } from "@/lib/schema/core/graphWalk";
import { stableStringify } from "@/lib/schema/core/stableJson";
import type { JsonLd } from "@/lib/schema/core/types";
import type { CheckFinding, SchemaCheck } from "@/lib/schema/pipeline/checks/SchemaCheck";

/**
 * No two nodes share an @id with different content. Identical copies are allowed; the first one is kept.
 * spec: A10 "No two nodes share an @id with different content" · S24.
 */
export class UniqueIdCheck implements SchemaCheck {
  readonly name = "unique-id";

  run(graph: readonly JsonLd[]): CheckFinding[] {
    const firstContent = new Map<string, string>();
    const findings: CheckFinding[] = [];
    graph.forEach((node, nodeIndex) => {
      walkObjects(node, (object, path) => {
        const id = stringProp(object, "@id");
        if (id === undefined || Object.keys(object).length === 1) return; // a reference defines nothing
        const content = stableStringify(object);
        const first = firstContent.get(id);
        if (first === undefined) {
          firstContent.set(id, content);
        } else if (first !== content) {
          findings.push({
            check: this.name,
            action: path.length === 0 ? "dropNode" : "dropField",
            nodeIndex,
            path,
            message: `the @id ${id} is used by two nodes with different content`,
          });
        }
      });
    });
    return findings;
  }
}
