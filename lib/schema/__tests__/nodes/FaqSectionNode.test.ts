/** @jest-environment node */
import { FaqSectionNode, type FaqSectionInput } from "@/lib/schema/nodes/level2-parts/FaqSectionNode";
import { QuestionNode } from "@/lib/schema/nodes/level3-children/QuestionNode";
import { AnswerNode } from "@/lib/schema/nodes/level4-grandchildren/AnswerNode";
import { describeNode } from "@/lib/schema/testing/describeNode";

const PAGE = "https://www.pinegen.ai/uk/pricing";

describeNode<FaqSectionInput>({
  title: "FaqSectionNode (spec: FAQPage rows, section · S1 · S13 · S23)",
  canonicalUrl: PAGE,
  make: (ctx, input) => new FaqSectionNode(ctx, input),
  input: ({ ctx }) => ({
    inLanguage: "en-GB",
    questions: [
      new QuestionNode(ctx, { n: 1, name: "Is there a free plan?", acceptedAnswer: new AnswerNode(ctx, { text: "Yes, **Basic** is free." }) }),
      new QuestionNode(ctx, { n: 2, name: "Can I cancel?", acceptedAnswer: new AnswerNode(ctx, { text: "<p>Any time.</p>" }) }),
    ],
  }),
  expected: {
    "@type": "FAQPage",
    "@id": `${PAGE}#faq`,
    isPartOf: { "@id": `${PAGE}#webpage` },
    inLanguage: "en-GB",
    mainEntity: [
      {
        "@type": "Question",
        "@id": `${PAGE}#faq-question-1`,
        name: "Is there a free plan?",
        acceptedAnswer: { "@type": "Answer", text: "Yes, Basic is free." },
      },
      {
        "@type": "Question",
        "@id": `${PAGE}#faq-question-2`,
        name: "Can I cancel?",
        acceptedAnswer: { "@type": "Answer", text: "Any time." },
      },
    ],
  },
  id: `${PAGE}#faq`,
  never: ["url", "name", "about", "publisher"],
  required: [
    { field: "inLanguage", bad: "not a tag" },
    { field: "questions", bad: [] },
  ],
});
