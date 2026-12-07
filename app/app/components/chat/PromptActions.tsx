"use client";
import React, { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { FiCopy, FiCheck } from "react-icons/fi";
import { LuPencil } from "react-icons/lu";
import { BiCopy } from "react-icons/bi";
import { ChevronDown } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { renderPineCodeTokens } from "../code/SyntaxHighlighter";

export interface ParsedUserPrompt {
  prefixText: string;
  code: string | null;
  pineVersion: number;
  lineCount: number;
}

export function parseUserPromptCode(rawPrompt: string): ParsedUserPrompt {
  if (!rawPrompt) return { prefixText: "", code: null, pineVersion: 6, lineCount: 0 };
  const prompt = rawPrompt.trim();

  // 1. Markdown code fences: ```(?:pine|pinescript)?([\s\S]*?)```
  const fenceMatch = prompt.match(/```(?:pine|pinescript)?\s*([\s\S]*?)```/i);
  if (fenceMatch) {
    const code = fenceMatch[1].trim();
    const prefixText = prompt.replace(fenceMatch[0], "").trim();
    const vMatch = code.match(/\/\/\s*@version\s*=\s*(\d+)/i);
    const pineVersion = vMatch ? parseInt(vMatch[1], 10) : 6;
    const lineCount = code ? code.split("\n").length : 0;
    return { prefixText, code, pineVersion, lineCount };
  }

  // 2. Action prefixes with pasted code:
  const actionPrefixMatch = prompt.match(
    /^(Fix errors in this Pine Script code:|Convert this Pine Script code to v6:|Explain this Pine Script code:)([\s\S]*)$/i,
  );
  if (actionPrefixMatch) {
    const prefixHeader = actionPrefixMatch[1].trim();
    const remainder = actionPrefixMatch[2].trim();
    const noteMatch = remainder.match(/^Note:\s*([^\n]+)\s*\n*([\s\S]*)$/i);
    let noteText = "";
    let potentialCode = remainder;
    if (noteMatch) {
      noteText = "Note: " + noteMatch[1].trim();
      potentialCode = noteMatch[2].trim();
    }
    const fullPrefix = [prefixHeader, noteText].filter(Boolean).join("\n\n");
    const vMatch = potentialCode.match(/\/\/\s*@version\s*=\s*(\d+)/i);
    const pineVersion = vMatch ? parseInt(vMatch[1], 10) : 6;
    const lineCount = potentialCode ? potentialCode.split("\n").length : 0;
    return { prefixText: fullPrefix, code: potentialCode, pineVersion, lineCount };
  }

  // 3. Raw Pine Script starting with //@version
  if (/^\s*\/\/\s*@version/i.test(prompt)) {
    const vMatch = prompt.match(/\/\/\s*@version\s*=\s*(\d+)/i);
    const pineVersion = vMatch ? parseInt(vMatch[1], 10) : 6;
    const lineCount = prompt.split("\n").length;
    return { prefixText: "", code: prompt, pineVersion, lineCount };
  }

  // 4. Instructions followed by //@version or strategy/indicator directive
  const directiveSplit = prompt.match(
    /^([\s\S]*?)\n+(\/\/\s*@version\s*=\s*\d+[\s\S]*|(?:strategy|indicator|study)\s*\([^)]*\)[\s\S]*)$/i,
  );
  if (directiveSplit && directiveSplit[2]) {
    const prefixText = directiveSplit[1].trim();
    const code = directiveSplit[2].trim();
    const vMatch = code.match(/\/\/\s*@version\s*=\s*(\d+)/i);
    const pineVersion = vMatch ? parseInt(vMatch[1], 10) : 6;
    const lineCount = code.split("\n").length;
    return { prefixText, code, pineVersion, lineCount };
  }

  return { prefixText: prompt, code: null, pineVersion: 6, lineCount: 0 };
}

interface PromptActionsProps {
  prompt: string;
  className?: string;
  canEditPrompt: boolean;
  isEditing: boolean;
  onEditChange: (isEditing: boolean) => void;
  onSend: (newPrompt: string) => void;
}

export const PromptActions: React.FC<PromptActionsProps> = ({
  prompt,
  className = "",
  canEditPrompt,
  isEditing,
  onEditChange,
  onSend,
}) => {
  const [copied, setCopied] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [editedPrompt, setEditedPrompt] = useState(prompt);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isCodeExpanded, setIsCodeExpanded] = useState(false);

  const parsed = useMemo(() => parseUserPromptCode(prompt), [prompt]);

  const codeLines = useMemo(() => {
    if (!parsed.code) return [];
    return parsed.code.replace(/\r\n/g, "\n").split("\n");
  }, [parsed.code]);

  const previewLines = useMemo(() => {
    return codeLines.slice(0, 3);
  }, [codeLines]);

  const isLongPrompt = !parsed.code && (prompt.split("\n").length > 15 || prompt.length > 1000);

  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const toggleExpanded = () => {
    if (isExpanded) {
      setIsExpanded(false);
      if (buttonRef.current) {
        setTimeout(() => {
          buttonRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
        }, 150);
      }
    } else {
      setIsExpanded(true);
      if (buttonRef.current) {
        setTimeout(() => {
          buttonRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
        }, 150);
      }
    }
  };

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleTextareaRef = useCallback((node: HTMLTextAreaElement | null) => {
    textareaRef.current = node;

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    if (node) {
      timeoutRef.current = setTimeout(() => {
        node.focus();
        const length = node.value.length;
        node.setSelectionRange(length, length);
      }, 10);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const handleCopy = () => {
    if (copied) return;
    navigator.clipboard.writeText(prompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyCode = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!parsed.code || copiedCode) return;
    await navigator.clipboard.writeText(parsed.code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleEdit = () => {
    setEditedPrompt(prompt);
    onEditChange(true);
  };

  const handleCancel = () => {
    onEditChange(false);
    setEditedPrompt(prompt);
  };

  const isChanged = editedPrompt.trim() !== prompt.trim() && editedPrompt.trim() !== "";

  const handleSend = () => {
    if (isChanged) {
      onSend(editedPrompt);
      onEditChange(false);
    }
  };

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setEditedPrompt(e.target.value);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (isChanged) {
        handleSend();
      }
    } else if (e.key === "Escape") {
      handleCancel();
    }
  };

  return (
    <div className="flex flex-col items-end w-full">
      <AnimatePresence mode="wait">
        {!isEditing ? (
          <motion.div
            key="display-mode"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.1 }}
            className="flex flex-col items-end w-full"
          >
            <div ref={containerRef} className="relative w-full flex justify-end">
              <div
                className={`${className} relative overflow-hidden`}
                style={{
                  maxHeight:
                    !isExpanded && isLongPrompt
                      ? "380px"
                      : isLongPrompt
                        ? "5000px"
                        : "none",
                  transition: isLongPrompt ? "max-height 0.5s ease-in-out" : "none",
                }}
              >
                {/* 1. Prompt Text (Instruction / query) */}
                {parsed.code ? (
                  <>
                    {parsed.prefixText && (
                      <div className="text-[13px] sm:text-[13.5px] font-normal leading-relaxed text-[#f1f1f3] break-words whitespace-pre-wrap">
                        {parsed.prefixText}
                      </div>
                    )}

                    {/* 2. Embedded Pine Script Code Box */}
                    <div
                      className={`w-full rounded-xl border border-[#27272a] bg-[#0c0c0e] overflow-hidden text-left ${parsed.prefixText ? "mt-3" : ""
                        }`}
                    >
                      {/* Header bar */}
                      <div className="flex items-center justify-between px-3.5 py-2 border-b border-[#232326] bg-[#111114]">
                        <div className="flex items-center gap-1.5 text-xs text-zinc-400 font-medium">
                          <span className="font-mono text-zinc-400 font-bold">&lt;&gt;</span>
                          <span>
                            Your code &middot; Pine v{parsed.pineVersion} &middot; {parsed.lineCount} lines
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={handleCopyCode}
                          className="text-zinc-400 hover:text-white p-1 rounded transition-colors"
                          title="Copy code"
                          aria-label="Copy code"
                        >
                          {copiedCode ? (
                            <FiCheck className="w-3.5 h-3.5 text-[#3cd593]" />
                          ) : (
                            <FiCopy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>

                      {/* Code preview with Pine syntax tokens */}
                      <div className="p-3 font-mono text-[11.5px] sm:text-xs leading-relaxed overflow-x-auto text-zinc-200 bg-[#0b0b0c]">
                        {(isCodeExpanded ? codeLines : previewLines).map((line, idx) => (
                          <div key={idx} className="whitespace-pre">
                            {renderPineCodeTokens(line)}
                          </div>
                        ))}
                      </div>

                      {/* Footer toggle button */}
                      {parsed.lineCount > 3 && (
                        <button
                          type="button"
                          onClick={() => setIsCodeExpanded(!isCodeExpanded)}
                          className="w-full py-2 border-t border-[#232326] text-center text-xs text-zinc-400 hover:text-zinc-200 transition-colors bg-[#0e0e11]"
                        >
                          {isCodeExpanded ? "Show less" : `Show all ${parsed.lineCount} lines`}
                        </button>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="text-[13px] sm:text-[13.5px] font-normal leading-relaxed text-[#f1f1f3] break-words whitespace-pre-wrap">
                    {prompt}
                  </div>
                )}

                {!isExpanded && isLongPrompt && (
                  <div className="absolute bottom-0 left-0 right-0 h-28 bg-gradient-to-t from-[#1b1b1e] via-[#1b1b1e]/80 to-transparent pointer-events-none rounded-b-2xl" />
                )}
              </div>
            </div>

            {isLongPrompt && (
              <div className="flex w-full mt-2 mb-1 justify-end pr-2">
                <button
                  ref={buttonRef}
                  onClick={toggleExpanded}
                  className="text-[13px] font-medium text-zinc-400 hover:text-white flex items-center gap-1 transition-colors group"
                >
                  {isExpanded ? "Show less" : "See more"}
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 text-[#60a5fa] group-hover:text-blue-300 ${isExpanded ? "rotate-180" : ""
                      }`}
                  />
                </button>
              </div>
            )}

            <div className="flex gap-2 mt-2 h-6 items-center">
              <div className="flex gap-3 sm:gap-1.5 items-center">
                <AnimatePresence mode="wait">
                  {copied ? (
                    <motion.div
                      key="copied"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      transition={{ duration: 0.15 }}
                      className="flex items-center gap-1 text-xs px-2 py-1 rounded-md bg-white/5 backdrop-blur-xl border border-white/10 text-white/90"
                    >
                      <FiCheck className="w-3 h-3 text-[#3cd593]" />
                      <span className="font-medium">Copied!</span>
                    </motion.div>
                  ) : (
                    <motion.button
                      key="copy"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.15 }}
                      onClick={handleCopy}
                      aria-label="Copy message"
                      className="group relative text-zinc-500 hover:text-white transition-colors flex items-center justify-center p-1 rounded-md"
                    >
                      <BiCopy className="w-[17px] h-[17px] min-w-[17px] min-h-[17px] sm:w-[14px] sm:h-[14px] sm:min-w-0 sm:min-h-0" />
                      <span className="absolute top-full mt-2 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 group-focus:opacity-100 transition-opacity bg-[#1c1c1f] text-white text-xs px-2.5 py-1.5 rounded-lg whitespace-nowrap z-50 pointer-events-none border border-[#2e2e32] shadow-lg">
                        Copy message
                      </span>
                    </motion.button>
                  )}
                </AnimatePresence>

                {canEditPrompt && (
                  <button
                    onClick={handleEdit}
                    aria-label="Edit message"
                    className="group relative text-zinc-500 hover:text-white transition-colors flex items-center justify-center p-1 sm:p-0.5 rounded-md"
                  >
                    <LuPencil className="w-[17px] h-[17px] min-w-[17px] min-h-[17px] sm:w-[14px] sm:h-[14px] sm:min-w-0 sm:min-h-0" />
                    <span className="absolute top-full mt-2 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 group-focus:opacity-100 transition-opacity bg-[#1c1c1f] text-white text-xs px-2.5 py-1.5 rounded-lg whitespace-nowrap z-50 pointer-events-none border border-[#2e2e32] shadow-lg">
                      Edit message
                    </span>
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="edit-mode"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="w-full bg-[#1b1b1e] rounded-2xl flex flex-col relative overflow-hidden border border-[#3b82f6]/50 pt-2 shadow-lg"
            style={{ height: "185px" }}
          >
            <textarea
              ref={handleTextareaRef}
              value={editedPrompt}
              onChange={handleInput}
              onKeyDown={handleKeyDown}
              className="w-full flex-grow bg-transparent text-[#f1f1f3] resize-none outline-none border-none px-4 pt-3 pb-4 scroll-smooth text-[13px] sm:text-[13.5px] font-normal leading-relaxed edit-scrollbar overflow-y-auto"
            />
            <div className="flex justify-end gap-2 px-4 pt-2 pb-3 shrink-0 border-t border-[#28282c]">
              <button
                onClick={handleCancel}
                className="text-xs px-3 py-1.5 rounded-full transition-colors border border-[#3f3f46] bg-[#27272a] text-zinc-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={handleSend}
                disabled={!isChanged}
                className={`text-xs px-3 py-1.5 rounded-full transition-colors font-medium ${isChanged
                  ? "bg-[#3b82f6] text-white hover:bg-blue-600 border border-[#3b82f6]"
                  : "bg-[#27272a] text-zinc-500 cursor-not-allowed border border-[#333338]"
                  }`}
              >
                Send
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};