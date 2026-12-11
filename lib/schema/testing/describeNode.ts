/**
 * The shared test of every node (Phase 1): every A7 property is printed, every "Never" property is absent,
 * bad input is dropped and logged and never thrown. Each node's test file only supplies the case.
 */
import type { NodeContext } from "@/lib/schema/core/SchemaNode";
import type { JsonLd, NodeLike } from "@/lib/schema/core/types";
import { createTestContext, type TestContext } from "@/lib/schema/testing/createTestContext";

export interface DroppableField {
  /** The input field. */
  readonly field: string;
  /** A value that fails validation. */
  readonly bad: unknown;
  /** The printed property that disappears, when it is not named like the field. */
  readonly property?: string;
}

export interface RequiredField {
  readonly field: string;
  /** A value that fails validation. The field is also tested as missing. */
  readonly bad?: unknown;
}

export interface NodeCase<TInput extends object> {
  readonly title: string;
  /** null = a context without a canonical URL. */
  readonly canonicalUrl?: string | null;
  readonly make: (ctx: NodeContext, input: TInput) => NodeLike;
  /** A full valid input. A function when it needs child nodes built from the context. */
  readonly input: TInput | ((test: TestContext) => TInput);
  /** Exactly what the node prints for that input. */
  readonly expected: JsonLd | ((test: TestContext) => JsonLd);
  /** The @id of the node, or null when it has none. */
  readonly id: string | null | ((test: TestContext) => string | null);
  /** Properties that must never be printed (A7 "Never"). */
  readonly never?: readonly string[];
  /** Optional fields: a bad value is dropped and logged, the rest still prints. */
  readonly droppable?: readonly DroppableField[];
  /** Required fields: missing, or bad, makes the node null with an error logged. */
  readonly required?: readonly RequiredField[];
}

export function describeNode<TInput extends object>(spec: NodeCase<TInput>): void {
  describe(spec.title, () => {
    const build = (change?: (input: Record<string, unknown>) => Record<string, unknown>) => {
      const test = createTestContext({ canonicalUrl: spec.canonicalUrl });
      const full = typeof spec.input === "function" ? spec.input(test) : spec.input;
      const draft = { ...(full as Record<string, unknown>) };
      const input = (change ? change(draft) : draft) as unknown as TInput;
      return { test, node: spec.make(test.ctx, input) };
    };
    const expectedFor = (test: TestContext): JsonLd => (typeof spec.expected === "function" ? spec.expected(test) : spec.expected);

    it("prints every spec property", () => {
      const { test, node } = build();
      expect(node.toJsonLd()).toEqual(expectedFor(test));
      expect(test.logger.entries).toEqual([]);
    });

    it("has the right @id", () => {
      const { test, node } = build();
      const id = typeof spec.id === "function" ? spec.id(test) : spec.id;
      expect(node.ref()).toEqual(id === null ? null : { "@id": id });
    });

    for (const property of spec.never ?? []) {
      it(`never prints ${property}`, () => {
        const { node } = build();
        expect(node.toJsonLd()).not.toHaveProperty(property);
      });
    }

    for (const { field, bad, property } of spec.droppable ?? []) {
      it(`drops a bad ${field} and logs it, the rest still prints`, () => {
        const { test, node } = build((input) => ({ ...input, [field]: bad }));
        const wanted = { ...expectedFor(test) };
        delete wanted[property ?? field];
        expect(node.toJsonLd()).toEqual(wanted);
        expect(test.logger.find("warn", `field dropped: ${field}`)).toBeDefined();
      });
    }

    for (const { field, bad } of spec.required ?? []) {
      it(`is null without ${field}, and logs an error`, () => {
        const { test, node } = build((input) => {
          const copy = { ...input };
          delete copy[field];
          return copy;
        });
        expect(node.toJsonLd()).toBeNull();
        expect(test.logger.find("error", field)).toBeDefined();
      });
      if (bad !== undefined) {
        it(`is null with a bad ${field}, and logs an error`, () => {
          const { test, node } = build((input) => ({ ...input, [field]: bad }));
          expect(node.toJsonLd()).toBeNull();
          expect(test.logger.find("error", field)).toBeDefined();
        });
      }
    }

    it("never throws, even for an empty input", () => {
      const { node } = build(() => ({}));
      expect(() => node.toJsonLd()).not.toThrow();
    });
  });
}
