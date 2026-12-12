/** @jest-environment node */
import { BreadcrumbListNode, type BreadcrumbListInput } from "@/lib/schema/nodes/level2-parts/BreadcrumbListNode";
import { BreadcrumbItemNode } from "@/lib/schema/nodes/level3-children/BreadcrumbItemNode";
import { AnswerNode } from "@/lib/schema/nodes/level4-grandchildren/AnswerNode";
import { createTestContext } from "@/lib/schema/testing/createTestContext";
import { describeNode } from "@/lib/schema/testing/describeNode";

const PAGE = "https://www.pinegen.ai/uk/pricing";

describeNode<BreadcrumbListInput>({
  title: "BreadcrumbListNode, regional trail (spec: BreadcrumbList rows · S22 · S2)",
  canonicalUrl: PAGE,
  make: (ctx, input) => new BreadcrumbListNode(ctx, input),
  input: ({ ctx }) => ({
    items: [
      new BreadcrumbItemNode(ctx, { position: 1, name: "Home", item: "https://www.pinegen.ai/uk" }),
      new BreadcrumbItemNode(ctx, { position: 2, name: "Pricing", item: PAGE }),
    ],
  }),
  expected: {
    "@type": "BreadcrumbList",
    "@id": `${PAGE}#breadcrumb`,
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://www.pinegen.ai/uk" },
      { "@type": "ListItem", position: 2, name: "Pricing", item: PAGE },
    ],
  },
  id: `${PAGE}#breadcrumb`,
  required: [{ field: "items", bad: [] }],
});

describe("BreadcrumbListNode items", () => {
  it("refuses an item that is not a level 3 node", () => {
    const { ctx } = createTestContext({ canonicalUrl: PAGE });
    const node = new BreadcrumbListNode(ctx, { items: [new AnswerNode(ctx, { text: "not a list item" })] });
    expect(node.toJsonLd()).toBeNull();
  });

  it("skips an item that cannot be built and keeps the others", () => {
    const { ctx } = createTestContext({ canonicalUrl: PAGE });
    const node = new BreadcrumbListNode(ctx, {
      items: [
        new BreadcrumbItemNode(ctx, { position: 1, name: "", item: "https://www.pinegen.ai/uk" }),
        new BreadcrumbItemNode(ctx, { position: 2, name: "Pricing", item: PAGE }),
      ],
    });
    expect(node.toJsonLd()).toMatchObject({ itemListElement: [{ position: 2, name: "Pricing" }] });
  });
});
