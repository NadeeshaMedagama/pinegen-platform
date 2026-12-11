/** @jest-environment node */
import { FaqHubPageNode, type FaqHubInput } from "@/lib/schema/nodes/level1-page/FaqHubPageNode";
import { QuestionNode } from "@/lib/schema/nodes/level3-children/QuestionNode";
import { AnswerNode } from "@/lib/schema/nodes/level4-grandchildren/AnswerNode";
import { describeNode } from "@/lib/schema/testing/describeNode";

const PAGE = "https://www.pinegen.ai/help-center/frequently-asked-questions";

describeNode<FaqHubInput>({
  title: "FaqHubPageNode (spec: FAQPage rows, hub · S1 · S2 · S3 · S23)",
  canonicalUrl: PAGE,
  make: (ctx, input) => new FaqHubPageNode(ctx, input),
  input: ({ ctx }) => ({
    name: "PineGen AI FAQ",
    description: "Answers to common questions.",
    inLanguage: "en",
    hasBreadcrumb: true,
    questions: [
      new QuestionNode(ctx, { n: 1, name: "What is PineGen AI?", acceptedAnswer: new AnswerNode(ctx, { text: "A Pine Script generator." }) }),
    ],
  }),
  expected: {
    "@type": "FAQPage",
    "@id": `${PAGE}#webpage`,
    url: PAGE,
    name: "PineGen AI FAQ",
    description: "Answers to common questions.",
    inLanguage: "en",
    isPartOf: { "@id": "https://www.pinegen.ai/#website" },
    breadcrumb: { "@id": `${PAGE}#breadcrumb` },
    mainEntity: [
      {
        "@type": "Question",
        "@id": `${PAGE}#faq-question-1`,
        name: "What is PineGen AI?",
        acceptedAnswer: { "@type": "Answer", text: "A Pine Script generator." },
      },
    ],
  },
  id: `${PAGE}#webpage`,
  never: ["publisher", "mainEntityOfPage", "hasPart"],
  required: [
    { field: "questions", bad: [] },
    { field: "name", bad: "" },
  ],
});
