/** @jest-environment node */
import { FeatureListItemNode, type FeatureListItemInput } from "@/lib/schema/nodes/level3-children/FeatureListItemNode";
import { describeNode } from "@/lib/schema/testing/describeNode";

describeNode<FeatureListItemInput>({
  title: "FeatureListItemNode (spec: ListItem rows, features · D10 · N2)",
  make: (ctx, input) => new FeatureListItemNode(ctx, input),
  input: {
    position: 1,
    name: "Instant Code Generation",
    url: "https://www.pinegen.ai/features#instant-code-generation",
    description: "<p>Turn a plain-English idea into <b>Pine Script</b>.</p>",
  },
  expected: {
    "@type": "ListItem",
    position: 1,
    name: "Instant Code Generation",
    url: "https://www.pinegen.ai/features#instant-code-generation",
    description: "Turn a plain-English idea into Pine Script.",
  },
  id: null,
  droppable: [{ field: "description", bad: 42 }],
  required: [
    { field: "position", bad: -1 },
    { field: "name", bad: "" },
    { field: "url", bad: "#instant-code-generation" },
  ],
});
