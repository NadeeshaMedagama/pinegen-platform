/** @jest-environment node */
import { PostItemListNode, type PostItemListInput } from "@/lib/schema/nodes/level2-parts/PostItemListNode";
import { PostListItemNode } from "@/lib/schema/nodes/level3-children/PostListItemNode";
import { createTestContext } from "@/lib/schema/testing/createTestContext";
import { describeNode } from "@/lib/schema/testing/describeNode";

const CATEGORY = "https://www.pinegen.ai/resources/pinegen-ai-blogs";

describeNode<PostItemListInput>({
  title: "PostItemListNode (spec: ItemList rows, posts · E3)",
  canonicalUrl: CATEGORY,
  make: (ctx, input) => new PostItemListNode(ctx, input),
  input: ({ ctx }) => ({
    items: [
      new PostListItemNode(ctx, { position: 1, url: `${CATEGORY}/first-post`, name: "First post" }),
      new PostListItemNode(ctx, { position: 2, url: `${CATEGORY}/second-post`, name: "Second post" }),
    ],
  }),
  expected: {
    "@type": "ItemList",
    "@id": `${CATEGORY}#itemlist`,
    itemListElement: [
      { "@type": "ListItem", position: 1, url: `${CATEGORY}/first-post`, name: "First post" },
      { "@type": "ListItem", position: 2, url: `${CATEGORY}/second-post`, name: "Second post" },
    ],
    numberOfItems: 2,
  },
  id: `${CATEGORY}#itemlist`,
  required: [{ field: "items", bad: [] }],
});

describe("PostItemListNode count", () => {
  it("counts the items that were built, never a typed number", () => {
    const { ctx } = createTestContext({ canonicalUrl: CATEGORY });
    const node = new PostItemListNode(ctx, {
      items: [
        new PostListItemNode(ctx, { position: 1, url: "/not-absolute", name: "Broken" }),
        new PostListItemNode(ctx, { position: 2, url: `${CATEGORY}/second-post`, name: "Second post" }),
      ],
    });
    expect(node.toJsonLd()).toMatchObject({ numberOfItems: 1, itemListElement: [{ name: "Second post" }] });
  });

  it("is null when no item can be built", () => {
    const { ctx } = createTestContext({ canonicalUrl: CATEGORY });
    const node = new PostItemListNode(ctx, { items: [new PostListItemNode(ctx, { position: 1, url: "/x", name: "Broken" })] });
    expect(node.toJsonLd()).toBeNull();
  });
});
