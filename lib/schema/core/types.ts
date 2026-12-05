/**
 * Shared types of the schema platform (spec: A6.2 level tree, A6.3 node classes).
 * PageSchemaInput, the union of every template's input, arrives with the templates in Phase 4.
 */

/** L0 site · L1 page · L2 page parts · L3 children · L4 grandchildren · L5 leaves. */
export type SchemaLevel = 0 | 1 | 2 | 3 | 4 | 5;

/** Inline values (ImageObject, ContactPoint, …) have no @id and may appear at any level. */
export type NodeLevel = SchemaLevel | "inline";

export type JsonLd = { [key: string]: unknown };

/** A reference to a node: always {"@id": "…"}. */
export type IdRef = { "@id": string };

export type TemplateId =
  | "home"
  | "features"
  | "pricing"
  | "faqHub"
  | "contact"
  | "userManual"
  | "about"
  | "info"
  | "collection"
  | "article"
  | "author";

export type TemplateCategory = "product" | "support" | "company" | "content";

export type ArticleVariant = "blogPost" | "guide";

/** What the script prints: one @context at the top, every node in @graph. */
export interface JsonLdDocument {
  "@context": "https://schema.org";
  "@graph": JsonLd[];
}

/** What parent nodes and the linker need from any node. */
export interface NodeLike {
  readonly level: NodeLevel;
  toJsonLd(): JsonLd | null;
  ref(): IdRef | null;
}

export function isNodeLike(value: unknown): value is NodeLike {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as { toJsonLd?: unknown; ref?: unknown; level?: unknown };
  return typeof candidate.toJsonLd === "function" && typeof candidate.ref === "function" && candidate.level !== undefined;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
