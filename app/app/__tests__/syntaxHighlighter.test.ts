import {
  highlightPineScript,
  getTokenColor,
  renderPineCodeTokens,
} from "../components/code/SyntaxHighlighter";

describe("highlightPineScript", () => {
  it("correctly tokenizes single line comments", () => {
    const code = "//@version=6\n// this is a comment\nx = close";
    const tokens = highlightPineScript(code);
    expect(tokens.some((t) => t.type === "comment" && t.text.includes("//@version=6"))).toBe(true);
    expect(tokens.some((t) => t.type === "comment" && t.text.includes("// this is a comment"))).toBe(true);
  });

  it("safely tokenizes closed multi-line comments", () => {
    const code = "/* multi-line\ncomment */\nx = 1";
    const tokens = highlightPineScript(code);
    const commentToken = tokens.find((t) => t.type === "comment");
    expect(commentToken).toBeDefined();
    expect(commentToken?.text).toBe("/* multi-line\ncomment */");
  });

  it("safely tokenizes unclosed multi-line comments reaching the end of input without cutting off the last character", () => {
    const code = "/* unclosed comment *";
    const tokens = highlightPineScript(code);
    const commentToken = tokens.find((t) => t.type === "comment");
    expect(commentToken).toBeDefined();
    expect(commentToken?.text).toBe("/* unclosed comment *");
  });

  it("tokenizes keywords and strategy constants", () => {
    const code = "strategy.long strategy.short if var float";
    const tokens = highlightPineScript(code);
    expect(tokens.some((t) => t.type === "strategy-constant")).toBe(true);
  });

  it("tokenizes double-quoted and single-quoted strings", () => {
    const code = 'strategy("Double Quote") strategy(\'Single Quote\')';
    const tokens = highlightPineScript(code);
    const stringTokens = tokens.filter((t) => t.type === "string");
    expect(stringTokens.length).toBe(2);
    expect(stringTokens[0].text).toBe('"Double Quote"');
    expect(stringTokens[1].text).toBe("'Single Quote'");
    expect(getTokenColor("string")).toBe("#388e3c");
  });

  it("returns consistent colors for tokens", () => {
    expect(getTokenColor("keyword")).toBe("#5b9cf6");
    expect(getTokenColor("comment")).toBe("#9CA3AF");
    expect(getTokenColor("number")).toBe("#f57f17");
    expect(getTokenColor("strategy-constant")).toBe("#f77c80");
    expect(getTokenColor("parenthesis")).toBe("#e6e6e6");
    expect(getTokenColor("color-constant", "color.blue")).toBe("#2196F3");
    expect(getTokenColor("color-constant", "color.red")).toBe("#F44336");
    expect(getTokenColor("if-keyword")).toBe("#42bda8");
    expect(getTokenColor("var-float-keyword")).toBe("#42bda8");
    expect(getTokenColor("close-identifier")).toBe("#cf6a6d");
    expect(getTokenColor("identifier")).toBe("#FFFFFF");
  });

  it("returns empty array for empty string", () => {
    expect(highlightPineScript("")).toEqual([]);
  });
});
