import { isReference, stringProp, typesOf, walkObjects } from "@/lib/schema/core/graphWalk";
import type { JsonLd } from "@/lib/schema/core/types";
import type { CheckContext, CheckFinding, SchemaCheck } from "@/lib/schema/pipeline/checks/SchemaCheck";

/**
 * Blog posts point `isPartOf` to their category CollectionPage (`{category}#webpage`) on another URL
 * (spec: Article.isPartOf · R3 · attributeTree row 91).
 */
function isCategoryPageReference(
  node: JsonLd,
  path: readonly (string | number)[],
  targetId: string,
  siteRoot: string,
): boolean {
  return (
    path.length === 1 &&
    path[0] === "isPartOf" &&
    typesOf(node).includes("BlogPosting") &&
    targetId.startsWith(`${siteRoot}/`) &&
    targetId.endsWith("#webpage")
  );
}

/**
 * Every {"@id"} reference points to a node on the page, or to one of the three site-wide ids
 * (or a same-origin category `#webpage` on `BlogPosting.isPartOf` per R3).
 * spec: A10 "Every {@id} reference resolves on the page or to a site-wide id" · S24.
 * A page graph may point to the site-wide ids because the root script defines them. The root script itself has
 * nothing to lean on: there a reference resolves only to a node that is in the script.
 */
export class ReferenceCheck implements SchemaCheck {
  readonly name = "references";

  run(graph: readonly JsonLd[], { ids, rules }: CheckContext): CheckFinding[] {
    const defined = new Set<string>(rules.kind === "page" ? ids.siteWide() : []);
    for (const node of graph) {
      walkObjects(node, (object) => {
        const id = stringProp(object, "@id");
        if (id !== undefined && Object.keys(object).length > 1) defined.add(id);
      });
    }
    const findings: CheckFinding[] = [];
    graph.forEach((node, nodeIndex) => {
      walkObjects(node, (object, path) => {
        if (path.length === 0 || !isReference(object) || defined.has(object["@id"])) return;
        if (rules.kind === "page" && isCategoryPageReference(node, path, object["@id"], ids.root)) {
          return;
        }
        findings.push({
          check: this.name,
          action: "dropField",
          nodeIndex,
          path,
          message: `the reference to ${object["@id"]} does not resolve on this page`,
        });
      });
    });
    return findings;
  }
}
