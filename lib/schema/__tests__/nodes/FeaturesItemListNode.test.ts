/** @jest-environment node */
import {
  FeaturesItemListNode,
  type FeaturesItemListInput,
} from "@/lib/schema/nodes/level2-parts/FeaturesItemListNode";
import { FeatureListItemNode } from "@/lib/schema/nodes/level3-children/FeatureListItemNode";
import { describeNode } from "@/lib/schema/testing/describeNode";

const FEATURES = "https://www.pinegen.ai/features";
const NAME = "Pine Script Generator Features for TradingView Strategies";

describeNode<FeaturesItemListInput>({
  title: "FeaturesItemListNode (spec: ItemList rows, features · D10 · N2)",
  canonicalUrl: FEATURES,
  make: (ctx, input) => new FeaturesItemListNode(ctx, input),
  input: ({ ctx }) => ({
    name: NAME,
    items: [
      new FeatureListItemNode(ctx, {
        position: 1,
        name: "Instant Code Generation",
        url: `${FEATURES}#instant-code-generation`,
        description: "Turn ideas into Pine Script.",
      }),
      new FeatureListItemNode(ctx, { position: 2, name: "Live Preview", url: `${FEATURES}#live-preview` }),
    ],
  }),
  expected: {
    "@type": "ItemList",
    "@id": `${FEATURES}#features-list`,
    name: NAME,
    numberOfItems: 2,
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Instant Code Generation",
        url: `${FEATURES}#instant-code-generation`,
        description: "Turn ideas into Pine Script.",
      },
      { "@type": "ListItem", position: 2, name: "Live Preview", url: `${FEATURES}#live-preview` },
    ],
  },
  id: `${FEATURES}#features-list`,
  never: ["description"],
  required: [
    { field: "name", bad: "" },
    { field: "items", bad: [] },
  ],
});
