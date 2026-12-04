/** @jest-environment node */
import { AnswerNode, type AnswerInput } from "@/lib/schema/nodes/level4-grandchildren/AnswerNode";
import { createTestContext } from "@/lib/schema/testing/createTestContext";
import { describeNode } from "@/lib/schema/testing/describeNode";

describeNode<AnswerInput>({
  title: "AnswerNode (spec: Answer.text · S25)",
  make: (ctx, input) => new AnswerNode(ctx, input),
  input: { text: "<p>Use <b>PineGen</b> &amp; **TradingView**.</p>" },
  expected: { "@type": "Answer", text: "Use PineGen & TradingView." },
  id: null,
  required: [{ field: "text", bad: "<p> </p>" }],
});

describe("AnswerNode plain text", () => {
  it.each([
    ["HTML", "<p>First.</p><p>Second <a href='/x'>link</a>.</p>", "First. Second link."],
    ["Markdown", "## Title\n\n- one\n- two\n\n[docs](https://www.pinegen.ai/docs)", "Title one two docs"],
    ["entities", "Fish &amp; chips &lt;3 &#8211; &nbsp;ok", "Fish & chips <3 – ok"],
    ["stray whitespace", "  a \n\n  b\t c  ", "a b c"],
  ])("removes %s", (_label, text, expected) => {
    const { ctx } = createTestContext();
    expect(new AnswerNode(ctx, { text }).toJsonLd()).toEqual({ "@type": "Answer", text: expected });
  });
});
