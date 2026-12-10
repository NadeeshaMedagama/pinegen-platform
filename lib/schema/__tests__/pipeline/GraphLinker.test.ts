/** @jest-environment node */
import { createInMemoryLogger } from "@/lib/schema/core/logger";
import type { NodeContext } from "@/lib/schema/core/SchemaNode";
import type { JsonLd, NodeLike } from "@/lib/schema/core/types";
import { WebPageNode } from "@/lib/schema/nodes/level1-page/WebPageNode";
import { BreadcrumbListNode } from "@/lib/schema/nodes/level2-parts/BreadcrumbListNode";
import { FaqSectionNode } from "@/lib/schema/nodes/level2-parts/FaqSectionNode";
import { SoftwareApplicationNode } from "@/lib/schema/nodes/level2-parts/SoftwareApplicationNode";
import { BreadcrumbItemNode } from "@/lib/schema/nodes/level3-children/BreadcrumbItemNode";
import { QuestionNode } from "@/lib/schema/nodes/level3-children/QuestionNode";
import { AnswerNode } from "@/lib/schema/nodes/level4-grandchildren/AnswerNode";
import { GraphLinker } from "@/lib/schema/pipeline/GraphLinker";
import { createTestContext, TEST_CANONICAL } from "@/lib/schema/testing/createTestContext";

const pageInput = { name: "Pricing", description: "Plans and prices.", inLanguage: "en" };

function setup(canonicalUrl: string | null = TEST_CANONICAL) {
  const test = createTestContext({ canonicalUrl });
  return { ...test, linker: new GraphLinker(test.logger) };
}

function breadcrumb(ctx: NodeContext): BreadcrumbListNode {
  return new BreadcrumbListNode(ctx, {
    items: [
      new BreadcrumbItemNode(ctx, { position: 1, name: "Home", item: "https://www.pinegen.ai/" }),
      new BreadcrumbItemNode(ctx, { position: 2, name: "Pricing", item: TEST_CANONICAL }),
    ],
  });
}

const idOf = (node: JsonLd) => node["@id"];

describe("GraphLinker (A6.6 step 3)", () => {
  describe("embedding", () => {
    it("embeds L3 and L4 children inside their L2 parent: nothing of them is at the top level", () => {
      const { ctx, linker } = setup();
      const faq = new FaqSectionNode(ctx, {
        inLanguage: "en",
        questions: [new QuestionNode(ctx, { n: 1, name: "Q?", acceptedAnswer: new AnswerNode(ctx, { text: "A." }) })],
      });
      const graph = linker.link([faq]);
      expect(graph).toHaveLength(1);
      expect(graph[0]).toMatchObject({ mainEntity: [{ "@type": "Question", acceptedAnswer: { "@type": "Answer", text: "A." } }] });
    });

    it("refuses a child node handed over on its own, because it has no parent", () => {
      const { ctx, linker, logger } = setup();
      const question = new QuestionNode(ctx, { n: 1, name: "Q?", acceptedAnswer: new AnswerNode(ctx, { text: "A." }) });
      const answer = new AnswerNode(ctx, { text: "A." });
      expect(linker.link([question, answer], { template: "pricing" })).toEqual([]);
      expect(logger.entries.filter((entry) => entry.level === "warn" && entry.message.includes("node refused"))).toHaveLength(2);
      expect(logger.entries[0].context).toMatchObject({ template: "pricing" });
    });
  });

  describe("references", () => {
    it("turns a link to an L2 node into a {@id} reference, and keeps that node at the top level", () => {
      const { ctx, ids, linker } = setup();
      const product = new SoftwareApplicationNode(ctx, {});
      const page = new WebPageNode(ctx, { ...pageInput, mainEntity: product });
      const graph = linker.link([page, product]);
      expect(graph.map(idOf)).toEqual([`${ids.pageBase(TEST_CANONICAL)}#webpage`, ids.product()]);
      expect(graph[0]).toMatchObject({ mainEntity: { "@id": ids.product() } });
    });

    it("lets a reference point to a node that is not in the list (the validator decides if it resolves)", () => {
      const { ctx, ids, linker } = setup();
      const faq = new FaqSectionNode(ctx, { inLanguage: "en", questions: [new QuestionNode(ctx, { n: 1, name: "Q?", acceptedAnswer: new AnswerNode(ctx, { text: "A." }) })] });
      const page = new WebPageNode(ctx, { ...pageInput, hasPart: faq });
      expect(linker.link([page])[0]).toMatchObject({ hasPart: { "@id": ids.faq(TEST_CANONICAL) } });
    });
  });

  describe("de-dupe and conflicts", () => {
    it("keeps identical nodes once", () => {
      const { ctx, linker, logger } = setup();
      const graph = linker.link([new SoftwareApplicationNode(ctx, {}), new SoftwareApplicationNode(ctx, {})]);
      expect(graph).toHaveLength(1);
      expect(logger.entries).toEqual([]);
    });

    it("keeps the first of two different nodes with the same @id, and reports the conflict", () => {
      const { ctx, ids, linker, logger } = setup();
      const graph = linker.link([new SoftwareApplicationNode(ctx, { description: "First." }), new SoftwareApplicationNode(ctx, { description: "Second." })]);
      expect(graph).toHaveLength(1);
      expect(graph[0]).toMatchObject({ description: "First." });
      expect(logger.find("error", "conflicting nodes")?.context).toMatchObject({ field: ids.product() });
    });
  });

  describe("failed nodes and order", () => {
    it("leaves out a node that cannot be built", () => {
      const { ctx, linker } = setup(null);
      expect(linker.link([new WebPageNode(ctx, pageInput), new SoftwareApplicationNode(ctx, {})]).map(idOf)).toEqual([expect.stringContaining("#softwareapplication")]);
    });

    it("puts the page node first, then the breadcrumb, then the main entity, then the rest in the given order", () => {
      const { ctx, ids, linker } = setup();
      const product = new SoftwareApplicationNode(ctx, {});
      const faq = new FaqSectionNode(ctx, { inLanguage: "en", questions: [new QuestionNode(ctx, { n: 1, name: "Q?", acceptedAnswer: new AnswerNode(ctx, { text: "A." }) })] });
      const page = new WebPageNode(ctx, { ...pageInput, hasBreadcrumb: true, mainEntity: product, hasPart: faq });
      const graph = linker.link([faq, breadcrumb(ctx), product, page]);
      expect(graph.map((node) => node["@type"])).toEqual(["WebPage", "BreadcrumbList", "SoftwareApplication", "FAQPage"]);
      expect(graph.map(idOf)[2]).toBe(ids.product());
    });

    it("accepts site nodes, so the root script can use it too", () => {
      const { ctx, linker } = setup();
      const site: NodeLike = new SoftwareApplicationNode(ctx, {});
      expect(linker.link([site])).toHaveLength(1);
    });

    it("does not change the order of nodes that need no ordering", () => {
      const { ctx, linker } = setup();
      const faq = new FaqSectionNode(ctx, { inLanguage: "en", questions: [new QuestionNode(ctx, { n: 1, name: "Q?", acceptedAnswer: new AnswerNode(ctx, { text: "A." }) })] });
      const product = new SoftwareApplicationNode(ctx, {});
      expect(linker.link([faq, product]).map((node) => node["@type"])).toEqual(["FAQPage", "SoftwareApplication"]);
    });
  });
});
