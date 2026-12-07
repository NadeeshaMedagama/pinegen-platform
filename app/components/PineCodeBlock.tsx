"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { PINE_SCRIPT_KEYWORDS } from "../utils/pineScriptKeywords";

type PineToken = {
  text: string;
  type: string;
};

export const highlightPineScript = (code: string): PineToken[] => {
  if (!code) return [];

  const keywords = PINE_SCRIPT_KEYWORDS;

  const tokens: PineToken[] = [];
  let i = 0;
  const len = code.length;

  while (i < len) {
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

    if (code[i] === "/" && i + 1 < len && code[i + 1] === "*") {
      let comment = "/*";
      i += 2;
      while (i < len - 1) {
        comment += code[i];
        if (code[i] === "*" && code[i + 1] === "/") {
          comment += code[i + 1];
          i += 2;
          break;
        }
        i++;
      }
      tokens.push({ text: comment, type: "comment" });
      continue;
    }

    if (code[i] === '"') {
      let str = '"';
      i++;
      let escaped = false;
      while (i < len) {
        if (escaped) {
          str += code[i];
          escaped = false;
        } else if (code[i] === "\\") {
          str += code[i];
          escaped = true;
        } else if (code[i] === '"') {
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

    if (/[a-zA-Z_]/.test(code[i])) {
      let word = "";
      while (i < len && /[a-zA-Z0-9_.]/.test(code[i])) {
        word += code[i];
        i++;
      }

      const lowerWord = word.toLowerCase();

      if (
        lowerWord === "strategy.long" ||
        lowerWord === "strategy.short" ||
        lowerWord === "strategy.percent_of_equity" ||
        lowerWord === "true" ||
        lowerWord === "false" ||
        lowerWord === "na" ||
        lowerWord === "null" ||
        lowerWord === "undefined" ||
        lowerWord === "nan" ||
        lowerWord === "inf" ||
        lowerWord === "infinity" ||
        lowerWord === "location.belowbar" ||
        lowerWord === "location.abovebar" ||
        lowerWord === "location.belowprice" ||
        lowerWord === "location.aboveprice" ||
        lowerWord === "location.belowvolume" ||
        lowerWord === "location.abovevolume" ||
        lowerWord === "location.belowopen" ||
        lowerWord === "location.aboveopen" ||
        lowerWord === "location.belowclose" ||
        lowerWord === "shape.arrowup" ||
        lowerWord === "shape.arrowdown" ||
        lowerWord === "shape.circle" ||
        lowerWord === "shape.diamond" ||
        lowerWord === "shape.square" ||
        lowerWord === "shape.cross" ||
        lowerWord === "shape.xcross" ||
        lowerWord === "shape.triangleup" ||
        lowerWord === "shape.triangledown" ||
        lowerWord === "shape.triangleleft" ||
        lowerWord === "shape.triangleright" ||
        lowerWord === "shape.triangleupleft" ||
        lowerWord === "shape.triangleupright" ||
        lowerWord === "shape.triangledownleft" ||
        lowerWord === "shape.triangledownright" ||
        lowerWord === "shape.triangleleftup" ||
        lowerWord === "shape.trianglerightdown" ||
        lowerWord === "high" ||
        lowerWord === "low" ||
        lowerWord === "open" ||
        lowerWord === "close" ||
        lowerWord === "volume" ||
        lowerWord === "time" ||
        lowerWord === "timenow" ||
        lowerWord === "bar_index" ||
        lowerWord === "barstate.isconfirmed" ||
        lowerWord === "barstate.islast" ||
        lowerWord === "barstate.isrealtime"
      ) {
        tokens.push({ text: word, type: "close-identifier" });
      } else if (lowerWord === "if") {
        tokens.push({ text: word, type: "if-keyword" });
      } else if (lowerWord === "var" || lowerWord === "float") {
        tokens.push({ text: word, type: "var-float-keyword" });
      } else if (lowerWord.startsWith("color.")) {
        tokens.push({ text: word, type: "color-constant" });
      } else if (keywords.has(lowerWord)) {
        tokens.push({ text: word, type: "keyword" });
      } else {
        tokens.push({ text: word, type: "identifier" });
      }
      continue;
    }

    if (code[i] === "(" || code[i] === ")") {
      tokens.push({ text: code[i], type: "parenthesis" });
      i++;
      continue;
    }

    if (code[i] === "[" || code[i] === "]") {
      tokens.push({ text: code[i], type: "bracket" });
      i++;
      continue;
    }

    if (code[i] === "=" || code[i] === ",") {
      tokens.push({ text: code[i], type: "operator-blue" });
      i++;
      continue;
    }

    tokens.push({ text: code[i], type: "operator" });
    i++;
  }

  return tokens;
};

type TypewriterCodeProps = {
  code: string;
  isStreaming?: boolean;
  speed?: number;
  resetKey?: string | number | null;
  cursorComponent?: React.ReactNode;
  containerClassName?: string;
};

const TypewriterCode: React.FC<TypewriterCodeProps> = ({
  code,
  isStreaming = false,
  speed = 30,
  resetKey = null,
  cursorComponent = null,
  containerClassName = "max-h-96 overflow-y-auto overflow-x-auto code-scrollbar",
}) => {
  const [displayedCode, setDisplayedCode] = useState("");
  const [currentIndex, setCurrentIndex] = useState(0);
  const codeRef = useRef<HTMLDivElement | null>(null);
  const prevCodeRef = useRef("");
  const prevResetKeyRef = useRef<string | number | null>(null);
  const scrollThrottleRef = useRef<number | null>(null);
  const lastScrollTimeRef = useRef(0);
  const updateQueueRef = useRef<number[]>([]);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (
      code !== prevCodeRef.current ||
      (resetKey !== null && resetKey !== prevResetKeyRef.current)
    ) {
      prevCodeRef.current = code;
      prevResetKeyRef.current = resetKey;
      setDisplayedCode("");
      setCurrentIndex(0);
    }
  }, [code, resetKey]);

  useEffect(() => {
    if (!isStreaming) {
      setDisplayedCode(code);
      setCurrentIndex(code.length);
      return;
    }

    if (currentIndex < code.length) {
      const timer = setTimeout(() => {
        const nextIndex = currentIndex + 1;
        const chunkSize = speed < 20 ? 3 : 2;
        const targetIndex = Math.min(nextIndex + chunkSize - 1, code.length);

        updateQueueRef.current.push(targetIndex);

        if (!rafRef.current) {
          rafRef.current = requestAnimationFrame(() => {
            if (updateQueueRef.current.length > 0) {
              const latestIndex = Math.max(...updateQueueRef.current);

              if (latestIndex > currentIndex) {
                setDisplayedCode(code.slice(0, latestIndex));
                setCurrentIndex(latestIndex);
              }

              updateQueueRef.current = [];

              const now = Date.now();
              if (now - lastScrollTimeRef.current > 150) {
                lastScrollTimeRef.current = now;

                if (scrollThrottleRef.current) {
                  cancelAnimationFrame(scrollThrottleRef.current);
                }

                scrollThrottleRef.current = requestAnimationFrame(() => {
                  if (codeRef.current) {
                    codeRef.current.scrollTo({
                      top: codeRef.current.scrollHeight,
                      behavior: "smooth",
                    });
                  }
                });
              }
            }
            rafRef.current = null;
          });
        }
      }, speed);

      return () => {
        clearTimeout(timer);
        if (rafRef.current) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
        if (scrollThrottleRef.current) {
          cancelAnimationFrame(scrollThrottleRef.current);
        }
      };
    }
  }, [code, currentIndex, isStreaming, speed]);

  const getColor = (type: string, text?: string) => {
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
      case "bracket":
        return "#42bda8";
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
        return "#FF69B4";
      case "var-float-keyword":
        return "#42bda8";
      case "close-identifier":
        return "#cf6a6d";
      case "identifier":
        return "#FFFFFF";
      case "operator-blue":
        return "#42bda8";
      case "operator":
      default:
        return "#FFFFFF";
    }
  };

  const lines = (displayedCode || "").split("\n");
  const result: React.ReactNode[] = [];

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    const line = lines[lineIdx];
    const tokens = highlightPineScript(line);

    const lineElements: React.ReactNode[] = [];
    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i];
      const color = getColor(token.type, token.text);
      const isParenthesis =
        token.type === "parenthesis" ||
        token.type === "bracket" ||
        token.type === "operator-blue";
      const style = isParenthesis
        ? {
            color,
            letterSpacing: "0.3px",
            paddingLeft: "5px",
            paddingRight: "5px",
          }
        : { color, letterSpacing: "0.3px" };

      lineElements.push(
        <span key={`line-${lineIdx}-token-${i}`} style={style}>
          {token.text}
        </span>
      );
    }

    result.push(
      <div
        key={`line-${lineIdx}`}
        style={{ lineHeight: "1.6", minHeight: "1.6em" }}
      >
        {lineElements.length > 0 ? (
          lineElements
        ) : (
          <span style={{ color: "#FFFFFF", letterSpacing: "0.3px" }}>
            {"\u00A0"}
          </span>
        )}
      </div>
    );
  }

  return (
    <motion.div
      className={containerClassName}
      ref={codeRef}
      layout
      transition={{
        layout: {
          duration: 0.25,
          ease: [0.25, 0.46, 0.45, 0.94],
        },
      }}
      style={{
        scrollBehavior: "smooth",
        transition: "height 0.25s ease-out",
      }}
    >
      <code
        style={{
          display: "block",
          contain: "layout style paint",
          willChange: "contents",
          backfaceVisibility: "hidden",
          WebkitBackfaceVisibility: "hidden",
          transform: "translateZ(0)",
          WebkitTransform: "translateZ(0)",
          transition: "none",
          isolation: "isolate",
          paddingBottom: "3em",
          minHeight: "fit-content",
          lineHeight: "1.6",
        }}
      >
        <span
          style={{
            display: "block",
            whiteSpace: "pre",
            wordBreak: "normal",
            contain: "contents",
            minWidth: "100%",
            width: "max-content",
          }}
        >
          {result}
        </span>
        {isStreaming && cursorComponent}
      </code>
    </motion.div>
  );
};

export default TypewriterCode;
