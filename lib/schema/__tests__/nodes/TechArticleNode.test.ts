/** @jest-environment node */
import { TechArticleNode, type TechArticleInput } from "@/lib/schema/nodes/level2-parts/TechArticleNode";
import { describeNode } from "@/lib/schema/testing/describeNode";

const MANUAL = "https://www.pinegen.ai/help-center/user-manual";

describeNode<TechArticleInput>({
  title: "TechArticleNode (spec: TechArticle rows · S27 · N23)",
  canonicalUrl: MANUAL,
  make: (ctx, input) => new TechArticleNode(ctx, input),
  input: {
    headline: "User Manual",
    description: "Learn how to use PineGen AI.",
    dateModified: "2026-11-01T10:00:00.000Z",
    inLanguage: "en",
  },
  expected: {
    "@type": "TechArticle",
    "@id": `${MANUAL}#manual`,
    headline: "User Manual",
    description: "Learn how to use PineGen AI.",
    about: { "@id": "https://www.pinegen.ai/#softwareapplication" },
    author: { "@id": "https://www.pinegen.ai/#organization" },
    publisher: { "@id": "https://www.pinegen.ai/#organization" },
    dateModified: "2026-11-01T10:00:00.000Z",
    inLanguage: "en",
    mainEntityOfPage: { "@id": `${MANUAL}#webpage` },
  },
  id: `${MANUAL}#manual`,
  never: ["hasPart"],
  droppable: [{ field: "dateModified", bad: "yesterday" }],
  required: [
    { field: "headline", bad: "" },
    { field: "description", bad: "   " },
    { field: "inLanguage", bad: "english_us" },
  ],
});
