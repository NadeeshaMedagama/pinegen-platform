import { isRecord, type JsonLd } from "@/lib/schema/core/types";

/**
 * Removes undefined, null, "" and [] everywhere, trims strings and drops non-finite numbers.
 * Objects that end up empty are removed too. Numbers (including 0) and booleans are kept.
 * Returns undefined when nothing is left.
 */
export function clean(value: unknown): unknown {
  if (value === undefined || value === null) return undefined;
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed === "" ? undefined : trimmed;
  }
  if (typeof value === "number") return Number.isFinite(value) ? value : undefined;
  if (typeof value === "boolean") return value;
  if (Array.isArray(value)) {
    const items = value.map(clean).filter((item) => item !== undefined);
    return items.length > 0 ? items : undefined;
  }
  if (isRecord(value)) {
    const result: JsonLd = {};
    for (const [key, item] of Object.entries(value)) {
      const cleaned = clean(item);
      if (cleaned !== undefined) result[key] = cleaned;
    }
    return Object.keys(result).length > 0 ? result : undefined;
  }
  return undefined; // functions, symbols, bigint
}

/** clean() for a node body: always returns an object. */
export function cleanObject(value: JsonLd): JsonLd {
  const cleaned = clean(value);
  return isRecord(cleaned) ? cleaned : {};
}
