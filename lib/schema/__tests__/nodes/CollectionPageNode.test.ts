/** @jest-environment node */
import type { PageNodeInput } from "@/lib/schema/core/level-nodes/PageNode";
import { CollectionPageNode } from "@/lib/schema/nodes/level1-page/CollectionPageNode";
import { describeNode } from "@/lib/schema/testing/describeNode";

const PAGE = "https://www.pinegen.ai/resources/pinegen-ai-blogs";

describeNode<PageNodeInput>({
  title: "CollectionPageNode (spec: WebPage rows · S6 · E3: mainEntity → #itemlist)",
  canonicalUrl: PAGE,
  make: (ctx, input) => new CollectionPageNode(ctx, input),
  input: {
    name: "PineGen AI Blogs",
    description: "Articles about Pine Script.",
    inLanguage: "en",
    hasBreadcrumb: true,
    mainEntity: { "@id": `${PAGE}#itemlist` },
  },
  expected: {
    "@type": "CollectionPage",
    "@id": `${PAGE}#webpage`,
    url: PAGE,
    name: "PineGen AI Blogs",
    description: "Articles about Pine Script.",
    inLanguage: "en",
    isPartOf: { "@id": "https://www.pinegen.ai/#website" },
    breadcrumb: { "@id": `${PAGE}#breadcrumb` },
    mainEntity: { "@id": `${PAGE}#itemlist` },
  },
  id: `${PAGE}#webpage`,
  never: ["publisher", "mainEntityOfPage", "about"],
  required: [{ field: "name", bad: "" }],
});
