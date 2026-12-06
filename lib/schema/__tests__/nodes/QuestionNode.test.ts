/** @jest-environment node */
import { AnswerNode } from "@/lib/schema/nodes/level4-grandchildren/AnswerNode";
import { QuestionNode, type QuestionInput } from "@/lib/schema/nodes/level3-children/QuestionNode";
import { createTestContext, TEST_CANONICAL } from "@/lib/schema/testing/createTestContext";
import { describeNode } from "@/lib/schema/testing/describeNode";

describeNode<QuestionInput>({
  title: "QuestionNode (spec: Question rows · S2 · S23)",
  make: (ctx, input) => new QuestionNode(ctx, input),
  input: ({ ctx }) => ({
    n: 3,
    name: "What is PineGen AI?",
    acceptedAnswer: new AnswerNode(ctx, { text: "A Pine Script generator for TradingView." }),
  }),
  expected: ({ ids }) => ({
    "@type": "Question",
    "@id": ids.question(TEST_CANONICAL, 3),
    name: "What is PineGen AI?",
    acceptedAnswer: { "@type": "Answer", text: "A Pine Script generator for TradingView." },
  }),
  id: ({ ids }) => ids.question(TEST_CANONICAL, 3),
  never: ["subjectOf"],
  required: [
    { field: "n", bad: 0 },
    { field: "name", bad: "" },
    { field: "acceptedAnswer", bad: { text: "not a node" } },
  ],
});

describe("QuestionNode without a canonical URL", () => {
  it("is null and says why", () => {
    const { ctx, logger } = createTestContext({ canonicalUrl: null });
    const node = new QuestionNode(ctx, { n: 1, name: "Q?", acceptedAnswer: new AnswerNode(ctx, { text: "A." }) });
    expect(node.ref()).toBeNull();
    expect(node.toJsonLd()).toBeNull();
    expect(logger.find("error", "canonical URL")).toBeDefined();
  });

  it("counts from 1: the @id of question 1 and question 2 differ", () => {
    const { ctx, ids } = createTestContext();
    const answer = new AnswerNode(ctx, { text: "A." });
    expect(new QuestionNode(ctx, { n: 1, name: "Q1?", acceptedAnswer: answer }).ref()).toEqual({ "@id": `${ids.pageBase(TEST_CANONICAL)}#faq-question-1` });
    expect(new QuestionNode(ctx, { n: 2, name: "Q2?", acceptedAnswer: answer }).ref()).toEqual({ "@id": `${ids.pageBase(TEST_CANONICAL)}#faq-question-2` });
  });
});
