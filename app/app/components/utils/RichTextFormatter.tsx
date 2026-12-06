"use client";
import React from "react";
import { FiCopy, FiCheck } from "react-icons/fi";
import { renderPineCodeTokens } from "../code/SyntaxHighlighter";

const MarkdownCodeBlock = ({ code, language }: { code: string; language: string }) => {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy code:", err);
    }
  };

  return (
    <div className="bg-[#111419] rounded-xl my-4 overflow-hidden border border-[#1f242d] relative group">
      <div className="flex items-center justify-between px-4 py-2 bg-[#161921] border-b border-[#1f242d]">
        <span className="text-xs text-[#A3AAB8] font-medium uppercase tracking-wider">
          {language || "code"}
        </span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/80 hover:text-white transition-colors"
          aria-label="Copy code"
        >
          {copied ? <FiCheck className="w-3.5 h-3.5" /> : <FiCopy className="w-3.5 h-3.5" />}
          <span>{copied ? "Copied!" : "Copy"}</span>
        </button>
      </div>
      <div
        className="p-4 overflow-x-auto text-[#F1F5F9] font-mono text-sm leading-[1.6] whitespace-pre code-scrollbar"
        style={{ wordBreak: "normal", tabSize: 2, letterSpacing: "0.3px" }}
      >
        {(language && (language.toLowerCase().includes("pine") || language.toLowerCase() === "pinescript")) ||
        (!language && (code.includes("//@version") || code.includes("strategy(") || code.includes("indicator("))) ? (
          code.split("\n").map((line, lIdx) => (
            <div key={lIdx}>
              {renderPineCodeTokens(line)}
            </div>
          ))
        ) : (
          code
        )}
      </div>
    </div>
  );
};

// Rich text formatter for markdown-like syntax
export const formatRichText = (text: string) => {
  try {
    if (!text || typeof text !== "string") return null;

    // Limit text length to prevent memory issues
    const maxTextLength = 50000;
    if (text.length > maxTextLength) {
      text =
        text.substring(0, maxTextLength) + "\n\n[Text truncated due to length]";
    }

    const lines = text.split("\n");
    const maxLines = 1000; // Prevent too many lines
    if (lines.length > maxLines) {
      lines.splice(maxLines);
      lines.push("[Content truncated due to too many lines]");
    }
    const elements: React.JSX.Element[] = [];
    let listItems: string[] = [];
    let listType: "ul" | "ol" | null = null;
    let listKey = 0;
    
    let inCodeBlock = false;
    let codeLanguage = "";
    let codeContent: string[] = [];
    let codeBlockKey = 0;

    const flushList = () => {
      if (listItems.length > 0 && listType) {
        const ListTag = listType;
        elements.push(
          <ListTag
            key={`list-${listKey++}`}
            className={
              listType === "ul"
                ? "list-disc list-inside space-y-1 my-2"
                : "list-decimal list-inside space-y-1 my-2"
            }
          >
            {listItems.map((item, idx) => (
              <li key={idx} className="leading-relaxed break-words">
                {formatInlineText(item)}
              </li>
            ))}
          </ListTag>
        );
        listItems = [];
        listType = null;
      }
    };

    const formatInlineText = (line: string) => {
      try {
        // Input validation and safety checks
        if (!line || typeof line !== "string") {
          return "";
        }

        // Limit the length to prevent memory issues
        const maxLength = 10000;
        if (line.length > maxLength) {
          line = line.substring(0, maxLength) + "...";
        }

        const parts: (string | React.JSX.Element)[] = [];
        let remaining = line;
        let key = 0;
        let iterations = 0;
        const maxIterations = 1000; // Prevent infinite loops
        const maxParts = 500; // Prevent array from growing too large

        while (
          remaining.length > 0 &&
          iterations < maxIterations &&
          parts.length < maxParts
        ) {
          iterations++;

          // Bold: **text**
          const boldMatch = remaining.match(/^\*\*(.+?)\*\*/);
          if (boldMatch) {
            try {
              if (parts.length < maxParts) {
                parts.push(
                  <strong key={`bold-${key++}`} className="font-bold">
                    {boldMatch[1]}
                  </strong>
                );
                remaining = remaining.slice(boldMatch[0].length);
                continue;
              } else {
                break;
              }
            } catch (error) {
              console.warn("Error processing bold text:", error);
              if (parts.length < maxParts) {
                parts.push(remaining);
              }
              break;
            }
          }

          // Italic: *text* (but not **)
          const italicMatch = remaining.match(/^\*([^*]+?)\*/);
          if (italicMatch) {
            try {
              if (parts.length < maxParts) {
                parts.push(
                  <em key={`italic-${key++}`} className="italic">
                    {italicMatch[1]}
                  </em>
                );
                remaining = remaining.slice(italicMatch[0].length);
                continue;
              } else {
                break;
              }
            } catch (error) {
              console.warn("Error processing italic text:", error);
              if (parts.length < maxParts) {
                parts.push(remaining);
              }
              break;
            }
          }

          // Inline code: `code`
          const codeMatch = remaining.match(/^`(.+?)`/);
          if (codeMatch) {
            try {
              if (parts.length < maxParts) {
                parts.push(
                  <code
                    key={`code-${key++}`}
                    className="bg-[#1a1a1a] text-[#e8e8e8] px-1.5 py-0.5 rounded text-sm font-mono break-words whitespace-pre-wrap"
                  >
                    {codeMatch[1]}
                  </code>
                );
                remaining = remaining.slice(codeMatch[0].length);
                continue;
              } else {
                break;
              }
            } catch (error) {
              console.warn("Error processing code text:", error);
              if (parts.length < maxParts) {
                parts.push(remaining);
              }
              break;
            }
          }

          // Regular text
          try {
            const nextSpecial = remaining.search(/\*\*|\*|`/);
            if (nextSpecial === -1) {
              if (parts.length < maxParts) {
                parts.push(remaining);
              }
              break;
            } else {
              if (parts.length < maxParts) {
                parts.push(remaining.slice(0, nextSpecial));
                remaining = remaining.slice(nextSpecial);
              } else {
                break;
              }
            }
          } catch (error) {
            console.warn("Error processing regular text:", error);
            if (parts.length < maxParts) {
              parts.push(remaining);
            }
            break;
          }
        }

        // Safety check: if we hit max iterations or max parts, just return the remaining text
        if (iterations >= maxIterations || parts.length >= maxParts) {
          console.warn(
            "formatInlineText: Max iterations or parts reached, truncating"
          );
          if (remaining.length > 0 && parts.length < maxParts) {
            parts.push(remaining.substring(0, 100) + "...");
          }
        }

        return parts.length === 0 ? "" : parts;
      } catch (error) {
        console.error("Error in formatInlineText:", error);
        // Return the original line as plain text if formatting fails
        return line || "";
      }
    };

    lines.forEach((line, idx) => {
      const trimmedLine = line.trim();

      if (trimmedLine.startsWith("```")) {
        if (!inCodeBlock) {
          flushList();
          inCodeBlock = true;
          codeLanguage = trimmedLine.slice(3).trim();
          codeContent = [];
          return;
        } else {
          inCodeBlock = false;
          elements.push(
            <MarkdownCodeBlock 
              key={`codeblock-${codeBlockKey++}`} 
              code={codeContent.join("\n")} 
              language={codeLanguage} 
            />
          );
          return;
        }
      }

      if (inCodeBlock) {
        codeContent.push(line);
        return;
      }

      // Unordered list item: - item or * item
      if (trimmedLine.match(/^[-*]\s+(.+)/)) {
        const match = trimmedLine.match(/^[-*]\s+(.+)/);
        if (match) {
          if (listType !== "ul") {
            flushList();
            listType = "ul";
          }
          listItems.push(match[1]);
          return;
        }
      }

      // Ordered list item: 1. item
      if (trimmedLine.match(/^\d+\.\s+(.+)/)) {
        const match = trimmedLine.match(/^\d+\.\s+(.+)/);
        if (match) {
          if (listType !== "ol") {
            flushList();
            listType = "ol";
          }
          listItems.push(match[1]);
          return;
        }
      }

      // Not a list item, flush any pending list
      flushList();

      // Empty line - paragraph break
      if (trimmedLine === "") {
        elements.push(<div key={`space-${idx}`} className="h-3" />);
        return;
      }

      // Regular paragraph
      elements.push(
        <p key={`p-${idx}`} className="leading-relaxed break-words whitespace-pre-wrap">
          {formatInlineText(line)}
        </p>
      );
    });

    // Flush any remaining list
    flushList();

    if (inCodeBlock) {
      elements.push(
        <MarkdownCodeBlock 
          key={`codeblock-${codeBlockKey++}`} 
          code={codeContent.join("\n")} 
          language={codeLanguage} 
        />
      );
    }

    return <>{elements}</>;
  } catch (error) {
    console.error("Error in formatRichText:", error);
    // Return a simple div with the original text if formatting fails
    return (
      <div className="text-red-500">Error formatting text: {String(error)}</div>
    );
  }
};
