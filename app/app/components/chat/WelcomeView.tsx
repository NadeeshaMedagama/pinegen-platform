"use client";
import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FiMic, FiArrowRight } from "react-icons/fi";
import { Paperclip, X, CircleAlert, PanelLeft } from "lucide-react";
import { StopButton } from "../utils/StopButton";
import { useChatStore } from "../../stores/chatStore";
import {
  validateImageFile,
  fileToBase64DataUri,
  extractImagesFromClipboard,
} from "../../utils/imageUtils";

interface WelcomeViewProps {
  onSubmit: (e: React.FormEvent, promptOverride?: string) => void;
  input: string;
  setInput: (value: string) => void;
  isServerBusy: boolean;
  limitError: string | null;
  sendButtonState: "idle" | "generating" | "compiling";
  isIOS: boolean;
  inputTextareaRef: React.RefObject<HTMLTextAreaElement>;
  multiRowInputTextareaRef: React.RefObject<HTMLTextAreaElement>;
  chatInputTextareaRef: React.RefObject<HTMLTextAreaElement>;
  chatMultiRowTextareaRef: React.RefObject<HTMLTextAreaElement>;
  promptSuggestions: string[];
  handleSuggestionClick: (suggestion: string) => void;
  charLimitError: boolean;
  setCharLimitError: (error: boolean) => void;
  CHAR_LIMIT: number;
  isRecording: boolean;
  speechSupported: boolean;
  toggleVoiceRecording: () => void;
  voiceError: string | null;
  showMultiRowInput: boolean;
  showMultiRowInputRef: React.MutableRefObject<boolean>;
  checkInputRows: (value: string) => void;
  isMobile: boolean;
  textareaHeight: number;
  savedCursorPositionRef: React.MutableRefObject<number | null>;
  savedSelectionStartRef: React.MutableRefObject<number | null>;
  savedSelectionEndRef: React.MutableRefObject<number | null>;
  shouldRestoreCursorRef: React.MutableRefObject<boolean>;
  aiCodeGenLimitReached: boolean;
  onShowLimitModal?: () => void;
  handleStopStream: () => void;
  generationStatus: {
    stage: string;
    phase: string | null;
    message: string;
    isCompiling: boolean;
    isRegenerating: boolean;
  };
  isPreparingStatusConfirmed: boolean;
  canShowStopButton: boolean;
  singleRowTextareaHeight: number | "auto";
  setSingleRowTextareaHeight: (height: number | "auto") => void;
  onOpenPromptBuilder?: () => void;
  selectedModel?: string;
  onModelChange?: (modelId: string) => void;
  packageType?: string;
  hasPremiumCredits?: boolean;
  sidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
}

type TaskTabId =
  | "strategy"
  | "indicator"
  | "fix"
  | "convert"
  | "explain"
  | "screenshot";

type CodeActionId = "fix" | "convert" | "explain";

const TASK_TABS: Array<{
  id: TaskTabId;
  label: string;
  placeholder: string;
}> = [
    {
      id: "strategy",
      label: "Strategy",
      placeholder: "e.g. Buy when the 9 EMA crosses above the 21 EMA...",
    },
    {
      id: "indicator",
      label: "Indicator",
      placeholder: "Describe the indicator you want to plot...",
    },
    {
      id: "fix",
      label: "Fix my code",
      placeholder: "Paste your Pine Script code to fix...",
    },
    {
      id: "convert",
      label: "Convert v5 \u2192 v6",
      placeholder: "Paste your v4 or v5 code to convert to v6...",
    },
    {
      id: "explain",
      label: "Explain code",
      placeholder: "Paste the Pine Script code to explain...",
    },
    {
      id: "screenshot",
      label: "From a screenshot",
      placeholder: "Attach a chart screenshot and describe your rules...",
    },
  ];

const TEMPLATE_CARDS = [
  {
    id: "ma-crossover",
    title: "Moving average crossover",
    subtitle: "Trend \u00b7 2 inputs",
    color: "#22c55e",
    points: "4,26 28,25 46,20 68,20 92,15 114,16 138,10 164,9",
    prompt:
      "Buy when the 9 EMA crosses above the 21 EMA and sell when the 9 EMA crosses below the 21 EMA. Include fast and slow length inputs.",
  },
  {
    id: "bollinger-breakout",
    title: "Bollinger breakout",
    subtitle: "Volatility \u00b7 stop + target",
    color: "#f59e0b",
    points: "4,24 32,23 58,22 86,21 104,13 134,11 164,9",
    prompt:
      "Create a Bollinger Bands breakout strategy that buys when close breaks above the upper band with a 2% stop loss and 4% take profit target.",
  },
  {
    id: "macd-histogram",
    title: "MACD Histogram strategy",
    subtitle: "Momentum \u00b7 3 inputs",
    color: "#3b82f6",
    points: "4,19 26,23 54,16 82,21 108,13 134,18 164,11",
    prompt:
      "Create a MACD histogram strategy with fast (12), slow (26), and signal (9) inputs. Enter long when the MACD histogram crosses above zero and exit when it crosses below zero.",
  },
];

function detectPineScriptCode(text: string): {
  isCode: boolean;
  version: string;
  lineCount: number;
} {
  const trimmed = text.trim();
  if (!trimmed) {
    return { isCode: false, version: "v5", lineCount: 0 };
  }
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const versionMatch = trimmed.match(/\/\/@version\s*=\s*(\d+)/i);

  const pineIndicators = [
    /\/\/@version\s*=\s*\d+/i,
    /\b(strategy|indicator|study|library)\s*\(/i,
    /\bta\.(sma|ema|rsi|macd|crossover|crossunder|atr|bb|stoch|vwap|highest|lowest)\b/i,
    /\bstrategy\.(entry|close|exit|order|long|short)\b/i,
    /\b(input\.int|input\.float|input\.bool|input\.string|input\.source|request\.security)\b/i,
    /\b(plot|plotshape|plotchar|hline|bgcolor|alertcondition)\s*\(/i,
  ];

  let matchCount = 0;
  for (const regex of pineIndicators) {
    if (regex.test(trimmed)) {
      matchCount++;
    }
  }

  const isCode =
    Boolean(versionMatch) || (lines.length >= 2 && matchCount >= 1);

  return {
    isCode,
    version: versionMatch ? `v${versionMatch[1]}` : "v5",
    lineCount: lines.length,
  };
}

function renderHighlightedPineLine(line: string): React.ReactNode {
  const trimmed = line.trim();
  if (trimmed.startsWith("//")) {
    return <span className="text-[#6b7280]">{line}</span>;
  }

  if (/^\s*strategy\.(entry|close|exit|order)\b/.test(line)) {
    return <span className="text-[#4ade80]">{line}</span>;
  }

  if (/^\s*if\s+/.test(line)) {
    return <span className="text-[#b584d8]">{line}</span>;
  }

  const tokenRegex =
    /("[^"]*"|'[^']*'|\b(?:strategy|indicator|study|ta\.[a-zA-Z0-9_]+|overlay\s*=\s*(?:true|false))\b)/g;
  const parts = line.split(tokenRegex);

  return parts.map((part, idx) => {
    if (!part) return null;
    if (
      (part.startsWith('"') && part.endsWith('"')) ||
      (part.startsWith("'") && part.endsWith("'"))
    ) {
      return (
        <span key={idx} className="text-[#4ade80]">
          {part}
        </span>
      );
    }
    if (
      /^(?:strategy|indicator|study|ta\.[a-zA-Z0-9_]+|overlay\s*=\s*(?:true|false))$/.test(
        part,
      )
    ) {
      return (
        <span key={idx} className="text-[#b584d8]">
          {part}
        </span>
      );
    }
    return (
      <span key={idx} className="text-[#e5e7eb]">
        {part}
      </span>
    );
  });
}

const WelcomeViewComponent: React.FC<WelcomeViewProps> = ({
  onSubmit,
  input,
  setInput,
  isServerBusy,
  limitError,
  sendButtonState,
  inputTextareaRef,
  multiRowInputTextareaRef,
  chatInputTextareaRef,
  chatMultiRowTextareaRef,
  handleSuggestionClick,
  CHAR_LIMIT,
  isRecording,
  speechSupported,
  toggleVoiceRecording,
  voiceError,
  showMultiRowInputRef,
  checkInputRows,
  isIOS = false,
  isMobile,
  savedCursorPositionRef,
  savedSelectionStartRef,
  savedSelectionEndRef,
  shouldRestoreCursorRef,
  aiCodeGenLimitReached,
  onShowLimitModal,
  handleStopStream,
  generationStatus,
  canShowStopButton,
  singleRowTextareaHeight,
  setSingleRowTextareaHeight,
  onOpenPromptBuilder,
  selectedModel = "expert",
  onModelChange,
  packageType = "hobby",
  hasPremiumCredits = true,
  sidebarCollapsed,
  onToggleSidebar,
}) => {
  const {
    attachedImages,
    addAttachedImage,
    removeAttachedImage,
    setSidebarCollapsed,
    setSidebarOpen,
  } = useChatStore();

  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const [activeTab, setActiveTab] = useState<TaskTabId>("strategy");
  const [selectedCodeAction, setSelectedCodeAction] =
    useState<CodeActionId>("convert");
  const [codeNote, setCodeNote] = useState("");
  const [isEditingCode, setIsEditingCode] = useState(false);

  const blurInputForMobile = useCallback(() => {
    if (isIOS || isMobile) {
      inputTextareaRef.current?.blur();
      multiRowInputTextareaRef.current?.blur();
      chatInputTextareaRef.current?.blur();
      chatMultiRowTextareaRef.current?.blur();
      if (
        typeof document !== "undefined" &&
        document.activeElement instanceof HTMLElement
      ) {
        document.activeElement.blur();
      }
    }
  }, [
    isIOS,
    isMobile,
    inputTextareaRef,
    multiRowInputTextareaRef,
    chatInputTextareaRef,
    chatMultiRowTextareaRef,
  ]);

  const codeDetection = useMemo(() => detectPineScriptCode(input), [input]);
  const isPastedCodeDetected = codeDetection.isCode;

  useEffect(() => {
    if (!isPastedCodeDetected) {
      setIsEditingCode(false);
    }
  }, [isPastedCodeDetected]);

  const handleImageFiles = async (files: FileList | File[]) => {
    setImageError(null);
    setIsProcessingImage(true);
    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const validation = validateImageFile(file);
        if (!validation.valid) {
          setImageError(validation.error || "Invalid image");
          setTimeout(() => setImageError(null), 4000);
          continue;
        }
        const dataUri = await fileToBase64DataUri(file);
        addAttachedImage(dataUri);
      }
    } catch (err) {
      console.error("Failed to process image:", err);
      setImageError("Failed to process image. Please try again.");
      setTimeout(() => setImageError(null), 4000);
    } finally {
      setIsProcessingImage(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handlePaste = async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const images = extractImagesFromClipboard(e);
    if (images.length > 0) {
      e.preventDefault();
      await handleImageFiles(images);
    }
  };

  const handleContainerClick = () => {
    if (aiCodeGenLimitReached && onShowLimitModal) {
      onShowLimitModal();
    }
  };

  const currentTabConfig =
    TASK_TABS.find((t) => t.id === activeTab) || TASK_TABS[0];

  const handleTabSelect = (tabId: TaskTabId) => {
    setActiveTab(tabId);
    if (tabId === "fix") {
      setSelectedCodeAction("fix");
    } else if (tabId === "convert") {
      setSelectedCodeAction("convert");
    } else if (tabId === "explain") {
      setSelectedCodeAction("explain");
    } else if (tabId === "screenshot" && attachedImages.length === 0) {
      // Focus textarea so user can paste or attach screenshot
      inputTextareaRef.current?.focus();
    }

    if (
      isPastedCodeDetected &&
      (tabId === "strategy" || tabId === "indicator")
    ) {
      // Allow switching back to clean strategy/indicator prompt if clicking those tabs
      setInput("");
      setCodeNote("");
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (aiCodeGenLimitReached && onShowLimitModal) {
      onShowLimitModal();
      return;
    }

    if (!input.trim()) {
      inputTextareaRef.current?.focus();
      return;
    }

    blurInputForMobile();

    if (isPastedCodeDetected) {
      const actionPrefix =
        selectedCodeAction === "fix"
          ? "Fix errors in this Pine Script code:"
          : selectedCodeAction === "convert"
            ? "Convert this Pine Script code to v6:"
            : "Explain this Pine Script code:";
      const notePart = codeNote.trim() ? `\n\nNote: ${codeNote.trim()}` : "";
      const combinedPrompt = `${actionPrefix}${notePart}\n\n${input}`;
      setCodeNote("");
      onSubmit(e, combinedPrompt);
      return;
    }

    onSubmit(e);
  };

  const codeLines = useMemo(() => {
    if (!isPastedCodeDetected) return [];
    return input.replace(/\r\n/g, "\n").split("\n");
  }, [input, isPastedCodeDetected]);

  const isDisabled =
    isServerBusy ||
    aiCodeGenLimitReached ||
    Boolean(
      limitError && limitError.toLowerCase().includes("code generation limit"),
    ) ||
    Boolean(limitError && limitError.toLowerCase().includes("thread limit"));

  return (
    <div
      className="flex-1 flex flex-col bg-[#0e1013] items-center justify-center min-h-full w-full text-center px-3.5 sm:px-4 py-6 sm:py-12 relative select-none"
      onClick={handleContainerClick}
    >
      {/* Top-Left Toggle Sidebar Button (when sidebar is collapsed on desktop) */}
      {onToggleSidebar && sidebarCollapsed && !isMobile && (
        <div className="absolute top-4 left-5 z-20">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleSidebar();
            }}
            className="inline-flex items-center justify-center w-8 h-8 rounded-[8px] bg-[#161a22] hover:bg-[#202532] border border-[#262b35] text-[#9ca3af] hover:text-white transition-colors shadow-sm"
            title="Open sidebar (⌘B)"
            aria-label="Open sidebar"
          >
            <PanelLeft className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="w-full max-w-[780px] lg:max-w-[840px] mx-auto flex flex-col items-center">
        {/* Main Heading */}
        <h1 className="text-[26px] sm:text-[33px] font-bold text-white tracking-[-0.02em] leading-[1.18] mb-2 text-balance max-w-[340px] sm:max-w-none">
          {isPastedCodeDetected
            ? "What should we do with this code?"
            : "Turn your trading idea into Pine Script"}
        </h1>

        {/* Subheading */}
        <p className="text-[13px] sm:text-[13.5px] text-[#9ca3af] mb-5 text-balance sm:mb-6 leading-relaxed lg:max-w-3xl">
          {isPastedCodeDetected
            ? "We noticed you pasted Pine Script."
            : "Describe your rules in plain English. We write the v6 code, check it compiles, and backtest it."}
        </p>

        {/* Task Tabs (Desktop only, hidden on mobile) */}
        <div className="hidden sm:flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 max-w-[370px] sm:max-w-none mb-5 sm:mb-6">
          {TASK_TABS.map((tab) => {
            const isTabActive = !isPastedCodeDetected && activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleTabSelect(tab.id);
                }}
                className={`px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full text-[12.5px] sm:text-[13px] transition-all duration-150 border select-none ${isTabActive
                  ? "bg-[#3d7bff] border-[#3d7bff] text-white shadow-sm font-semibold"
                  : "bg-[#12151b] border-[#222938] text-[#d1d5db] hover:border-[#353d50] hover:text-white font-medium"
                  }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Character count indicator when near/over limit */}
        <AnimatePresence mode="wait">
          {input.length > CHAR_LIMIT * 0.8 && (
            <motion.div
              initial={{ opacity: 0, height: 0, marginBottom: 0 }}
              animate={{ opacity: 1, height: "auto", marginBottom: 8 }}
              exit={{ opacity: 0, height: 0, marginBottom: 0 }}
              className="w-full flex justify-end overflow-hidden"
            >
              <div
                className={`text-xs px-2 py-1 rounded ${input.length > CHAR_LIMIT
                  ? "text-red-400 bg-red-900/20"
                  : "text-yellow-400 bg-yellow-900/20"
                  }`}
              >
                {input.length.toLocaleString()}/{CHAR_LIMIT.toLocaleString()}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Prompt Card */}
        <div className="w-full relative z-10" id="prompt-input">
          <form onSubmit={handleFormSubmit}>
            <div
              className={`w-full relative bg-[#13161f] rounded-2xl sm:rounded-[18px] border transition-all duration-300 shadow-[0_4px_32px_rgba(0,0,0,0.5),0_0_36px_rgba(61,123,255,0.28)] ${isDragging
                ? "border-[#3d7bff] bg-[#161c27] ring-2 ring-[#3b82f6]/40"
                : isPastedCodeDetected
                  ? "border-[#264073]"
                  : "border-[#3b82f6] ring-2 ring-[#3b82f6]/25"
                }`}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setIsDragging(false);
              }}
              onDrop={async (e) => {
                e.preventDefault();
                setIsDragging(false);
                if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                  await handleImageFiles(e.dataTransfer.files);
                }
              }}
              onClick={(e) => {
                if (
                  aiCodeGenLimitReached &&
                  onShowLimitModal &&
                  e.target !== inputTextareaRef.current &&
                  e.target !== multiRowInputTextareaRef.current
                ) {
                  onShowLimitModal();
                }
              }}
            >
              {/* Pasted Code Detected Top Banner */}
              {isPastedCodeDetected && (
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#16213f] border-b border-[#233564] text-left rounded-t-2xl sm:rounded-t-[18px]">
                  <div className="flex items-center gap-2 text-[12px] text-[#9bb8ff]">
                    <span className="font-mono text-[#5b93ff] font-semibold tracking-tighter text-[12px]">
                      &lt; &gt;
                    </span>
                    <span>
                      Looks like{" "}
                      <strong className="font-semibold text-[#d2e0ff]">
                        Pine Script {codeDetection.version}
                      </strong>{" "}
                      ({codeDetection.lineCount} lines).{" "}
                      <strong className="font-semibold text-[#d2e0ff]">
                        What should we do?
                      </strong>
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {(
                      [
                        { id: "fix", label: "Fix errors" },
                        { id: "convert", label: "Convert to v6" },
                        { id: "explain", label: "Explain it" },
                      ] as const
                    ).map((action) => {
                      const active = selectedCodeAction === action.id;
                      return (
                        <button
                          key={action.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedCodeAction(action.id);
                          }}
                          className={`px-2.5 py-1 rounded-[7px] text-[11.5px] transition-colors border ${active
                            ? "bg-[#4785ff] border-[#4785ff] text-[#090d16] font-semibold"
                            : "bg-transparent border-[#2d467e] text-[#c7d2fe] hover:text-white hover:border-[#4364b0] font-medium"
                            }`}
                        >
                          {action.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Attached Images Preview Strip */}
              {(attachedImages.length > 0 || isProcessingImage) && (
                <div className="flex flex-wrap items-center gap-2 pt-3 pb-1 px-4 text-left">
                  {attachedImages.map((img, idx) => (
                    <div
                      key={idx}
                      className="relative group rounded-xl overflow-hidden border border-[#2a303c] bg-black/60 flex-shrink-0"
                    >
                      <img
                        src={img}
                        alt={`Attached screenshot ${idx + 1}`}
                        className="h-14 w-14 object-cover rounded-xl"
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeAttachedImage(idx);
                        }}
                        className="absolute top-1 right-1 bg-black/80 hover:bg-red-600 text-white rounded-full p-1 opacity-90 transition-colors shadow"
                        aria-label="Remove image"
                        title="Remove image"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                  {isProcessingImage && (
                    <div className="h-14 w-14 rounded-xl border border-dashed border-[#343b4a] flex flex-col items-center justify-center bg-black/30 text-[#8e8ea0]">
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mb-1" />
                      <span className="text-[10px]">Loading...</span>
                    </div>
                  )}
                </div>
              )}

              {/* Image Error Alert */}
              {imageError && (
                <div className="flex items-center gap-1.5 text-xs text-red-400 mx-4 mt-3 px-2.5 py-1.5 bg-red-950/40 border border-red-800/40 rounded-lg text-left">
                  <CircleAlert className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>{imageError}</span>
                </div>
              )}

              {/* Main Body: Normal Textarea vs Pasted Code Preview */}
              {isPastedCodeDetected ? (
                <div className="px-3.5 pt-3 pb-1 text-left">
                  <div className="relative group bg-[#111317] border border-[#222630] rounded-[10px] p-3.5 font-mono text-[12px] leading-[1.65] max-h-[205px] overflow-y-auto overflow-x-hidden scrollbar-hide">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setInput("");
                        setCodeNote("");
                      }}
                      className="opacity-0 group-hover:opacity-100 transition-opacity absolute top-2 right-2 p-1 rounded-md bg-[#1d212a] hover:bg-[#2a303c] text-[#9ca3af] hover:text-white text-xs"
                      title="Clear pasted code"
                      aria-label="Clear pasted code"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>

                    {isEditingCode ? (
                      <textarea
                        ref={inputTextareaRef}
                        value={input}
                        onChange={(e) => {
                          setInput(e.target.value);
                          checkInputRows(e.target.value);
                        }}
                        onBlur={() => setIsEditingCode(false)}
                        className="w-full min-h-[150px] bg-transparent outline-none border-none text-[#e5e7eb] font-mono text-[12px] leading-[1.65] resize-none"
                        autoFocus
                      />
                    ) : (
                      <div
                        onClick={() => setIsEditingCode(true)}
                        className="cursor-text select-text"
                      >
                        {codeLines.map((line, idx) => (
                          <div key={idx} className="flex items-baseline">
                            <span className="w-5 text-right mr-3.5 text-[#6b7280] select-none flex-shrink-0 text-[11.5px]">
                              {idx + 1}
                            </span>
                            <span className="whitespace-pre-wrap break-all">
                              {line ? renderHighlightedPineLine(line) : " "}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Add a note (optional) */}
                  <div className="pt-2.5 pb-1 px-1">
                    <input
                      type="text"
                      value={codeNote}
                      onChange={(e) => setCodeNote(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          blurInputForMobile();
                          handleFormSubmit(e);
                        }
                      }}
                      placeholder="Add a note (optional)"
                      className="w-full bg-transparent outline-none border-none text-[13px] text-white placeholder-[#6b7280]"
                    />
                  </div>
                </div>
              ) : (
                <div className="px-4 pt-3.5 pb-2 text-left">
                  <textarea
                    ref={inputTextareaRef}
                    rows={3}
                    value={input}
                    onPaste={(e) => {
                      handlePaste(e);
                      requestAnimationFrame(() => {
                        const target = e.target as HTMLTextAreaElement;
                        const newHeight = Math.min(
                          Math.max(target.scrollHeight, 64),
                          220,
                        );
                        if (singleRowTextareaHeight !== newHeight) {
                          setSingleRowTextareaHeight(newHeight);
                        }
                      });
                    }}
                    onChange={(e) => {
                      const textarea = e.target as HTMLTextAreaElement;
                      const newValue = textarea.value;
                      const selectionStart = textarea.selectionStart;
                      const selectionEnd = textarea.selectionEnd;
                      const previousShowMultiRow =
                        showMultiRowInputRef.current;

                      setInput(newValue);
                      checkInputRows(newValue);

                      savedCursorPositionRef.current = selectionStart;
                      savedSelectionStartRef.current = selectionStart;
                      savedSelectionEndRef.current = selectionEnd;

                      const willSwitch =
                        previousShowMultiRow !== showMultiRowInputRef.current;

                      if (willSwitch) {
                        shouldRestoreCursorRef.current = true;
                      }
                    }}
                    onSelect={(e) => {
                      const textarea = e.target as HTMLTextAreaElement;
                      savedSelectionStartRef.current = textarea.selectionStart;
                      savedSelectionEndRef.current = textarea.selectionEnd;
                      savedCursorPositionRef.current = textarea.selectionStart;
                    }}
                    onClick={(e) => {
                      if (!sidebarCollapsed) {
                        setSidebarCollapsed(true);
                      }
                      setSidebarOpen(false);
                      const textarea = e.target as HTMLTextAreaElement;
                      savedSelectionStartRef.current = textarea.selectionStart;
                      savedSelectionEndRef.current = textarea.selectionEnd;
                      savedCursorPositionRef.current = textarea.selectionStart;
                      if (aiCodeGenLimitReached && onShowLimitModal) {
                        onShowLimitModal();
                      }
                    }}
                    onFocus={() => {
                      if (!sidebarCollapsed) {
                        setSidebarCollapsed(true);
                      }
                      setSidebarOpen(false);
                      if (aiCodeGenLimitReached && onShowLimitModal) {
                        onShowLimitModal();
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        if (
                          input.trim() &&
                          sendButtonState === "idle" &&
                          !aiCodeGenLimitReached
                        ) {
                          blurInputForMobile();
                          handleFormSubmit(e);
                        }
                      }
                    }}
                    placeholder={
                      sendButtonState !== "idle"
                        ? isMobile
                          ? "Analyzing... Type your next prompt."
                          : "Type your next message while processing..."
                        : currentTabConfig.placeholder
                    }
                    disabled={isDisabled}
                    className="w-full bg-transparent outline-none border-none text-white placeholder-[#717a8a] text-[16px] sm:text-[14px] leading-[1.55] appearance-none resize-none overflow-y-auto whitespace-pre-wrap min-h-[58px] sm:min-h-[64px] max-h-52 text-left select-text"
                  />
                </div>
              )}

              {/* Bottom Controls Row inside Card */}
              <div className="flex items-center justify-between gap-1.5 sm:gap-2 px-3 sm:px-3.5 pb-3 pt-1.5 relative z-20">
                {/* Left Pills: Attach NEW + Premium model + Mic */}
                <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files.length > 0) {
                        handleImageFiles(e.target.files);
                      }
                    }}
                  />

                  {/* Attach button with NEW pill */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      fileInputRef.current?.click();
                    }}
                    disabled={
                      isServerBusy ||
                      aiCodeGenLimitReached ||
                      isProcessingImage
                    }
                    className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-[#181d27] hover:bg-[#202735] border border-[#262f3f] text-[#e5e7eb] text-[12px] font-medium transition-colors disabled:opacity-50 select-none flex-shrink-0"
                    aria-label="Attach chart image or screenshot (New)"
                    title="Attach chart image or screenshot (New)"
                  >
                    <Paperclip className="w-3.5 h-3.5 text-[#9ca3af] flex-shrink-0" />
                    <span>Attach</span>
                    <span className="hidden sm:inline-block px-1.5 py-[1px] rounded bg-[#10131a] border border-[#262e3d] text-[9px] font-bold text-[#8d96a6] tracking-wider uppercase leading-tight">
                      NEW
                    </span>
                  </button>

                  {/* Mic button */}
                  {speechSupported && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleVoiceRecording();
                      }}
                      disabled={
                        isServerBusy ||
                        Boolean(
                          limitError &&
                          limitError
                            .toLowerCase()
                            .includes("code generation limit"),
                        )
                      }
                      className={`w-8 h-8 flex items-center justify-center rounded-full transition-all duration-200 flex-shrink-0 ${isRecording
                        ? "bg-red-500 hover:bg-red-600 text-white animate-pulse"
                        : "bg-transparent hover:bg-[#1f2633] text-[#9ca3af] hover:text-white"
                        }`}
                      aria-label={
                        isRecording
                          ? "Stop voice recording"
                          : "Start voice recording"
                      }
                      title={
                        isRecording
                          ? "Stop voice recording"
                          : "Start voice recording"
                      }
                    >
                      <FiMic className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Right Controls: Generate / Continue / Stop */}
                <div className="flex items-center flex-shrink-0">
                  {(generationStatus.stage === "preparing" ||
                    sendButtonState === "generating" ||
                    sendButtonState === "compiling") &&
                    (!canShowStopButton ? (
                      <div className="flex items-center justify-center w-9 h-9 rounded-full bg-[#1d212a]">
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      </div>
                    ) : (
                      <div className="flex items-center justify-center w-9 h-9 rounded-full bg-[#1d212a]">
                        <StopButton onClick={handleStopStream} />
                      </div>
                    ))}

                  {sendButtonState === "idle" && (
                    <button
                      id="generate-btn"
                      type="submit"
                      onClick={blurInputForMobile}
                      onTouchEnd={blurInputForMobile}
                      disabled={
                        isServerBusy ||
                        input.length > CHAR_LIMIT ||
                        aiCodeGenLimitReached ||
                        Boolean(
                          limitError &&
                          limitError
                            .toLowerCase()
                            .includes("code generation limit"),
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2 sm:py-2.5 rounded-full bg-[#3d7bff] hover:bg-[#326ee8] text-white text-[12.5px] sm:text-[13.5px] font-semibold transition-all duration-150 disabled:opacity-50 shadow-sm flex-shrink-0"
                      aria-label={
                        isPastedCodeDetected ? "Continue" : "Generate"
                      }
                    >
                      <span>
                        {isPastedCodeDetected ? "Continue" : "Generate"}
                      </span>
                      <FiArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.5]" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </form>

          {/* Voice recognition error display */}
          {voiceError && (
            <div className="mt-2 px-4 py-2 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-xs sm:text-sm text-center animate-fade-in">
              {voiceError}
            </div>
          )}
        </div>

        {/* START FROM A TEMPLATE Section (Visible in normal mode, hidden in Pasted Code mode) */}
        {!isPastedCodeDetected && (
          <div className="w-full mt-7 text-left">
            <div className="text-[10.5px] font-mono uppercase tracking-[0.12em] text-[#6b7280] mb-2.5 px-0.5">
              START FROM A TEMPLATE
            </div>

            {/* Mobile View: Template pills line by line */}
            <div className="flex flex-col gap-2 sm:hidden w-full">
              {TEMPLATE_CARDS.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSuggestionClick(card.prompt);
                  }}
                  className="group flex items-center justify-between w-full px-4 py-2.5 rounded-full bg-[#121419] hover:bg-[#161a22] border border-[#202530] hover:border-[#32415c] text-left transition-all duration-300 active:scale-[0.99] select-none shadow-[0_2px_14px_rgba(0,0,0,0.35),0_0_18px_rgba(61,123,255,0.10)] hover:shadow-[0_4px_20px_rgba(0,0,0,0.45),0_0_24px_rgba(61,123,255,0.22)]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-2 h-2 rounded-full flex-shrink-0"
                      style={{ backgroundColor: card.color }}
                    />
                    <span className="text-[12.5px] font-medium text-white truncate">
                      {card.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                    <span className="text-[11px] text-[#7c828f]">
                      {card.subtitle}
                    </span>
                    <FiArrowRight className="w-3 h-3 text-[#4b5563] group-hover:text-white transition-colors" />
                  </div>
                </button>
              ))}
            </div>

            {/* Desktop View: Grid Cards */}
            <div className="hidden sm:grid sm:grid-cols-3 gap-3">
              {TEMPLATE_CARDS.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSuggestionClick(card.prompt);
                  }}
                  className="group flex flex-col justify-between bg-[#121419] hover:bg-[#161a22] border border-[#202530] hover:border-[#32415c] rounded-[14px] p-4 text-left transition-all duration-300 shadow-[0_4px_20px_rgba(0,0,0,0.35),0_0_20px_rgba(61,123,255,0.08)] hover:shadow-[0_6px_28px_rgba(0,0,0,0.45),0_0_28px_rgba(61,123,255,0.22)]"
                >
                  <div className="w-full h-8 mb-2.5 flex items-center">
                    <svg
                      viewBox="0 0 168 32"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      className="w-full h-full overflow-visible"
                      preserveAspectRatio="none"
                    >
                      <polyline
                        fill="none"
                        stroke={card.color}
                        strokeWidth="2.25"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={card.points}
                      />
                    </svg>
                  </div>

                  <div>
                    <div className="text-[13px] font-semibold text-white group-hover:text-white leading-snug mb-0.5">
                      {card.title}
                    </div>
                    <div className="text-[11px] text-[#7c828f] leading-tight">
                      {card.subtitle}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const WelcomeView = React.memo(WelcomeViewComponent);
