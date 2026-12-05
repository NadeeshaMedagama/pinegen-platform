/** @jest-environment node */
import { z } from "zod";
import { nodeLike, nonEmptyText, positiveInt } from "@/lib/schema/core/fields";
import { PagePartNode } from "@/lib/schema/core/level-nodes/PagePartNode";
import type { JsonLd } from "@/lib/schema/core/types";
import { SoftwareApplicationNode } from "@/lib/schema/nodes/level2-parts/SoftwareApplicationNode";
import { BreadcrumbItemNode } from "@/lib/schema/nodes/level3-children/BreadcrumbItemNode";
import { createTestContext, TEST_CANONICAL } from "@/lib/schema/testing/createTestContext";

const probeSchema = z.object({
  title: nonEmptyText,
  count: positiveInt.optional(),
  child: nodeLike.optional(),
  mode: z.enum(["ok", "boom", "empty"]).optional(),
});
type ProbeInput = z.infer<typeof probeSchema>;

/** A minimal L2 node to test the base class on its own. */
class ProbeNode extends PagePartNode<ProbeInput> {
  protected schemaType(): string {
    return "Probe";
  }

  id(): string | undefined {
    const canonical = this.canonical();
    return canonical === undefined ? undefined : `${canonical}#probe`;
  }

  protected inputSchema() {
    return probeSchema;
  }

  protected properties(input: ProbeInput): JsonLd | null {
    if (input.mode === "boom") throw new Error("kaboom");
    if (input.mode === "empty") return null;
    return { title: input.title, count: input.count, child: input.child };
  }
}

const probe = (input: Partial<ProbeInput> & { title?: string }, canonicalUrl: string | null = TEST_CANONICAL) => {
  const test = createTestContext({ canonicalUrl, template: "pricing" });
  return { ...test, node: new ProbeNode(test.ctx, input as ProbeInput) };
};

describe("SchemaNode (spec: A6.3 template method)", () => {
  it("prints @type, then @id, then the properties", () => {
    const { node } = probe({ title: "Hello", count: 2 });
    const json = node.toJsonLd();
    expect(Object.keys(json ?? {})).toEqual(["@type", "@id", "title", "count"]);
    expect(json).toEqual({ "@type": "Probe", "@id": `${TEST_CANONICAL}#probe`, title: "Hello", count: 2 });
  });

  it("trims strings and leaves out empty values", () => {
    expect(probe({ title: "  Hello  " }).node.toJsonLd()).toEqual({ "@type": "Probe", "@id": `${TEST_CANONICAL}#probe`, title: "Hello" });
  });

  it("does not change its input", () => {
    const input = { title: "  Hello  ", count: 0 };
    probe(input).node.toJsonLd();
    expect(input).toEqual({ title: "  Hello  ", count: 0 });
  });

  describe("bad input is dropped and logged, never thrown", () => {
    it("drops an invalid optional field and still prints the node", () => {
      const { node, logger } = probe({ title: "Hello", count: 0 });
      expect(node.toJsonLd()).toEqual({ "@type": "Probe", "@id": `${TEST_CANONICAL}#probe`, title: "Hello" });
      expect(logger.entries).toHaveLength(1);
      expect(logger.entries[0]).toMatchObject({
        level: "warn",
        message: expect.stringContaining("field dropped: count"),
        context: { template: "pricing", canonicalUrl: TEST_CANONICAL, node: "ProbeNode", field: "count" },
      });
    });

    it("drops several invalid fields in one go", () => {
      const { node, logger } = probe({ title: "Hello", count: -1, child: 5 as never });
      expect(node.toJsonLd()).toMatchObject({ title: "Hello" });
      expect(logger.entries.map((entry) => entry.context.field)).toEqual(["count", "child"]);
    });

    it("is null when a required field is invalid, with an error that names it", () => {
      const { node, logger } = probe({ title: "" });
      expect(node.toJsonLd()).toBeNull();
      expect(logger.find("error", "node dropped: title")).toBeDefined();
    });

    it("is null when a required field is missing", () => {
      const { node, logger } = probe({});
      expect(node.toJsonLd()).toBeNull();
      expect(logger.find("error", "title")).toBeDefined();
    });

    it("is null, not a throw, when the input is not an object", () => {
      const test = createTestContext();
      expect(new ProbeNode(test.ctx, null as unknown as ProbeInput).toJsonLd()).toBeNull();
      expect(new ProbeNode(test.ctx, undefined as unknown as ProbeInput).toJsonLd()).toBeNull();
    });

    it("is null, not a throw, when reading the input throws", () => {
      const test = createTestContext();
      const hostile = Object.defineProperty({}, "title", {
        enumerable: true,
        get() {
          throw new Error("hostile getter");
        },
      }) as ProbeInput;
      expect(new ProbeNode(test.ctx, hostile).toJsonLd()).toBeNull();
      expect(test.logger.find("error", "unexpected error: hostile getter")).toBeDefined();
    });

    it("is null, not a throw, when properties() throws", () => {
      const { node, logger } = probe({ title: "Hello", mode: "boom" });
      expect(node.toJsonLd()).toBeNull();
      expect(logger.find("error", "unexpected error: kaboom")).toBeDefined();
    });

    it("is null when properties() has nothing valid to print", () => {
      const { node, logger } = probe({ title: "Hello", mode: "empty" });
      expect(node.toJsonLd()).toBeNull();
      expect(logger.find("error", "no valid content")).toBeDefined();
    });
  });

  describe("the canonical URL", () => {
    it("is required by a node that starts its @id with it", () => {
      const { node, logger } = probe({ title: "Hello" }, null);
      expect(node.toJsonLd()).toBeNull();
      expect(logger.find("error", "canonical URL")).toBeDefined();
    });

    it("must be absolute", () => {
      const { node } = probe({ title: "Hello" }, "/pricing");
      expect(node.toJsonLd()).toBeNull();
    });
  });

  describe("ref()", () => {
    it("is a {@id} reference when the node has an @id", () => {
      expect(probe({ title: "Hello" }).node.ref()).toEqual({ "@id": `${TEST_CANONICAL}#probe` });
    });

    it("is null when the node has none", () => {
      expect(probe({ title: "Hello" }, null).node.ref()).toBeNull();
    });
  });

  describe("nodes inside properties (A6.6 step 3)", () => {
    it("embeds an L3 child as its own JSON", () => {
      const { ctx, node } = (() => {
        const test = createTestContext();
        const child = new BreadcrumbItemNode(test.ctx, { position: 1, name: "Home", item: "https://www.pinegen.ai/" });
        return { ctx: test.ctx, node: new ProbeNode(test.ctx, { title: "Hello", child }) };
      })();
      expect(ctx).toBeDefined();
      expect(node.toJsonLd()).toMatchObject({ child: { "@type": "ListItem", position: 1, name: "Home", item: "https://www.pinegen.ai/" } });
    });

    it("turns an L2 node into a {@id} reference instead of embedding it", () => {
      const test = createTestContext();
      const child = new SoftwareApplicationNode(test.ctx, {});
      const json = new ProbeNode(test.ctx, { title: "Hello", child }).toJsonLd();
      expect(json).toMatchObject({ child: { "@id": test.ids.product() } });
      expect(json?.child).not.toHaveProperty("@type");
    });

    it("leaves the property out when the child cannot be built", () => {
      const test = createTestContext();
      const child = new BreadcrumbItemNode(test.ctx, { position: 0, name: "Home", item: "/home" });
      expect(new ProbeNode(test.ctx, { title: "Hello", child }).toJsonLd()).not.toHaveProperty("child");
    });
  });
});
