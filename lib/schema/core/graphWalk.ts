import { isRecord, type JsonLd } from "@/lib/schema/core/types";

export type PathKey = string | number;

/** The @type values of a JSON-LD object, as an array. */
export function typesOf(node: JsonLd): string[] {
  const type = node["@type"];
  if (typeof type === "string") return [type];
  return Array.isArray(type) ? type.filter((entry): entry is string => typeof entry === "string") : [];
}

export function stringProp(node: JsonLd, key: string): string | undefined {
  const value = node[key];
  return typeof value === "string" ? value : undefined;
}

/** A reference is an object with the single key "@id". */
export function isReference(value: unknown): value is { "@id": string } {
  return isRecord(value) && Object.keys(value).length === 1 && typeof value["@id"] === "string";
}

/** Visits every object in a JSON-LD value, depth first, with its path from the root. */
export function walkObjects(
  root: unknown,
  visit: (object: JsonLd, path: readonly PathKey[]) => void,
  path: readonly PathKey[] = [],
): void {
  if (Array.isArray(root)) {
    root.forEach((item, index) => walkObjects(item, visit, [...path, index]));
    return;
  }
  if (!isRecord(root)) return;
  visit(root, path);
  for (const [key, value] of Object.entries(root)) walkObjects(value, visit, [...path, key]);
}
