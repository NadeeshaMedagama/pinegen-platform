/**
 * Types of the spec as data: the "Schema Attributes Tree" v7 (docs/schema-platform/schema-attributes-tree.html),
 * turned into lib/schema/spec/attributeTree.ts by scripts/schema/extract-attribute-tree.ts.
 * Tests use it to prove that every printed type and property has a spec row (coverage test 2).
 */

/** The status chip of a spec row. Keep, Fix and New rows are printed; Drop and Skip rows are not; Decide rows follow A4. */
export type SpecStatus = "keep" | "fix" | "new" | "drop" | "skip" | "decide";

/**
 * property: an attribute of a node.
 * rule: a rule that is not a property ("owner rule", "category ItemLists", "fallback Person", "hasPart per section").
 * template: a row of the "Page templates and routes" group.
 * banned: a row of the "Removed or not planned" group.
 */
export type SpecRowKind = "property" | "rule" | "template" | "banned";

/**
 * How a Decide row was settled by A4.
 * print-when-owned: printed only on the URL that owns the FAQ set (D3).
 * off: not printed; a constant can turn it on later (D7).
 * drop: not printed.
 */
export type DecideEffect = "print-when-owned" | "off" | "drop";

export interface DecideResolution {
  readonly decision: string;
  readonly effect: DecideEffect;
  readonly note: string;
}

/** The "partly done on bugfix/nisal" style note of a row. */
export interface BranchNote {
  readonly state: "part" | "ok" | "bad";
  readonly note: string;
}

export interface SpecRow {
  /** The row's number in the spec, 1 to 186, in document order. A cell that lists several properties shares one number. */
  readonly row: number;
  /** The name of the node the row belongs to, for example "Organization". */
  readonly node: string;
  readonly group: string;
  readonly property: string;
  readonly status: SpecStatus;
  readonly kind: SpecRowKind;
  /** "Value or rule" column, as plain text. */
  readonly value: string;
  /** "Comes from" column, as plain text. */
  readonly source: string;
  /** Issue codes (S, E, R, N) of the row. */
  readonly issues: readonly string[];
  /** Decision codes (D) of the row. */
  readonly decisions: readonly string[];
  readonly branch?: BranchNote;
  /** Only on Decide rows. */
  readonly resolution?: DecideResolution;
}

/** A <details> of the tree: one of the 6 groups or one of the 31 nodes. */
export interface SpecNode {
  readonly name: string;
  readonly kind: "group" | "node";
  readonly group: string | null;
  /** The @id pattern, for the nodes that have one. */
  readonly id: string | null;
  /** The short note of the node or group, for example "16 route files · doc category software". */
  readonly note: string | null;
  /** Number of spec rows (cells) that belong to this node. */
  readonly rowCount: number;
}

export interface SpecCounts {
  readonly nodes: number;
  readonly rows: number;
  readonly keep: number;
  readonly fix: number;
  readonly new: number;
  readonly drop: number;
  readonly skip: number;
  readonly decide: number;
}

export interface AttributeTree {
  /** For example "v7 · 19 Nov 2026". */
  readonly specVersion: string;
  /** SHA-256 of the spec HTML this data was made from. */
  readonly sourceSha256: string;
  readonly counts: SpecCounts;
  readonly nodes: readonly SpecNode[];
  readonly rows: readonly SpecRow[];
}
