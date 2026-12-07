/** @jest-environment node */
import { toPlainQuestionText, toPlainText } from "@/lib/schema/core/plainText";
import {
  toPlainQuestionText as originalQuestion,
  toPlainText as original,
} from "@/lib/faq/buildFaqSchema";

describe("toPlainText (spec: Answer.text · S25): the one shared helper", () => {
  it("is the same function as in lib/faq/buildFaqSchema.ts", () => {
    expect(toPlainText).toBe(original);
  });

  it.each([[undefined], [null], [42], [{}], [[]], [""]])("returns an empty string for %p", (value) => {
    expect(toPlainText(value)).toBe("");
  });

  describe("HTML", () => {
    it.each([
      ["inline tags vanish without a gap", "<p>Use <b>PineGen</b>, <i>please</i>.</p>", "Use PineGen, please."],
      ["block tags separate words", "<p>One</p><p>Two</p><div>Three</div>", "One Two Three"],
      ["line breaks", "Line one<br>Line two<br/>Line three", "Line one Line two Line three"],
      ["lists", "<ul><li>One</li><li>Two</li></ul>", "One Two"],
      ["table cells", "<table><tr><td>A</td><td>B</td></tr></table>", "A B"],
      ["attributes", "<a href='/x' class=\"y\">link</a> and <span data-a=1>text</span>", "link and text"],
      ["scripts and styles", "Before<script>alert(1)</script>After<style>p{color:red}</style>", "Before After"],
      ["comments", "A<!-- hidden -->B", "A B"],
      ["a lone less-than sign is text, not a tag", "a < b and c > d", "a < b and c > d"],
      ["headings", "<h2>Title</h2><p>Body</p>", "Title Body"],
    ])("%s", (_label, input, expected) => {
      expect(toPlainText(input)).toBe(expected);
    });
  });

  describe("entities", () => {
    it.each([
      ["named", "Fish &amp; chips &quot;to go&quot; &apos;now&apos;", `Fish & chips "to go" 'now'`],
      ["numeric", "&#8211; and &#x2014; and &#169;", "– and — and ©"],
      ["no double decoding", "&amp;lt;b&amp;gt;", "&lt;b&gt;"],
      ["escaped tags stay text", "&lt;b&gt;bold&lt;/b&gt;", "<b>bold</b>"],
      ["unknown names stay", "&unknown; and &#0; and &#1114112;", "&unknown; and &#0; and &#1114112;"],
      ["non-breaking space", "a&nbsp;&nbsp;b", "a b"],
    ])("%s", (_label, input, expected) => {
      expect(toPlainText(input)).toBe(expected);
    });
  });

  describe("Markdown", () => {
    it.each([
      ["headings", "# Title\n\n## Sub\n\nText", "Title Sub Text"],
      ["bold, italic and strikethrough", "**bold** and *italic* and _under_ and __strong__ and ~~gone~~", "bold and italic and under and strong and gone"],
      ["inline code", "Run `npm test` now", "Run npm test now"],
      ["fenced code keeps the code", "Before\n```js\nlet x = 1;\n```\nAfter", "Before let x = 1; After"],
      ["links and images", "[docs](https://x.com/a 'Docs') and ![logo](/l.png) and [ref][1]", "docs and logo and ref"],
      ["autolinks", "See <https://www.pinegen.ai/docs> now", "See https://www.pinegen.ai/docs now"],
      ["lists", "- one\n* two\n+ three\n1. four\n2) five", "one two three four five"],
      ["blockquotes", "> quoted\n> text", "quoted text"],
      ["horizontal rules", "above\n---\nbelow\n***\nend", "above below end"],
      ["tables", "| a | b |\n|---|---|\n| 1 | 2 |", "a b 1 2"],
      ["snake_case and sums stay", "use snake_case_names and 5 * 3 * 2 here", "use snake_case_names and 5 * 3 * 2 here"],
    ])("%s", (_label, input, expected) => {
      expect(toPlainText(input)).toBe(expected);
    });
  });

  it("handles HTML, Markdown and entities together", () => {
    expect(toPlainText("<p><strong>Yes</strong> &mdash; see [pricing](/pricing) &amp; <em>more</em>.</p>")).toBe(
      "Yes — see pricing & more.",
    );
  });

  it("collapses every run of whitespace to one space and trims", () => {
    expect(toPlainText("  a \n\n  b\t\tc \r\n d  ")).toBe("a b c d");
  });

  it("is idempotent", () => {
    for (const sample of ["<p>One &amp; <b>two</b></p>", "# Hi\n\n- a\n- b", "plain text", "a < b", "**x** and `y`"]) {
      expect(toPlainText(toPlainText(sample))).toBe(toPlainText(sample));
    }
  });
});

describe("toPlainQuestionText (FAQ questions, DECISIONS PR-13): keeps the number the writer typed", () => {
  it("is the same function as in lib/faq/buildFaqSchema.ts", () => {
    expect(toPlainQuestionText).toBe(originalQuestion);
  });

  it.each([[undefined], [null], [42], [{}], [[]], [""], ["1. "], ["  2)  "]])("returns an empty string for %p", (value) => {
    expect(toPlainQuestionText(value)).toBe("");
  });

  it.each([
    ["keeps a leading 'N. ' number (live site shows it)", "1. Is Pine Script AI reliable?", "1. Is Pine Script AI reliable?"],
    ["keeps a leading 'N) ' number", "2) Can beginners use it?", "2) Can beginners use it?"],
    ["multi-digit numbers", "12. What changed in v6?", "12. What changed in v6?"],
    ["leading whitespace and newlines before the number", "\n  3.   Why?  ", "3. Why?"],
    ["still strips backticks after the number (PR-7)", "4. Why does `request.security()` repaint?", "4. Why does request.security() repaint?"],
    ["still strips bold markers around the whole question", "**Q1. Why does my scanner fail?**", "Q1. Why does my scanner fail?"],
    ["bold around a numbered question keeps the number", "**5. Is it safe?**", "5. Is it safe?"],
    ["HTML around a numbered question keeps the number", "<p>6. Is it <b>free</b>?</p>", "6. Is it free?"],
    ["entities are decoded", "7. Fish &amp; chips?", "7. Fish & chips?"],
    ["a decimal is not a question number", "1.5x faster backtests?", "1.5x faster backtests?"],
    ["questions without a number match toPlainText", "Why does `x` repaint?", "Why does x repaint?"],
  ])("%s", (_label, input, expected) => {
    expect(toPlainQuestionText(input)).toBe(expected);
  });

  it("differs from toPlainText only by the kept number", () => {
    const raw = "1. Is AI-generated Pine Script **always** accurate?";
    expect(toPlainText(raw)).toBe("Is AI-generated Pine Script always accurate?");
    expect(toPlainQuestionText(raw)).toBe("1. Is AI-generated Pine Script always accurate?");
  });

  it("is idempotent", () => {
    for (const sample of ["1. Is it **safe**?", "<p>2) Why?</p>", "Plain question?", "**Q3. Bold?**"]) {
      expect(toPlainQuestionText(toPlainQuestionText(sample))).toBe(toPlainQuestionText(sample));
    }
  });
});
