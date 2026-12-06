import { isNodeLike, isRecord } from "@/lib/schema/core/types";

/**
 * Turns the nodes inside a property value into JSON (spec A6.6 step 3, "link").
 * - A link to an L0, L1 or L2 node is a top-level graph entry, so it becomes {"@id": "…"}.
 * - L3, L4, L5 nodes and inline values are embedded in their parent, so they become their JSON.
 * Plain values are returned unchanged. A node that cannot be built (null) leaves the property empty.
 */
export function resolveLinks(value: unknown): unknown {
  if (isNodeLike(value)) {
    return typeof value.level === "number" && value.level <= 2 ? value.ref() : value.toJsonLd();
  }
  if (Array.isArray(value)) return value.map(resolveLinks);
  if (isRecord(value)) {
    const result: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) result[key] = resolveLinks(item);
    return result;
  }
  return value;
}
