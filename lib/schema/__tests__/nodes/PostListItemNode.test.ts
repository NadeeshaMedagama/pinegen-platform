/** @jest-environment node */
import { PostListItemNode, type PostListItemInput } from "@/lib/schema/nodes/level3-children/PostListItemNode";
import { describeNode } from "@/lib/schema/testing/describeNode";

describeNode<PostListItemInput>({
  title: "PostListItemNode (spec: ListItem rows, posts · E3)",
  make: (ctx, input) => new PostListItemNode(ctx, input),
  input: { position: 1, url: "https://www.pinegen.ai/resources/pinegen-ai-blogs/first-post", name: "First post" },
  expected: {
    "@type": "ListItem",
    position: 1,
    url: "https://www.pinegen.ai/resources/pinegen-ai-blogs/first-post",
    name: "First post",
  },
  id: null,
  required: [
    { field: "position", bad: 1.5 },
    { field: "url", bad: "/resources/pinegen-ai-blogs/first-post" },
    { field: "name", bad: "" },
  ],
});
