import { isReference, stringProp, typesOf } from "@/lib/schema/core/graphWalk";
import type { SchemaLogContext, SchemaLogger } from "@/lib/schema/core/logger";
import { stableStringify } from "@/lib/schema/core/stableJson";
import type { JsonLd, NodeLike } from "@/lib/schema/core/types";

/**
 * Step 3 of the pipeline (spec: A6.6): puts the L1 and L2 nodes in @graph.
 * - Embedding: L3–L5 nodes and inline values are embedded in their parent, and a link to an L0–L2 node becomes
 *   {"@id": …}. A node does this itself when it builds its JSON (see resolveLinks); a node of level 3 or deeper
 *   handed to the linker on its own is refused, because it has no parent.
 * - De-dupe: identical nodes with the same @id are kept once; different nodes with the same @id are reported and
 *   the first one is kept.
 * - Order: the page node first, then the breadcrumb, then the main entity, then the rest in the given order.
 */
export class GraphLinker {
  constructor(private readonly logger: SchemaLogger) {}

  link(nodes: readonly NodeLike[], context: SchemaLogContext = {}): JsonLd[] {
    return this.order(this.dedupe(this.build(nodes, context), context));
  }

  private build(nodes: readonly NodeLike[], context: SchemaLogContext): JsonLd[] {
    const built: JsonLd[] = [];
    for (const node of nodes) {
      if (typeof node.level !== "number" || node.level > 2) {
        this.logger.warn(`node refused: a level ${String(node.level)} node cannot be a top-level graph entry; embed it in its parent`, context);
        continue;
      }
      const json = node.toJsonLd();
      if (json !== null) built.push(json);
    }
    return built;
  }

  private dedupe(nodes: readonly JsonLd[], context: SchemaLogContext): JsonLd[] {
    const contentById = new Map<string, string>();
    const unique: JsonLd[] = [];
    for (const node of nodes) {
      const id = stringProp(node, "@id");
      if (id === undefined) {
        unique.push(node);
        continue;
      }
      const content = stableStringify(node);
      const first = contentById.get(id);
      if (first === undefined) {
        contentById.set(id, content);
        unique.push(node);
      } else if (first !== content) {
        this.logger.error(`conflicting nodes share the @id ${id}: the first one is kept`, { ...context, field: id });
      }
    }
    return unique;
  }

  private order(nodes: readonly JsonLd[]): JsonLd[] {
    const pages = nodes.filter((node) => (stringProp(node, "@id") ?? "").endsWith("#webpage"));
    const breadcrumbs = nodes.filter((node) => !pages.includes(node) && typesOf(node).includes("BreadcrumbList"));
    const mainIds = new Set(pages.flatMap((page) => referencedIds(page.mainEntity)));
    const mains = nodes.filter(
      (node) => !pages.includes(node) && !breadcrumbs.includes(node) && mainIds.has(stringProp(node, "@id") ?? ""),
    );
    const placed = new Set<JsonLd>([...pages, ...breadcrumbs, ...mains]);
    return [...pages, ...breadcrumbs, ...mains, ...nodes.filter((node) => !placed.has(node))];
  }
}

function referencedIds(value: unknown): string[] {
  if (isReference(value)) return [value["@id"]];
  return Array.isArray(value) ? value.flatMap(referencedIds) : [];
}
