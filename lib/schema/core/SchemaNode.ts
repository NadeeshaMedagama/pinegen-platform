import { z } from "zod";
import { cleanObject } from "@/lib/schema/core/clean";
import { absoluteUrl } from "@/lib/schema/core/fields";
import type { SchemaLogLevel, SchemaLogger } from "@/lib/schema/core/logger";
import { resolveLinks } from "@/lib/schema/core/resolveLinks";
import type { IdRef, JsonLd, NodeLevel, NodeLike } from "@/lib/schema/core/types";
import type { SchemaIds } from "@/lib/schema/ids";

export interface NodeContext {
  readonly ids: SchemaIds;
  /** Drops and fallbacks are logged here. */
  readonly logger: SchemaLogger;
  /** The page's canonical URL: needed by page nodes and by every node whose @id starts with it. */
  readonly canonicalUrl?: string;
  /** Only used in log messages. */
  readonly template?: string;
}

/**
 * Base class of every schema node (spec: A6.3).
 * A node validates its input with zod, prints only the properties of its spec rows (A7), and never throws:
 * an invalid optional field is dropped and logged, an invalid required field makes the node null (A2 rule 13).
 * Properties may hold other nodes: L3–L5 nodes and inline values are embedded, links to L0–L2 nodes become {"@id"}.
 */
export abstract class SchemaNode<TInput extends object> implements NodeLike {
  abstract readonly level: NodeLevel;

  constructor(
    protected readonly ctx: NodeContext,
    protected readonly input: TInput,
  ) {}

  /** The schema.org @type, for example "Offer". May depend on the input (BlogPosting or Article). */
  protected abstract schemaType(input: TInput): string;

  /** The node's @id, or undefined for embedded nodes that have none (ListItem, Offer, Answer, …). Never throws. */
  abstract id(): string | undefined;

  /** The zod schema of the input. */
  protected abstract inputSchema(): z.ZodType<TInput>;

  /**
   * Only the properties in this node's spec rows (A7), in spec order. Values may be nodes.
   * Returns null when the content the node needs is missing, which drops the node.
   */
  protected abstract properties(input: TInput): JsonLd | null;

  /** True for nodes whose @id or url starts with the page's canonical URL. */
  protected requiresCanonical(): boolean {
    return false;
  }

  /**
   * Template method: subclasses don't override it.
   * Returns the node as JSON-LD, or null when a required field is missing or invalid.
   */
  toJsonLd(): JsonLd | null {
    try {
      if (this.requiresCanonical() && this.canonical() === undefined) {
        this.report("error", "node dropped: the canonical URL is missing or not absolute", "canonicalUrl");
        return null;
      }
      const input = this.parseInput();
      if (input === null) return null;
      const properties = this.properties(input);
      if (properties === null) {
        this.report("error", "node dropped: it has no valid content");
        return null;
      }
      const id = this.id();
      const body = resolveLinks(properties) as JsonLd;
      return cleanObject({ "@type": this.schemaType(input), ...(id === undefined ? {} : { "@id": id }), ...body });
    } catch (error) {
      this.report("error", `node dropped after an unexpected error: ${error instanceof Error ? error.message : String(error)}`);
      return null;
    }
  }

  /** A {"@id"} reference to this node, or null when it has no @id. */
  ref(): IdRef | null {
    const id = this.id();
    return id === undefined ? null : { "@id": id };
  }

  /** The page's canonical URL when it is valid and absolute. */
  protected canonical(): string | undefined {
    const url = this.ctx.canonicalUrl;
    if (url === undefined || !absoluteUrl.safeParse(url).success) return undefined;
    return url.trim();
  }

  protected report(level: SchemaLogLevel, message: string, field?: string): void {
    this.ctx.logger[level](message, {
      template: this.ctx.template,
      canonicalUrl: this.ctx.canonicalUrl,
      node: this.constructor.name,
      field,
    });
  }

  /** safeParse, dropping invalid fields one pass at a time until the input is valid or a required field fails. */
  private parseInput(): TInput | null {
    const schema = this.inputSchema();
    const draft: Record<string, unknown> = { ...(this.input as unknown as Record<string, unknown>) };
    const maxPasses = Object.keys(draft).length + 1;
    for (let pass = 0; pass < maxPasses; pass += 1) {
      const result = schema.safeParse(draft);
      if (result.success) return result.data;
      const issues = result.error.issues;
      const fields = new Set<string>();
      for (const issue of issues) {
        const head = issue.path[0];
        if (typeof head === "string") fields.add(head);
      }
      const droppable = [...fields].filter((field) => draft[field] !== undefined);
      if (droppable.length === 0) {
        const first = issues[0];
        const where = first.path.map(String).join(".");
        this.report("error", `node dropped: ${where === "" ? "input" : where} ${first.message}`, where === "" ? undefined : where);
        return null;
      }
      for (const field of droppable) {
        const issue = issues.find((candidate) => candidate.path[0] === field);
        this.report("warn", `field dropped: ${field} ${issue?.message ?? "is invalid"}`, field);
        delete draft[field];
      }
    }
    return null;
  }
}
