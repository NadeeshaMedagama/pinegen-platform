import type { JsonLd } from "@/lib/schema/core/types";
import type { SchemaIds } from "@/lib/schema/ids";
import type { ValidatorRules } from "@/lib/schema/pipeline/rules";

/** Where in a top-level node a finding points: keys and array indexes. [] is the node itself. */
export type CheckPath = readonly (string | number)[];

/**
 * dropNode: remove the whole top-level node.
 * dropField: remove the value at the path (a property, or an object inside an array).
 * report: only log it.
 */
export type CheckAction = "dropNode" | "dropField" | "report";

export interface CheckFinding {
  readonly check: string;
  readonly action: CheckAction;
  /** Index of the top-level node in the graph; -1 for a finding about the graph as a whole. */
  readonly nodeIndex: number;
  readonly path: CheckPath;
  readonly message: string;
}

export interface CheckContext {
  readonly ids: SchemaIds;
  readonly rules: ValidatorRules;
}

/** One runtime check (spec: A10, "Runtime" column). A check only reports; the SchemaValidator drops and logs. */
export interface SchemaCheck {
  readonly name: string;
  run(graph: readonly JsonLd[], context: CheckContext): CheckFinding[];
}
