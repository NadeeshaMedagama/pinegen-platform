import React from "react";
import { PINE_SCRIPT_KEYWORDS } from "../../../utils/pineScriptKeywords";

export const getTokenColor = (type: string, text?: string): string => {
  switch (type) {
    case "comment":
      return "#9CA3AF";
    case "keyword":
      return "#5b9cf6";
    case "string":
      return "#388e3c";
    case "number":
      return "#f57f17";
    case "strategy-constant":
      return "#f77c80";
    case "parenthesis":
      return "#e6e6e6";
    case "color-constant":
      if (text) {
        const colorName = text.toLowerCase();
        if (colorName === "color.blue") return "#2196F3";
        if (colorName === "color.red") return "#F44336";
        if (colorName === "color.green") return "#4CAF50";
        if (colorName === "color.orange") return "#FF9800";
        if (colorName === "color.yellow") return "#FFEB3B";
        if (colorName === "color.purple") return "#9C27B0";
        if (colorName === "color.lime") return "#CDDC39";
        if (colorName === "color.aqua") return "#00BCD4";
        if (colorName === "color.maroon") return "#800000";
        if (colorName === "color.navy") return "#000080";
        if (colorName === "color.olive") return "#808000";
        if (colorName === "color.teal") return "#008080";
        if (colorName === "color.fuchsia") return "#FF00FF";
        if (colorName === "color.silver") return "#C0C0C0";
        if (colorName === "color.gray") return "#808080";
        if (colorName === "color.black") return "#000000";
        if (colorName === "color.white") return "#FFFFFF";
        if (colorName === "color.new") return "#7DD3FC";
      }
      return "#7DD3FC";
    case "if-keyword":
    case "var-float-keyword":
    case "bracket":
    case "operator-blue":
      return "#42bda8";
    case "close-identifier":
      return "#cf6a6d";
    case "identifier":
    case "operator":
    default:
      return "#FFFFFF";
  }
};

export const renderPineCodeTokens = (line: string): React.ReactNode => {
  const tokens = highlightPineScript(line);
  if (!tokens || tokens.length === 0) {
    return (
      <span style={{ color: "#FFFFFF", letterSpacing: "0.3px" }}>
        {"\u00A0"}
      </span>
    );
  }
  return tokens.map((token, idx) => (
    <span
      key={`token-${idx}`}
      style={{
        color: getTokenColor(token.type, token.text),
        letterSpacing: "0.3px",
      }}
    >
      {token.text}
    </span>
  ));
};

// Pine Script syntax highlighter
export const highlightPineScript = (code: string) => {
  if (!code) return [];

  // Use the imported Pine Script keywords Set for O(1) lookup performance
  // This Set contains all Pine Script v6 keywords, built-in functions, and constants
  // See app/utils/pineScriptKeywords.ts for the complete list and documentation
  const keywords = PINE_SCRIPT_KEYWORDS;

  const tokens: Array<{ text: string; type: string }> = [];
  let i = 0;
  const len = code.length;

  while (i < len) {
    // Comments (single line)
    if (code[i] === "/" && i + 1 < len && code[i + 1] === "/") {
      let comment = "//";
      i += 2;
      while (i < len && code[i] !== "\n") {
        comment += code[i];
        i++;
      }
      tokens.push({ text: comment, type: "comment" });
      continue;
    }

    // Multi-line comments
    if (code[i] === "/" && i + 1 < len && code[i + 1] === "*") {
      let comment = "/*";
      i += 2;
      while (i < len) {
        if (code[i] === "*" && i + 1 < len && code[i + 1] === "/") {
          comment += "*/";
          i += 2;
          break;
        }
        comment += code[i];
        i++;
      }
      tokens.push({ text: comment, type: "comment" });
      continue;
    }

    // Strings (double or single quotes)
    if (code[i] === '"' || code[i] === "'") {
      const quoteChar = code[i];
      let str = quoteChar;
      i++;
      let escaped = false;
      while (i < len) {
        if (escaped) {
          str += code[i];
          escaped = false;
        } else if (code[i] === "\\") {
          str += code[i];
          escaped = true;
        } else if (code[i] === quoteChar) {
          str += code[i];
          i++;
          break;
        } else {
          str += code[i];
        }
        i++;
      }
      tokens.push({ text: str, type: "string" });
      continue;
    }

    // Numbers (integers and floats)
    if (/\d/.test(code[i])) {
      let num = "";
      let hasDot = false;
      while (i < len) {
        if (code[i] === "." && !hasDot) {
          hasDot = true;
          num += code[i];
        } else if (/\d/.test(code[i])) {
          num += code[i];
        } else {
          break;
        }
        i++;
      }
      tokens.push({ text: num, type: "number" });
      continue;
    }

    // Identifiers and keywords
    if (/[a-zA-Z_]/.test(code[i])) {
      let word = "";
      while (i < len && /[a-zA-Z0-9_.]/.test(code[i])) {
        word += code[i];
        i++;
      }

      // Check if it's a strategy constant (strategy.long, strategy.short)
      if (
        word.toLowerCase() === "strategy.long" ||
        word.toLowerCase() === "strategy.short"
      ) {
        tokens.push({ text: word, type: "strategy-constant" });
      }
      // Check if it's "if" - special pink color
      else if (word.toLowerCase() === "if") {
        tokens.push({ text: word, type: "if-keyword" });
      }
      // Check if it's "var" or "float" - special teal color
      else if (
        word.toLowerCase() === "var" ||
        word.toLowerCase() === "float" ||
        word.toLowerCase() === "int" ||
        word.toLowerCase() === "bool" ||
        word.toLowerCase() === "string" ||
        word.toLowerCase() === "color" ||
        word.toLowerCase() === "timeframe" ||
        word.toLowerCase() === "symbol" ||
        word.toLowerCase() === "session" ||
        word.toLowerCase() === "source"
      ) {
        tokens.push({ text: word, type: "var-float-keyword" });
      }
      // Check if it's "close" - special color
      else if (
        word.toLowerCase() === "close" ||
        word.toLowerCase() === "strategy.percent_of_equity" ||
        word.toLowerCase() === "true" ||
        word.toLowerCase() === "false" ||
        word.toLowerCase() === "na" ||
        word.toLowerCase() === "null" ||
        word.toLowerCase() === "undefined" ||
        word.toLowerCase() === "nan" ||
        word.toLowerCase() === "inf" ||
        word.toLowerCase() === "infinity" ||
        word.toLowerCase() === "location.belowbar" ||
        word.toLowerCase() === "location.abovebar" ||
        word.toLowerCase() === "location.belowprice" ||
        word.toLowerCase() === "location.aboveprice" ||
        word.toLowerCase() === "location.belowvolume" ||
        word.toLowerCase() === "location.abovevolume" ||
        word.toLowerCase() === "location.belowopen" ||
        word.toLowerCase() === "location.aboveopen" ||
        word.toLowerCase() === "location.belowclose" ||
        word.toLowerCase() === "shape.arrowup" ||
        word.toLowerCase() === "shape.arrowdown" ||
        word.toLowerCase() === "shape.circle" ||
        word.toLowerCase() === "shape.diamond" ||
        word.toLowerCase() === "shape.square" ||
        word.toLowerCase() === "shape.triangle" ||
        word.toLowerCase() === "shape.x" ||
        word.toLowerCase() === "shape.plus" ||
        word.toLowerCase() === "shape.minus" ||
        word.toLowerCase() === "shape.line" ||
        word.toLowerCase() === "shape.lineup" ||
        word.toLowerCase() === "shape.linedown" ||
        word.toLowerCase() === "shape.lineupdown" ||
        word.toLowerCase() === "size.tiny" ||
        word.toLowerCase() === "size.small" ||
        word.toLowerCase() === "size.medium" ||
        word.toLowerCase() === "size.large" ||
        word.toLowerCase() === "size.huge" ||
        word.toLowerCase() === "size.giant" ||
        word.toLowerCase() === "size.massive" ||
        word.toLowerCase() === "size.colossal" ||
        word.toLowerCase() === "size.enormous" ||
        word.toLowerCase() === "size.gigantic" ||
        word.toLowerCase() === "shape.triangleup" ||
        word.toLowerCase() === "shape.triangledown" ||
        word.toLowerCase() === "shape.triangleleft" ||
        word.toLowerCase() === "shape.triangleright" ||
        word.toLowerCase() === "shape.triangleupleft" ||
        word.toLowerCase() === "shape.triangleupright" ||
        word.toLowerCase() === "shape.triangledownleft" ||
        word.toLowerCase() === "shape.triangledownright" ||
        word.toLowerCase() === "shape.triangleleftup" ||
        word.toLowerCase() === "shape.trianglerightdown" ||
        word.toLowerCase() === "high" ||
        word.toLowerCase() === "low" ||
        word.toLowerCase() === "open" ||
        word.toLowerCase() === "close" ||
        word.toLowerCase() === "volume" ||
        word.toLowerCase() === "time" ||
        word.toLowerCase() === "timenow" ||
        word.toLowerCase() === "bar_index" ||
        word.toLowerCase() === "barstate" ||
        word.toLowerCase() === "timeframe"
      ) {
        tokens.push({ text: word, type: "close-identifier" });
      }
      // Check if it's a color constant (starts with color.)
      else if (word.toLowerCase().startsWith("color.")) {
        tokens.push({ text: word, type: "color-constant" });
      }
      // Check if it's a keyword
      else if (keywords.has(word.toLowerCase())) {
        tokens.push({ text: word, type: "keyword" });
      }
      // Regular identifier
      else {
        tokens.push({ text: word, type: "identifier" });
      }
      continue;
    }

    // Parentheses - special color
    if (code[i] === "(" || code[i] === ")") {
      tokens.push({ text: code[i], type: "parenthesis" });
      i++;
      continue;
    }

    // Square brackets - special teal color
    if (code[i] === "[" || code[i] === "]") {
      tokens.push({ text: code[i], type: "bracket" });
      i++;
      continue;
    }

    // Special operators that should be blue (= and ,)
    if (code[i] === "=" || code[i] === ",") {
      tokens.push({ text: code[i], type: "operator-blue" });
      i++;
      continue;
    }

    // Operators and punctuation (white)
    tokens.push({ text: code[i], type: "operator" });
    i++;
  }

  return tokens;
};
