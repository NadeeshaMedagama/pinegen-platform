import { cleanObject } from "@/lib/schema/core/clean";
import { stringProp, typesOf } from "@/lib/schema/core/graphWalk";
import type { SchemaLogContext, SchemaLogger } from "@/lib/schema/core/logger";
import { isRecord, type JsonLd, type JsonLdDocument } from "@/lib/schema/core/types";
import type { SchemaIds } from "@/lib/schema/ids";
import { createRuntimeChecks } from "@/lib/schema/pipeline/checks/createRuntimeChecks";
import type { CheckContext, CheckFinding, CheckPath, SchemaCheck } from "@/lib/schema/pipeline/checks/SchemaCheck";
import type { ValidatorRules } from "@/lib/schema/pipeline/rules";

/** Removing a node can leave a dangling reference, so the checks run again until the graph is stable. */
const MAX_PASSES = 5;

const REMOVED = Symbol("removed");

/**
 * Step 4 of the pipeline (spec: A6.6): runs the runtime checks, drops and logs what fails, never throws.
 * A failing node or field is removed. If the L1 page node fails, there is no page graph at all (returns null).
 */
export class SchemaValidator {
  constructor(
    private readonly logger: SchemaLogger,
    private readonly ids: SchemaIds,
    private readonly checks: readonly SchemaCheck[] = createRuntimeChecks(),
  ) {}

  /** Returns the checked document, or null when nothing printable is left. */
  check(graph: readonly JsonLd[], rules: ValidatorRules): JsonLdDocument | null {
    try {
      const context: CheckContext = { ids: this.ids, rules };
      const logged = new Set<string>();
      let working = structuredClone(graph) as JsonLd[];
      for (let pass = 0; pass < MAX_PASSES; pass += 1) {
        const findings = this.checks.flatMap((check) => check.run(working, context));
        this.log(findings, working, rules, logged);
        const removals = findings.filter((finding) => finding.action !== "report");
        if (removals.length === 0) break;
        working = applyRemovals(working, removals);
      }
      if (rules.kind === "page" && !working.some(isPageNode)) {
        this.logger.error("no page graph: the page node failed its checks or was not built", this.context(rules));
        return null;
      }
      return working.length === 0 ? null : { "@context": "https://schema.org", "@graph": working };
    } catch (error) {
      this.logger.error(`no graph: the checks failed unexpectedly (${error instanceof Error ? error.message : String(error)})`);
      return null;
    }
  }

  private log(findings: readonly CheckFinding[], graph: readonly JsonLd[], rules: ValidatorRules, logged: Set<string>): void {
    for (const finding of findings) {
      const key = `${finding.check}|${finding.action}|${finding.nodeIndex}|${finding.path.join(".")}|${finding.message}`;
      if (logged.has(key)) continue;
      logged.add(key);
      const node = graph[finding.nodeIndex];
      const context: SchemaLogContext = {
        ...this.context(rules),
        check: finding.check,
        node: node === undefined ? undefined : `${typesOf(node)[0] ?? "node"} ${stringProp(node, "@id") ?? ""}`.trim(),
        field: finding.path.length > 0 ? finding.path.join(".") : undefined,
      };
      const level = finding.action === "dropField" ? "warn" : "error";
      this.logger[level](`${finding.action === "report" ? "check failed" : finding.action === "dropNode" ? "node dropped" : "field dropped"}: ${finding.message}`, context);
    }
  }

  private context(rules: ValidatorRules): SchemaLogContext {
    return rules.kind === "page" ? { template: rules.templateId, canonicalUrl: rules.canonicalUrl } : { template: "site" };
  }
}

function isPageNode(node: JsonLd): boolean {
  return (stringProp(node, "@id") ?? "").endsWith("#webpage");
}

/** Marks every failing value, then sweeps the marks out, so array indexes never shift while paths are applied. */
function applyRemovals(graph: readonly JsonLd[], findings: readonly CheckFinding[]): JsonLd[] {
  const dropped = new Set<number>();
  for (const finding of findings) {
    if (finding.action === "dropNode" || (finding.action === "dropField" && finding.path.length === 0)) dropped.add(finding.nodeIndex);
  }
  for (const finding of findings) {
    if (finding.action !== "dropField" || finding.path.length === 0 || dropped.has(finding.nodeIndex)) continue;
    markRemoved(graph[finding.nodeIndex], finding.path);
  }
  return graph.filter((_, index) => !dropped.has(index)).map((node) => cleanObject(sweep(node) as JsonLd));
}

function markRemoved(root: unknown, path: CheckPath): void {
  let current: unknown = root;
  for (let index = 0; index < path.length - 1; index += 1) {
    if (typeof current !== "object" || current === null) return;
    current = (current as Record<string | number, unknown>)[path[index]];
  }
  if (typeof current === "object" && current !== null) {
    (current as Record<string | number, unknown>)[path[path.length - 1]] = REMOVED;
  }
}

function sweep(value: unknown): unknown {
  if (Array.isArray(value)) return value.filter((item) => item !== REMOVED).map(sweep);
  if (isRecord(value)) {
    const result: JsonLd = {};
    for (const [key, item] of Object.entries(value)) if (item !== REMOVED) result[key] = sweep(item);
    return result;
  }
  return value;
}
