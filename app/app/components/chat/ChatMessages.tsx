"use client";
import React, { useState, useEffect, useRef, useMemo } from "react";
import { PromptActions } from "./PromptActions";
import { ResponseActions } from "./ResponseActions";
import { motion, AnimatePresence } from "framer-motion";
import { Ban, Info, ChevronDown } from "lucide-react";
import { FiCopy, FiCheck } from "react-icons/fi";
import { TypewriterCode } from "../code/TypewriterCode";
import { TypewriterText } from "../utils/TypewriterText";
import { PipelineStatusCard } from "../status/pipeline-animations/PipelineStatusCard";
import { RequirementValidationProgress } from "../status/RequirementValidationProgress";
import { formatRichText } from "../utils/RichTextFormatter";
import { ClarificationPollCard } from "./ClarificationPollCard";
import { isConsultPoll, parsePollData } from "../../utils/pollHelpers";
import { ChatMessage, Chat, GenerationStatus, BacktestOverview } from "../../types/chat";
import { StreamRequirementData } from "../../types/aiStream";
import { copyToClipboard } from "@/lib/clipboardUtils";
import { isCompilationError, hasBacktestOverview } from "../../utils/messageState";
import { useChatStore } from "../../stores/chatStore";
import {
  fetchThreadFeedback,
  submitThreadFeedback,
} from "../../utils/threadFeedbackApi";
import ImageZoomModal from "@/app/components/landing/ImageZoomModal";
import {
  getDisplayUserPrompt,
  generateStrategyFilename,
  generateStrategyShortName,
} from "../../utils/strategyNaming";
import { isExplanationRequest } from "../../utils/promptTypes";

const COMPILED_STATUS_TEXT_PATTERN =
  /(?:^|\n)\s*(?:✅\s*)?Compiled\s*&\s*Ready\s*to\s*Use\s*(?:\r?\n)\s*This\s+Pine\s+Script\s+code\s+has\s+been\s+successfully\s+compiled\s+with\s+no\s+errors\.?\s*/gi;

export function stripCompiledStatusBanner(code: string): string {
  let cleaned = code
    .replace(COMPILED_STATUS_TEXT_PATTERN, "\n")
    .replace(/^```[a-zA-Z]*\s*\n?/i, "")
    .replace(/\n?```\s*$/i, "")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/^\s*\n/, "")
    .trimEnd();

  cleaned = cleaned.replace(/^\s*```[a-zA-Z]*\n?/, "");
  cleaned = cleaned.replace(/\n?```\s*$/, "");
  return cleaned;
}

function messageExpectsTradingViewChart(message: ChatMessage): boolean {
  if (!message.image_url) return false;
  const ty = (message.type || "").trim().toLowerCase();
  return (
    ty === "generate" ||
    ty === "code" ||
    ty === "refactor" ||
    ty === "fix" ||
    ty === ""
  );
}

function PriorityBadge({ priority }: { priority?: string }) {
  const p = (priority || "").toUpperCase();
  const colorMap: Record<string, string> = {
    HIGH: "text-[#FF5B5B] border-[#FF5B5B]/30 bg-[#FF5B5B]/[0.08]",
    MEDIUM: "text-[#FFB444] border-[#FFB444]/30 bg-[#FFB444]/[0.08]",
    LOW: "text-[#00C950] border-[#00C950]/30 bg-[#00C950]/[0.08]",
  };
  const cls = colorMap[p] ?? "text-gray-400 border-white/10 bg-white/[0.04]";
  return (
    <span
      className={`inline-block px-1.5 py-[1.5px] text-[8.5px] font-bold tracking-[0.14em] uppercase border rounded flex-shrink-0 ${cls}`}
    >
      {p || "MEDIUM"}
    </span>
  );
}

function getFallbackRequirements(query?: string, code?: string): StreamRequirementData[] {
  const text = `${query || ""} ${code || ""}`.toLowerCase();
  const reqs: StreamRequirementData[] = [];

  if (text.includes("fix") || text.includes("repair") || text.includes("error") || text.includes("bug")) {
    reqs.push({ requirement: "Script fix / repair", priority: "high" });
  }
  reqs.push({ requirement: "Pine Script v6 compatibility", priority: "high" });

  if (text.includes("ema")) {
    reqs.push({ requirement: "9-period EMA & 21-period EMA", priority: "high" });
  }
  if (text.includes("sma")) {
    reqs.push({ requirement: "SMA indicator calculations & lengths", priority: "medium" });
  }
  if (text.includes("rsi")) {
    reqs.push({ requirement: "RSI momentum oscillator & levels", priority: "high" });
  }
  if (text.includes("macd")) {
    reqs.push({ requirement: "MACD signal line & histogram", priority: "high" });
  }
  if (text.includes("cross")) {
    if (text.includes("ema")) {
      reqs.push({ requirement: "EMA crossover entry conditions", priority: "high" });
    } else {
      reqs.push({ requirement: "Signal crossover entry conditions", priority: "high" });
    }
  }
  if (text.includes("stop") || text.includes("tp") || text.includes("sl") || text.includes("risk")) {
    reqs.push({ requirement: "Stop-loss & risk management rules", priority: "high" });
  }
  if (code && code.includes("strategy(")) {
    reqs.push({ requirement: "Strategy declaration", priority: "high" });
  } else {
    reqs.push({ requirement: "Trading rule conditions & execution", priority: "medium" });
  }

  if (reqs.length < 4) {
    reqs.push({ requirement: "Execution triggers & signal filters", priority: "medium" });
  }

  return reqs;
}

interface ChatMessagesProps {
  activeChat: Chat | null;
  assistantLoading: boolean;
  newlySubmittedMessageIndex?: number | null;
  lastFailedInput?: string | null;
  lastFailedThreadId?: string | null;
  isServerBusy?: boolean;
  showServerBusyAlert?: boolean;
  showServerAvailableAlert?: boolean;
  generationError?: string | null;
  packageType?: string;
  setShowPricingModal?: (show: boolean) => void;
  sendMessageToAssistant?: (
    threadId: string | null,
    userQuery: string,
    isRetry: boolean,
    messageIndex: number,
    userSelectedType: null,
    isUserSelected: boolean,
  ) => Promise<void>;
  handleSubmit?: (
    e: React.FormEvent,
    promptOverride?: string,
    addToLatestThread?: boolean,
    forceNewMessage?: boolean,
  ) => Promise<void>;
  submitPrompt?: (
    promptOverride?: string,
    addToLatestThread?: boolean,
    forceNewMessage?: boolean,
  ) => Promise<void>;
  setGenerationError?: (error: string) => void;
  setShowServerBusyAlert?: (show: boolean) => void;
  generationStatus: GenerationStatus;
  copiedIndex?: number | null;
  setCopiedIndex?: (index: number | null) => void;
  codeResetKey?: number | null;
  userScrolled?: boolean;
  inlineGenerationBarVisible?: boolean;
  loadedImages?: Set<string>;
  setLoadedImages?: React.Dispatch<React.SetStateAction<Set<string>>>;
  setSendButtonState?: (state: "idle" | "generating" | "compiling") => void;
  setZoomedImage?: (url: string | null) => void;
  messagesEndRef?: React.RefObject<HTMLDivElement | null>;
  isMobile?: boolean;
  onPollOptionSelect?: (
    option: string,
    originalMessage?: string,
    threadId?: string | null,
  ) => void;
  selectedMessageIndex?: number;
  onSelectMessageIndex?: (index: number) => void;
  onViewCode?: (index: number) => void;
  onOptimizeMessage?: (index: number) => void;
  onOpenCopyGuide?: () => void;
  realisticCosts?: boolean;
}

function simplifyPromptForRetry(prompt: string): string {
  const cleaned = String(prompt || "")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();

  if (!cleaned) return "";

  const withoutHugeBlocks = cleaned.replace(
    /```[\s\S]*?```/g,
    (block: string) => (block.length > 800 ? "```\u2026```" : block),
  );

  const MAX = 1200;
  if (withoutHugeBlocks.length <= MAX) return withoutHugeBlocks;
  return withoutHugeBlocks.slice(0, MAX).trimEnd() + "\u2026";
}

function getCleanAssistantMessage(
  explanation?: string,
  hasCode?: boolean,
  overview?: BacktestOverview | null,
  versionNum?: number,
  userQuery?: string,
): string {
  const isLoss = Boolean(
    overview?.total_pnl && overview.total_pnl.trim().startsWith("-"),
  );

  if (explanation) {
    // Strip raw code fences, pine scripts, and directives
    const cleaned = explanation
      .replace(/```(?:pine|pinescript)?[\s\S]*?```/gi, "")
      .replace(/(?:^|\n)\s*\/\/\s*@version\s*=\s*\d+[\s\S]*/gi, "")
      .replace(/(?:^|\n)\s*(?:strategy|indicator)\s*\([^)]*\)[\s\S]*/gi, "")
      .replace(/(?:^|\n)\s*pine\s*\/\/\s*@version[\s\S]*/gi, "")
      .trim();

    if (cleaned && cleaned.toLowerCase() !== "pine") {
      return cleaned;
    }
  }

  if (isLoss) {
    return "It compiles, but it lost money in the test. Want me to improve it?";
  }

  if (versionNum && versionNum > 1) {
    if (userQuery && /fast\s*length|slow\s*length|length|period|stop|tp|sl|target|filter/i.test(userQuery)) {
      return "Done! Updated strategy parameters and recompiled your script. Ready to use.";
    }
    return "Done! Updated your Pine Script strategy with the requested changes. Compiled and ready to use.";
  }

  return "Done! Your Pine Script strategy is compiled and ready to use. Want me to improve anything?";
}

export function getPnlPercentage(overview?: BacktestOverview | null): {
  text: string;
  isPositive: boolean;
  isNegative: boolean;
} | null {
  if (!overview || !overview.total_pnl) return null;
  const raw = overview.total_pnl.trim();
  if (raw === "-" || raw === "$0.00" || raw === "0" || raw === "0%") return null;

  const pctInParens = raw.match(/\(([+-]?[0-9.]+%)\)/);
  if (pctInParens) {
    const text = pctInParens[1];
    return {
      text,
      isPositive: text.startsWith("+"),
      isNegative: text.startsWith("-"),
    };
  }

  if (raw.includes("%")) {
    const isNeg = raw.startsWith("-");
    const isPos = raw.startsWith("+");
    return {
      text: raw,
      isPositive: isPos,
      isNegative: isNeg,
    };
  }

  if (raw.startsWith("+") || raw.startsWith("-")) {
    return {
      text: raw,
      isPositive: raw.startsWith("+"),
      isNegative: raw.startsWith("-"),
    };
  }

  return null;
}

function toPineFilename(title?: string, code?: string): string {
  return generateStrategyFilename(title, code);
}

function getActiveStepIndex(status: GenerationStatus | string): number {
  const stage = typeof status === "string" ? status : status?.stage || "";
  const msg = (typeof status === "string" ? "" : status?.message || "").toLowerCase();
  const phase = (typeof status === "string" ? "" : status?.phase || "").toLowerCase();
  const isCompiling = typeof status === "object" && Boolean(status?.isCompiling);
  const isRegenerating = typeof status === "object" && Boolean(status?.isRegenerating);

  const s = (stage || "").toLowerCase();

  // Step 5: Running the backtest
  if (
    s === "analyzing_output" ||
    s.includes("backtest") ||
    msg.includes("backtest") ||
    msg.includes("running backtest") ||
    msg.includes("analyzing")
  ) {
    return 5;
  }

  // Step 4: Compiling with TradingView v6 / Refining
  if (
    isCompiling ||
    isRegenerating ||
    phase === "refining" ||
    s === "compiling" ||
    s === "sending_script" ||
    s === "fixing_build_errors" ||
    s === "retrying" ||
    s === "regenerating" ||
    msg.includes("compil") ||
    msg.includes("refin") ||
    msg.includes("syntax") ||
    msg.includes("build error")
  ) {
    return 4;
  }

  // Step 3: Checking it matches your rules
  if (
    s === "validating_requirements" ||
    s === "repairing_requirements" ||
    phase === "validating" ||
    s.includes("validat") ||
    s.includes("repair") ||
    msg.includes("validat") ||
    msg.includes("checking rule") ||
    msg.includes("matches your rule") ||
    msg.includes("rule check")
  ) {
    return 3;
  }

  // Step 2: Wrote the code (active during code generation/streaming)
  if (
    s === "generating" ||
    phase === "generation" ||
    s.includes("writing") ||
    msg.includes("writing") ||
    msg.includes("generating code") ||
    msg.includes("generating pine")
  ) {
    return 2;
  }

  // Step 1: Pulled out rules and settings (active when extracting requirements / keywords / trading logic)
  if (
    s === "extracting_keywords" ||
    s === "extracting_requirements" ||
    s === "generating_checklist" ||
    s === "searching_for_trading_logics" ||
    s.includes("keyword") ||
    s.includes("extract") ||
    s.includes("checklist") ||
    s.includes("logic") ||
    s.includes("search") ||
    msg.includes("extract") ||
    msg.includes("keyword") ||
    msg.includes("rule") ||
    msg.includes("setting") ||
    msg.includes("logic") ||
    msg.includes("pulling")
  ) {
    return 1;
  }

  // Step 0: Read your prompt (preparing stage)
  if (s === "preparing" || s.includes("prepar") || msg.includes("prepar")) {
    return 0;
  }

  return 0;
}

const ChatMessagesComponent: React.FC<ChatMessagesProps> = ({
  activeChat,
  assistantLoading,
  newlySubmittedMessageIndex,
  lastFailedInput,
  lastFailedThreadId,
  isServerBusy,
  showServerBusyAlert,
  showServerAvailableAlert,
  generationError,
  packageType,
  setShowPricingModal,
  sendMessageToAssistant,
  handleSubmit,
  submitPrompt,
  setGenerationError,
  setShowServerBusyAlert,
  generationStatus,
  copiedIndex,
  setCopiedIndex,
  codeResetKey,
  userScrolled,
  inlineGenerationBarVisible = true,
  loadedImages,
  setLoadedImages,
  setSendButtonState,
  setZoomedImage,
  messagesEndRef,
  isMobile = false,
  onPollOptionSelect,
  selectedMessageIndex,
  onSelectMessageIndex,
  onViewCode,
  onOptimizeMessage,
  onOpenCopyGuide,
  realisticCosts = false,
}) => {
  const [editingMessageIndex, setEditingMessageIndex] = useState<number | null>(
    null,
  );
  const [expandedStepsByIndex, setExpandedStepsByIndex] = useState<
    Record<number, boolean>
  >({});
  const [expandedSubsteps, setExpandedSubsteps] = useState<
    Record<string, boolean>
  >({});
  const [step1CheckedCount, setStep1CheckedCount] = useState<number>(0);
  const [step3CheckedCount, setStep3CheckedCount] = useState<number>(0);
  const [step1Completed, setStep1Completed] = useState<boolean>(false);
  const [step3Completed, setStep3Completed] = useState<boolean>(() => {
    const latestMsg = activeChat?.messages?.[activeChat.messages.length - 1];
    return Boolean(
      latestMsg?.validatedChecklists &&
        latestMsg.validatedChecklists.length > 0 &&
        latestMsg.validatedChecklists.every((vc) =>
          vc.checklist && vc.checklist.length > 0
            ? vc.checklist.every((c) => c.checked)
            : false,
        ),
    );
  });
  const prevLoadingRef = useRef<boolean>(assistantLoading);
  const [feedbackMap, setFeedbackMap] = useState<Record<string, "up" | "down">>(
    {},
  );
  const [selectedUserImage, setSelectedUserImage] = useState<{
    src: string;
    alt: string;
  } | null>(null);
  const [localCopiedIndex, setLocalCopiedIndex] = useState<number | null>(null);
  const { setInput } = useChatStore();

  // Map each message index with generated code to its sequential version number (v1, v2, v3...)
  const messageVersionMap = useMemo(() => {
    const map = new Map<number, number>();
    if (!activeChat?.messages) return map;
    let v = 0;
    activeChat.messages.forEach((m, idx) => {
      if (m.code && String(m.code).trim().length > 0 && !isCompilationError(m)) {
        v += 1;
        map.set(idx, v);
      }
    });
    return map;
  }, [activeChat?.messages]);

  const getIsSubstepExpanded = (
    msgIndex: number,
    stepIndex: number,
    isGeneratingMsg: boolean,
    activeIdx: number,
  ): boolean => {
    const key = `${msgIndex}-step-${stepIndex}`;
    if (expandedSubsteps[key] !== undefined) {
      return expandedSubsteps[key];
    }
    if (isGeneratingMsg) {
      if (stepIndex === 1) {
        return activeIdx === 1 && !step1Completed;
      }
      if (stepIndex === 3) {
        return activeIdx === 3 && !step3Completed;
      }
    }
    return false;
  };

  const toggleSubstep = (
    msgIndex: number,
    stepIndex: number,
    isGeneratingMsg: boolean = false,
    activeIdx: number = 0,
  ) => {
    const key = `${msgIndex}-step-${stepIndex}`;
    const currentlyExpanded = getIsSubstepExpanded(
      msgIndex,
      stepIndex,
      isGeneratingMsg,
      activeIdx,
    );
    setExpandedSubsteps((prev) => ({
      ...prev,
      [key]: !currentlyExpanded,
    }));
  };

  // Reset completion flags and counters whenever a new generation starts
  useEffect(() => {
    if (assistantLoading && !prevLoadingRef.current) {
      setStep1Completed(false);
      setStep3Completed(false);
      setStep1CheckedCount(0);
      setStep3CheckedCount(0);
      setExpandedSubsteps({});
    }
    prevLoadingRef.current = assistantLoading;
  }, [assistantLoading]);

  // Step 1: Automatically check items one by one while Step 1 is active, then collapse
  useEffect(() => {
    if (!assistantLoading) return;
    const activeStepIdx = getActiveStepIndex(generationStatus);
    if (activeStepIdx !== 1) return;

    const latestIndex = (activeChat?.messages?.length || 1) - 1;
    const latestMessage = activeChat?.messages?.[latestIndex];
    const queryText =
      latestMessage?.query ||
      (activeChat && activeChat.messages.length > 0
        ? [...activeChat.messages].reverse().find((m) => m.query)?.query
        : "") ||
      "";
    const reqs =
      latestMessage?.requirements && latestMessage.requirements.length > 0
        ? latestMessage.requirements
        : getFallbackRequirements(queryText, latestMessage?.code);

    const total = Math.max(reqs.length, 1);

    if (step1CheckedCount < total) {
      const timer = setTimeout(() => {
        setStep1CheckedCount((c) => Math.min(c + 1, total));
      }, 400);
      return () => clearTimeout(timer);
    } else if (!step1Completed) {
      const collapseTimer = setTimeout(() => {
        setStep1Completed(true);
      }, 600);
      return () => clearTimeout(collapseTimer);
    }
  }, [
    assistantLoading,
    generationStatus,
    step1CheckedCount,
    step1Completed,
    activeChat?.messages,
  ]);

  // Step 3: Automatically check items one by one while Step 3 is active, then collapse
  useEffect(() => {
    if (!assistantLoading) return;
    const activeStepIdx = getActiveStepIndex(generationStatus);
    if (activeStepIdx !== 3) return;

    const latestIndex = (activeChat?.messages?.length || 1) - 1;
    const latestMessage = activeChat?.messages?.[latestIndex];

    const hasCompletedChecklists =
      latestMessage?.validatedChecklists &&
      latestMessage.validatedChecklists.length > 0 &&
      latestMessage.validatedChecklists.every((vc) =>
        vc.checklist && vc.checklist.length > 0
          ? vc.checklist.every((c) => c.checked)
          : false,
      );

    if (hasCompletedChecklists && !step3Completed) {
      setStep3Completed(true);
      return;
    }

    const queryText =
      latestMessage?.query ||
      (activeChat && activeChat.messages.length > 0
        ? [...activeChat.messages].reverse().find((m) => m.query)?.query
        : "") ||
      "";
    const reqs =
      latestMessage?.requirements && latestMessage.requirements.length > 0
        ? latestMessage.requirements
        : latestMessage?.validatedChecklists &&
            latestMessage.validatedChecklists.length > 0
          ? latestMessage.validatedChecklists
          : getFallbackRequirements(queryText, latestMessage?.code);

    const total = Math.max(reqs.length, 1);

    if (step3CheckedCount < total) {
      const timer = setTimeout(() => {
        setStep3CheckedCount((c) => Math.min(c + 1, total));
      }, 450);
      return () => clearTimeout(timer);
    } else if (!step3Completed) {
      const collapseTimer = setTimeout(() => {
        setStep3Completed(true);
      }, 600);
      return () => clearTimeout(collapseTimer);
    }
  }, [
    assistantLoading,
    generationStatus,
    step3CheckedCount,
    step3Completed,
    activeChat?.messages,
  ]);

  const renderStep2Details = (
    msg: ChatMessage,
    isGenerating: boolean,
    activeStepIdx: number,
    checkedCount: number = 999,
  ) => {
    const queryText =
      msg.query ||
      (activeChat && activeChat.messages.length > 0
        ? [...activeChat.messages].reverse().find((m) => m.query)?.query
        : "") ||
      "";

    const reqs =
      msg.requirements && msg.requirements.length > 0
        ? msg.requirements
        : msg.validatedChecklists && msg.validatedChecklists.length > 0
          ? msg.validatedChecklists.map((v) => ({
              requirement: v.requirement,
              priority: v.priority,
              description: v.description,
            }))
          : getFallbackRequirements(queryText, msg.code);

    if (isGenerating && activeStepIdx <= 1 && reqs.length === 0) {
      return (
        <div className="flex items-center gap-2 py-1 px-1 text-[11px] text-[#9ca3af]">
          <span className="w-3.5 h-3.5 rounded-full border-2 border-[#3d7bff] border-t-transparent animate-spin flex-shrink-0" />
          <span>Extracting rules & settings from prompt...</span>
        </div>
      );
    }

    if (reqs.length === 0) {
      return (
        <div className="py-1 px-1 text-[11px] text-[#7d8596] italic">
          No extracted requirements available.
        </div>
      );
    }

    return (
      <div className="space-y-1.5">
        {reqs.map((req, rIdx) => {
          const isItemChecked =
            !isGenerating || activeStepIdx > 1 || rIdx < checkedCount;
          const isItemChecking =
            isGenerating && activeStepIdx === 1 && rIdx === checkedCount;

          return (
            <div
              key={rIdx}
              className={`flex items-center justify-between gap-2 py-1.5 px-2 rounded-[7px] border transition-all duration-200 text-[11px] ${
                isItemChecked
                  ? "bg-[#10131a] border-[#1e2330]"
                  : isItemChecking
                    ? "bg-[#141b2d] border-[#2563eb]/40 shadow-sm shadow-[#2563eb]/10"
                    : "bg-[#0c0e13]/60 border-[#1a1e28] opacity-60"
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {isItemChecked ? (
                  <span className="w-3.5 h-3.5 rounded-full bg-[#3cd593]/20 border border-[#3cd593]/40 text-[#3cd593] flex items-center justify-center flex-shrink-0 text-[9px] font-bold transition-all duration-200">
                    &#10003;
                  </span>
                ) : isItemChecking ? (
                  <span className="w-3.5 h-3.5 rounded-full border-2 border-[#3d7bff] border-t-transparent animate-spin flex-shrink-0" />
                ) : (
                  <span className="w-3.5 h-3.5 rounded-full border border-[#374151] flex-shrink-0" />
                )}
                <span
                  className={`truncate font-medium ${
                    isItemChecking
                      ? "text-white"
                      : isItemChecked
                        ? "text-[#e2e8f0]"
                        : "text-[#6b7280]"
                  }`}
                >
                  {req.requirement}
                </span>
              </div>
              <PriorityBadge priority={req.priority} />
            </div>
          );
        })}
      </div>
    );
  };

  const renderStep4Details = (
    msg: ChatMessage,
    isGenerating: boolean,
    activeStepIdx: number,
    checkedCount: number = 999,
  ) => {
    if (msg.validatedChecklists && msg.validatedChecklists.length > 0) {
      return (
        <div className="space-y-1.5">
          {msg.validatedChecklists.map((vc, vIdx) => {
            const isReqChecked =
              !isGenerating || activeStepIdx > 3 || vIdx < checkedCount;
            const isReqChecking =
              isGenerating && activeStepIdx === 3 && vIdx === checkedCount;

            return (
              <div
                key={vIdx}
                className={`py-1.5 px-2 rounded-[7px] border transition-all duration-200 text-[11px] space-y-1 ${
                  isReqChecked
                    ? "bg-[#10131a] border-[#1e2330]"
                    : isReqChecking
                      ? "bg-[#141b2d] border-[#2563eb]/40 shadow-sm shadow-[#2563eb]/10"
                      : "bg-[#0c0e13]/60 border-[#1a1e28] opacity-60"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {isReqChecked ? (
                      <span className="w-3.5 h-3.5 rounded-full bg-[#3cd593]/20 border border-[#3cd593]/40 text-[#3cd593] flex items-center justify-center flex-shrink-0 text-[9px] font-bold transition-all duration-200">
                        &#10003;
                      </span>
                    ) : isReqChecking ? (
                      <span className="w-3.5 h-3.5 rounded-full border-2 border-[#3d7bff] border-t-transparent animate-spin flex-shrink-0" />
                    ) : (
                      <span className="w-3.5 h-3.5 rounded-full border border-[#374151] flex-shrink-0" />
                    )}
                    <span
                      className={`font-medium truncate ${
                        isReqChecking
                          ? "text-white"
                          : isReqChecked
                            ? "text-[#e2e8f0]"
                            : "text-[#6b7280]"
                      }`}
                    >
                      {vc.requirement}
                    </span>
                  </div>
                  <PriorityBadge priority={vc.priority} />
                </div>

                {vc.checklist && vc.checklist.length > 0 && (
                  <div className="ml-5 space-y-1 pt-1 border-t border-[#1e2330]">
                    {vc.checklist.map((c, cIdx) => (
                      <div
                        key={cIdx}
                        className="flex items-center gap-1.5 text-[10.5px] text-[#94a3b8] font-mono"
                      >
                        {c.checked || isReqChecked ? (
                          <span className="text-[#3cd593] font-bold text-[10px]">
                            &#10003;
                          </span>
                        ) : (
                          <span className="text-red-400 font-bold text-[10px]">
                            &#10007;
                          </span>
                        )}
                        <span className="truncate">{c.item}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      );
    }

    const queryText =
      msg.query ||
      (activeChat && activeChat.messages.length > 0
        ? [...activeChat.messages].reverse().find((m) => m.query)?.query
        : "") ||
      "";

    const reqs =
      msg.requirements && msg.requirements.length > 0
        ? msg.requirements
        : getFallbackRequirements(queryText, msg.code);

    if (isGenerating && activeStepIdx < 3) {
      return (
        <div className="flex items-center gap-2 py-1 px-1 text-[11px] text-[#9ca3af]">
          <span className="w-3.5 h-3.5 rounded-full border border-[#374151] flex-shrink-0" />
          <span>Waiting for code to finish writing before validating rules...</span>
        </div>
      );
    }

    if (reqs.length === 0) {
      return (
        <div className="py-1 px-1 text-[11px] text-[#7d8596] italic">
          No validation checklist available.
        </div>
      );
    }

    return (
      <div className="space-y-1.5">
        {reqs.map((req, rIdx) => {
          const isVerified =
            !isGenerating || activeStepIdx > 3 || rIdx < checkedCount;
          const isVerifying =
            isGenerating && activeStepIdx === 3 && rIdx === checkedCount;

          return (
            <div
              key={rIdx}
              className={`flex items-center justify-between gap-2 py-1.5 px-2 rounded-[7px] border transition-all duration-200 text-[11px] ${
                isVerified
                  ? "bg-[#10131a] border-[#1e2330]"
                  : isVerifying
                    ? "bg-[#141b2d] border-[#2563eb]/40 shadow-sm shadow-[#2563eb]/10"
                    : "bg-[#0c0e13]/60 border-[#1a1e28] opacity-60"
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {isVerified ? (
                  <span className="w-3.5 h-3.5 rounded-full bg-[#3cd593]/20 border border-[#3cd593]/40 text-[#3cd593] flex items-center justify-center flex-shrink-0 text-[9px] font-bold transition-all duration-200">
                    &#10003;
                  </span>
                ) : isVerifying ? (
                  <span className="w-3.5 h-3.5 rounded-full border-2 border-[#3d7bff] border-t-transparent animate-spin flex-shrink-0" />
                ) : (
                  <span className="w-3.5 h-3.5 rounded-full border border-[#374151] flex-shrink-0" />
                )}
                <span
                  className={`truncate font-medium ${
                    isVerifying
                      ? "text-white"
                      : isVerified
                        ? "text-[#e2e8f0]"
                        : "text-[#6b7280]"
                  }`}
                >
                  {req.requirement}
                </span>
              </div>
              <PriorityBadge priority={req.priority} />
            </div>
          );
        })}
      </div>
    );
  };

  React.useEffect(() => {
    let mounted = true;
    if (activeChat?.threadId) {
      fetchThreadFeedback(activeChat.threadId).then((data) => {
        if (!mounted || !data) return;
        const newMap: Record<string, "up" | "down"> = {};
        data.prompts.forEach((p) => {
          const key = p.message_id || p.timestamp;
          if (key) {
            newMap[key] = p.action_type;
          }
        });
        setFeedbackMap(newMap);
      });
    } else {
      setFeedbackMap({});
    }
    return () => {
      mounted = false;
    };
  }, [activeChat?.threadId]);

  const handleFeedback = async (
    action: "up" | "down",
    message: ChatMessage,
    index: number,
  ) => {
    if (!activeChat?.threadId) return;
    const key = message.message_id || message.timestamp;
    if (!key) return;

    const currentRating = feedbackMap[key];
    const nextAction: "up" | "down" | "none" =
      currentRating === action ? "none" : action;
    const previousFeedback = feedbackMap[key];

    setFeedbackMap((prev) => {
      const next = { ...prev };
      if (nextAction === "none") {
        delete next[key];
      } else {
        next[key] = nextAction;
      }
      return next;
    });

    try {
      await submitThreadFeedback({
        thread_id: activeChat.threadId,
        message_index: index,
        action_type: nextAction,
        message_id: message.message_id,
        timestamp: message.timestamp,
      });
    } catch (error) {
      setFeedbackMap((prev) => {
        const next = { ...prev };
        if (previousFeedback) {
          next[key] = previousFeedback;
        } else {
          delete next[key];
        }
        return next;
      });
      console.error("Failed to submit feedback:", error);
    }
  };

  if (isMobile) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto w-full min-w-0 overflow-x-hidden pb-14">
        {activeChat &&
          activeChat.messages.map((message, index) => {
            const hasCompilationError = isCompilationError(message);
            const normalizedPackage = (packageType || "hobby")
              .trim()
              .toLowerCase();
            const isFreeTier =
              normalizedPackage === "hobby" || normalizedPackage === "free";
            const isLatest = index === activeChat.messages.length - 1;
            const isStreamingMessage = Boolean(message.isStreaming);
            const isCurrentlyGenerating =
              isLatest &&
              (assistantLoading ||
                isStreamingMessage ||
                (generationStatus.stage !== "idle" &&
                  generationStatus.stage !== "error" &&
                  generationStatus.phase !== "success"));
            const isStoppedByUser = message.stopped === true;
            const canEditPrompt = !isCurrentlyGenerating || isStoppedByUser;

            const isExplain =
              (message.type || "").trim().toLowerCase() === "explain" ||
              (isLatest && generationStatus.phase === "explaining") ||
              (isLatest &&
                (generationStatus.intent || "").toUpperCase() === "EXPLAIN") ||
              isExplanationRequest(message.query || "");

            const isPollExplanation = message.explanation
              ? isConsultPoll(message.explanation)
              : false;
            const historicalPollData = isPollExplanation
              ? parsePollData(message.explanation!)
              : null;
            const isPollCard = message.isPoll || isPollExplanation;
            const pollQuestion =
              message.pollQuestion || historicalPollData?.question;
            const pollOptions =
              message.pollOptions || historicalPollData?.options;
            const pollDisabled = Boolean(
              message.pollDisabled ||
                isPollExplanation ||
                index < activeChat.messages.length - 1,
            );

            let selectedPollOption: string | undefined = undefined;
            if (isPollCard && index < activeChat.messages.length - 1) {
              const nextMessage = activeChat.messages[index + 1];
              if (nextMessage && nextMessage.query) {
                selectedPollOption = pollOptions?.find((opt) =>
                  nextMessage.query!.startsWith(opt),
                );
              }
            }

            const hasCode = Boolean(message.code || message.isStreaming);
            const isIndicator = Boolean(
              message.code &&
                !message.code.includes("strategy(") &&
                (message.code.includes("indicator(") ||
                  message.code.includes("study(")),
            );
            const suggestionChips = isIndicator
              ? ["Turn into a strategy with backtest", "Add TradingView alerts"]
              : ["Add TradingView alerts", "Explain how it works"];
            const expectsChart = messageExpectsTradingViewChart(message);
            const hasBacktest = hasBacktestOverview(message);

            return (
              <motion.div
                key={`${message.timestamp || index}-${message.query?.slice(0, 20)}`}
                id={`chat-message-${index}`}
                layout={!isStreamingMessage}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className={`relative hover:z-20 w-full min-w-0 max-w-full ${
                  index > 0 ? "pt-6 border-t border-[#26262b]/80" : ""
                }`}
              >
                {/* 1. User Message (ChatGPT style bubble on the right) */}
                {message.query && !message.isSystemMessage && (
                  <motion.div
                    className="flex justify-end mb-4"
                    layout={!isStreamingMessage}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.25 }}
                  >
                    <PromptActions
                      prompt={message.query}
                      className="bg-[#1b1b1e] border border-[#333338] text-[#f1f1f3] rounded-2xl p-3.5 sm:p-4 max-w-[88%] sm:max-w-xl text-[13px] sm:text-[13.5px] font-normal leading-relaxed text-left whitespace-pre-wrap break-words shadow-sm hover:border-[#404048] transition-colors"
                      canEditPrompt={canEditPrompt}
                      isEditing={editingMessageIndex === index}
                      onEditChange={(isEditing) => {
                        setEditingMessageIndex(isEditing ? index : null);
                      }}
                      onSend={(newPrompt) => {
                        if (submitPrompt) {
                          submitPrompt(newPrompt);
                        } else if (handleSubmit) {
                          handleSubmit(
                            { preventDefault: () => {} } as React.FormEvent,
                            newPrompt,
                          );
                        }
                      }}
                    />
                  </motion.div>
                )}

                {/* 2. System / Stopped Message */}
                {((message.isSystemMessage && message.systemMessage) ||
                  message.stopped) && (
                  <div className="flex justify-start mb-4">
                    <div className="bg-[#2A2A2A] rounded-3xl px-4 py-2.5 text-sm max-w-md flex items-center gap-2 border border-[#494FA9]">
                      <Ban size={16} className="text-[#C5C5E0] shrink-0" />
                      <span className="font-medium text-[#C5C5E0]">
                        {message.isSystemMessage && message.systemMessage
                          ? message.systemMessage
                          : "Generation Stopped - Start a New Request to Continue"}
                      </span>
                    </div>
                  </div>
                )}

                {/* 3. Retry Button for Failed Message */}
                {isLatest &&
                  !message.code &&
                  !message.image_url &&
                  !message.explanation &&
                  !message.isSystemMessage &&
                  lastFailedInput &&
                  !isServerBusy &&
                  sendMessageToAssistant && (
                    <div className="flex justify-end mb-4">
                      <button
                        type="button"
                        className="px-3 py-1 rounded-full bg-[#3a3a3a] text-white text-xs font-medium hover:bg-[#4a4a4a] transition-colors duration-200"
                        onClick={() => {
                          if (setGenerationError) setGenerationError("");
                          if (setShowServerBusyAlert)
                            setShowServerBusyAlert(false);
                          sendMessageToAssistant(
                            lastFailedThreadId,
                            lastFailedInput,
                            true,
                            index,
                            null,
                            false,
                          );
                        }}
                      >
                        Retry
                      </button>
                    </div>
                  )}

                {/* 4. Generation Progress / Status Bar during generation */}
                {isLatest &&
                  isCurrentlyGenerating &&
                  !hasCompilationError &&
                  !message.stopped && (
                    <div className="flex justify-start mb-4 w-full max-w-xl">
                      {isExplain ? (
                        <div className="rounded-2xl border border-[#2a303c] bg-[#161a22] p-4 text-xs text-[#94a3b8] flex items-center gap-2.5 w-full">
                          <span className="w-3.5 h-3.5 rounded-full border-2 border-[#3d7bff] border-t-transparent animate-spin flex-shrink-0" />
                          <span>Explaining your Pine Script strategy...</span>
                        </div>
                      ) : inlineGenerationBarVisible ? (
                        <div className="w-full">
                          <PipelineStatusCard
                            status={generationStatus}
                            progress={
                              generationStatus.progress || 0
                            }
                            flowSequence={[
                              "start",
                              "prompt_analysis",
                              "code_generation",
                              "code_compile",
                              "backtesting",
                              "finished",
                            ]}
                          />
                        </div>
                      ) : null}
                    </div>
                  )}

                {/* 5. Compile Error Card */}
                {hasCompilationError && (
                  <div className="flex justify-start mb-6">
                    <div className="w-full max-w-2xl rounded-2xl border border-[#767EF6]/50 bg-[#2F2F2F] px-4 py-4 sm:px-6 sm:py-5">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="flex h-6 w-6 items-center justify-center rounded-full">
                          <Info size={18} className="text-[#FF4444]" />
                        </div>
                        <span className="text-lg font-semibold text-white">
                          Code Generation Failed
                        </span>
                      </div>

                      <p className="text-white/80 text-sm sm:text-base leading-relaxed mb-3">
                        {isFreeTier ? (
                          <>
                            This prompt is too complex for the free version, and
                            code generation was unsuccessful after multiple
                            compilation attempts.
                          </>
                        ) : (
                          <>
                            This prompt is highly complex, and code generation
                            was unsuccessful after multiple compilation
                            attempts.
                          </>
                        )}
                      </p>

                      <p className="text-[#767EF6] text-sm sm:text-base leading-relaxed mb-4">
                        {isFreeTier ? (
                          <>
                            Upgrade to Pro to generate and display advanced
                            prompts successfully.
                          </>
                        ) : (
                          <>
                            Try simplifying the prompt or generating it in
                            smaller steps.
                          </>
                        )}
                      </p>

                      <div className="flex w-full flex-col sm:flex-row gap-2 sm:gap-3">
                        {isFreeTier ? (
                          <>
                            {setShowPricingModal && (
                              <button
                                type="button"
                                className="w-full sm:w-auto rounded-xl bg-[#3541ED] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#5d66d4] transition-colors"
                                onClick={() => setShowPricingModal(true)}
                              >
                                Upgrade to Pro
                              </button>
                            )}
                            <button
                              type="button"
                              className="w-full sm:w-auto rounded-xl bg-white/10 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/15 transition-colors"
                              onClick={() => {
                                const sourcePrompt =
                                  message.query || lastFailedInput || "";
                                setInput(simplifyPromptForRetry(sourcePrompt));
                              }}
                            >
                              Simplify prompt
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              className="w-full sm:w-auto rounded-xl bg-[#3541ED] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#5d66d4] transition-colors"
                              onClick={() => {
                                const sourcePrompt =
                                  message.query || lastFailedInput || "";
                                setInput(simplifyPromptForRetry(sourcePrompt));
                              }}
                            >
                              Simplify prompt
                            </button>
                            <button
                              type="button"
                              className="w-full sm:w-auto rounded-xl bg-white/10 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/15 transition-colors"
                              onClick={() => {
                                const retryPrompt =
                                  message.query || lastFailedInput || "";
                                if (!retryPrompt.trim()) return;
                                if (setGenerationError) setGenerationError("");
                                if (setShowServerBusyAlert)
                                  setShowServerBusyAlert(false);
                                if (handleSubmit) {
                                  handleSubmit(
                                    {
                                      preventDefault: () => {},
                                    } as React.FormEvent,
                                    retryPrompt,
                                    false,
                                    true,
                                  );
                                }
                              }}
                            >
                              Try again
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* 6. Clarification Poll Card */}
                {isPollCard && (
                  <div className="flex justify-start mb-6">
                    <ClarificationPollCard
                      question={
                        pollQuestion || "How would you like to proceed?"
                      }
                      options={pollOptions || []}
                      selectedOption={selectedPollOption}
                      disabled={pollDisabled}
                      onSelect={(option) => {
                        if (onPollOptionSelect) {
                          onPollOptionSelect(
                            option,
                            message.query || "",
                            activeChat?.threadId || null,
                          );
                        } else if (submitPrompt) {
                          submitPrompt(option);
                        } else if (handleSubmit) {
                          handleSubmit(
                            { preventDefault: () => {} } as any,
                            option,
                          );
                        }
                      }}
                    />
                  </div>
                )}

                {/* 7. Text Explanation Bubble */}
                {message.explanation &&
                  !isPollCard &&
                  !hasCompilationError &&
                  !message.stopped && (
                    <div className="flex justify-start mb-6">
                      <div className="bg-[#2A2A2A] text-white rounded-3xl px-5 py-4 max-w-[88%] sm:max-w-xl text-base font-normal leading-relaxed text-left whitespace-pre-wrap break-words shadow-sm">
                        {formatRichText(message.explanation)}
                      </div>
                    </div>
                  )}

                {/* 8. CODE BLOCK (with Syntax Highlighter, Typewriter, Copy Button, Compiled Badge) */}
                {hasCode &&
                  !message.stopped &&
                  !hasCompilationError &&
                  (message.isStreaming ||
                    ["generate", "code", "refactor", "fix", ""].includes(
                      (message.type || "").trim().toLowerCase(),
                    )) && (
                    <div className="flex justify-start my-4 w-full">
                      <div className="w-full bg-[#2a2a2a] rounded-xl p-4 sm:p-5 text-[#F1F5F9] font-mono text-sm relative shadow-md">
                        {/* Header row */}
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
                            <span className="shrink-0 uppercase tracking-wider text-xs text-[#aaa] bg-[#212121] px-2 py-1 rounded">
                              Pine Script
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            {onOptimizeMessage && message.code && !message.isStreaming && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onSelectMessageIndex?.(index);
                                  onOptimizeMessage(index);
                                }}
                                className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-[#1e293b]/90 border border-[#3b82f6]/40 text-[#60a5fa] hover:text-[#93c5fd] hover:border-[#3b82f6]/70 transition-all duration-300 font-semibold shadow-sm"
                                title="Optimize strategy parameters"
                              >
                                <svg
                                  className="w-3.5 h-3.5 text-[#60a5fa]"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                >
                                  <polyline points="17 1 21 5 17 9"></polyline>
                                  <path d="M3 11V9a4 4 0 0 1 4-4h14"></path>
                                  <polyline points="7 23 3 19 7 15"></polyline>
                                  <path d="M21 13v2a4 4 0 0 1-4 4H3"></path>
                                </svg>
                                <span>Optimize</span>
                              </button>
                            )}

                            {message.code && !message.isStreaming && (
                              <button
                                type="button"
                                onClick={async () => {
                                  await navigator.clipboard.writeText(
                                    stripCompiledStatusBanner(
                                      message.code || "",
                                    ),
                                  );
                                  if (setCopiedIndex) setCopiedIndex(index);
                                  setTimeout(() => {
                                    if (setCopiedIndex) setCopiedIndex(null);
                                  }, 1200);
                                }}
                                className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-white/5 backdrop-blur-xl border border-white/10 text-white/90 hover:bg-white/10 hover:border-white/20 hover:text-white transition-all duration-300"
                              >
                                {copiedIndex === index ? (
                                  <FiCheck className="w-3.5 h-3.5 text-[#00C950]" />
                                ) : (
                                  <FiCopy className="w-3.5 h-3.5" />
                                )}
                                <span className="font-medium">
                                  {copiedIndex === index ? "Copied!" : "Copy"}
                                </span>
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Compiled & Ready to Use Banner */}
                        {message.code &&
                          !message.isStreaming &&
                          message.compiled !== false &&
                          !isCurrentlyGenerating && (
                            <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-[#00C950]/35 bg-[#1A2422] px-4 py-3">
                              <div
                                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#15452B]"
                                aria-hidden
                              >
                                <FiCheck
                                  className="h-3.5 w-3.5 text-[#00C950]"
                                  strokeWidth={2.5}
                                />
                              </div>
                              <span className="text-[14px] font-semibold leading-none text-[#00C950]">
                                Compiled & Ready to Use
                              </span>
                              <div
                                className="hidden h-4 w-px shrink-0 bg-[#979C9C]/45 sm:block"
                                aria-hidden
                              />
                              <span className="hidden min-w-0 flex-1 text-[14px] leading-snug text-[#979C9C] sm:block sm:flex-initial">
                                This Pine Script code has been successfully
                                compiled with no errors.
                              </span>
                            </div>
                          )}

                        {/* TypewriterCode & RequirementValidationProgress */}
                        <RequirementValidationProgress
                          isVisible={
                            isLatest &&
                            (!!message.code ||
                              !!(
                                message.requirements &&
                                message.requirements.length > 0
                              ))
                          }
                          statusMessage={generationStatus.message}
                          isCompiling={
                            isLatest &&
                            (generationStatus.stage === "compiling" ||
                              generationStatus.isCompiling ||
                              generationStatus.phase === "validating")
                          }
                          isSuccess={
                            isLatest && generationStatus.phase === "success"
                          }
                          isError={
                            isLatest && generationStatus.phase === "fail"
                          }
                          requirements={message.requirements}
                          validatedChecklists={message.validatedChecklists}
                        >
                          <div className="overflow-hidden rounded-lg bg-[#2a2a2a]">
                            <TypewriterCode
                              code={stripCompiledStatusBanner(
                                message.code || "",
                              )}
                              isStreaming={Boolean(message.isStreaming)}
                              liveStream={message.codeStreamPhase === "refining"}
                              speed={20}
                              resetKey={codeResetKey}
                              isNewMessage={
                                isLatest &&
                                (assistantLoading ||
                                  message.isStreaming === true ||
                                  message.isStreaming === false)
                              }
                            />
                          </div>
                        </RequirementValidationProgress>
                      </div>
                    </div>
                  )}

                {/* 9. TradingView Preview Chart */}
                {expectsChart && message.image_url && (
                  <div
                    className="mt-4 border border-[#333] rounded-xl overflow-hidden cursor-pointer bg-[#1f1f1f]"
                    onClick={() =>
                      setZoomedImage && setZoomedImage(message.image_url)
                    }
                  >
                    <img
                      src={message.image_url}
                      alt="TradingView Chart"
                      className="w-full object-contain max-h-[360px]"
                    />
                    <div className="text-center text-gray-400 text-xs py-1.5 bg-[#161a22]">
                      Click to zoom chart
                    </div>
                  </div>
                )}

                {/* 10. Backtest Summary Overview Metrics */}
                {hasBacktest && message.overview && (
                  <div className="mt-4 rounded-2xl border border-white/10 bg-gradient-to-b from-white/5 to-transparent p-3.5 sm:p-4 min-w-0 max-w-full">
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="text-xs font-semibold text-white/90 uppercase tracking-wider">
                        Backtest Summary
                      </h3>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-2.5">
                      <div className="min-w-0 rounded-xl border border-[#2a2a2a] bg-[#121212] p-2.5 sm:p-3 text-left">
                        <div className="text-[10px] uppercase tracking-wide text-gray-400">
                          Total P&L
                        </div>
                        <div
                          className={`mt-0.5 text-sm sm:text-base font-semibold break-words ${
                            String(message.overview.total_pnl || "").startsWith(
                              "-",
                            )
                              ? "text-rose-400"
                              : "text-emerald-400"
                          }`}
                        >
                          {message.overview.total_pnl || "—"}
                        </div>
                      </div>
                      <div className="min-w-0 rounded-xl border border-[#2a2a2a] bg-[#121212] p-2.5 sm:p-3 text-left">
                        <div className="text-[10px] uppercase tracking-wide text-gray-400">
                          Win Rate
                        </div>
                        <div className="mt-0.5 text-sm sm:text-base font-semibold text-white">
                          {message.overview.win_rate || "—"}
                        </div>
                      </div>
                      <div className="min-w-0 rounded-xl border border-[#2a2a2a] bg-[#121212] p-2.5 sm:p-3 text-left">
                        <div className="text-[10px] uppercase tracking-wide text-gray-400">
                          Worst Dip
                        </div>
                        <div className="mt-0.5 text-sm sm:text-base font-semibold text-rose-400">
                          {message.overview.max_drawdown_pct ||
                            message.overview.max_drawdown_value ||
                            "—"}
                        </div>
                      </div>
                      <div className="min-w-0 rounded-xl border border-[#2a2a2a] bg-[#121212] p-2.5 sm:p-3 text-left">
                        <div className="text-[10px] uppercase tracking-wide text-gray-400">
                          Total Trades
                        </div>
                        <div className="mt-0.5 text-sm sm:text-base font-semibold text-white">
                          {message.overview.total_trades || "—"}
                        </div>
                      </div>
                      {message.overview.profit_factor && (
                        <div className="col-span-2 sm:col-span-1 min-w-0 rounded-xl border border-[#2a2a2a] bg-[#121212] p-2.5 sm:p-3 text-left">
                          <div className="text-[10px] uppercase tracking-wide text-gray-400">
                            Profit Factor
                          </div>
                          <div className="mt-0.5 text-sm sm:text-base font-semibold text-white">
                            {message.overview.profit_factor}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* 11. Follow-up Assistant Message (Latest only) */}
                {isLatest &&
                  !isExplain &&
                  !hasCompilationError &&
                  !isCurrentlyGenerating && (
                    <div className="text-[13px] font-normal text-zinc-200 leading-relaxed pt-2 px-3 break-words text-left">
                      {(() => {
                        const codeMessages = (activeChat?.messages || []).filter(
                          (m) => m?.code && String(m.code).trim().length > 0,
                        );
                        const msgVersionNum =
                          codeMessages.indexOf(message) >= 0
                            ? codeMessages.indexOf(message) + 1
                            : Math.max(1, codeMessages.length);
                        return (
                          <span>
                            {getCleanAssistantMessage(
                              message.explanation,
                              Boolean(message.code),
                              message.overview,
                              msgVersionNum,
                              message.query,
                            )}
                          </span>
                        );
                      })()}
                    </div>
                  )}

                {/* 12. Suggestion Chips (Latest only) */}
                {isLatest &&
                  !isExplain &&
                  !hasCompilationError &&
                  !isCurrentlyGenerating && (
                    <div className="flex flex-wrap gap-2 pt-2">
                      {suggestionChips.map(
                        (chip) => (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => {
                              if (submitPrompt) {
                                submitPrompt(chip);
                              } else if (handleSubmit) {
                                handleSubmit(
                                  {
                                    preventDefault: () => {},
                                  } as React.FormEvent,
                                  chip,
                                );
                              }
                            }}
                            className="px-3 py-1.5 rounded-full bg-[#181c24] hover:bg-[#202532] border border-[#272d3b] hover:border-[#3d4556] text-xs text-[#cbd5e1] hover:text-white transition-colors"
                          >
                            {chip}
                          </button>
                        ),
                      )}
                    </div>
                  )}

                {/* 13. Response Actions (Thumbs Up / Down / Retry) */}
                {!message.isSystemMessage &&
                  !hasCompilationError &&
                  (message.code || message.explanation || message.image_url) && (
                    <div className="flex justify-start mt-3 relative z-30 hover:z-[9999]">
                      <ResponseActions
                        isGenerationComplete={!isCurrentlyGenerating}
                        isGenerating={isCurrentlyGenerating}
                        timestamp={message.timestamp}
                        initialFeedback={
                          feedbackMap[
                            message.message_id || message.timestamp
                          ] || null
                        }
                        onRetry={() => {
                          if (submitPrompt) {
                            submitPrompt(message.query, false, true);
                          } else if (handleSubmit) {
                            handleSubmit(
                              {
                                preventDefault: () => {},
                              } as React.FormEvent,
                              message.query,
                              false,
                              true,
                            );
                          }
                        }}
                        onThumbsUp={() => handleFeedback("up", message, index)}
                        onThumbsDown={() =>
                          handleFeedback("down", message, index)
                        }
                      />
                    </div>
                  )}
              </motion.div>
            );
          })}

        <div ref={messagesEndRef} />

        {selectedUserImage && (
          <ImageZoomModal
            src={selectedUserImage.src}
            alt={selectedUserImage.alt}
            onClose={() => setSelectedUserImage(null)}
          />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {activeChat &&
        activeChat.messages.map((message, index) => {
          const hasCompilationError = isCompilationError(message);
          const normalizedPackage = (packageType || "hobby")
            .trim()
            .toLowerCase();
          const isFreeTier =
            normalizedPackage === "hobby" || normalizedPackage === "free";
          const isLatest = index === activeChat.messages.length - 1;
          const isCurrentlyGenerating =
            isLatest &&
            (assistantLoading ||
              Boolean(message.isStreaming) ||
              (generationStatus.stage !== "idle" &&
                generationStatus.stage !== "error" &&
                generationStatus.phase !== "success"));
          const isStoppedByUser = message.stopped === true;
          const canEditPrompt = !isCurrentlyGenerating || isStoppedByUser;

          const isPollExplanation = message.explanation
            ? isConsultPoll(message.explanation)
            : false;
          const historicalPollData = isPollExplanation
            ? parsePollData(message.explanation!)
            : null;
          const isPollCard = message.isPoll || isPollExplanation;
          const pollQuestion =
            message.pollQuestion || historicalPollData?.question;
          const pollOptions =
            message.pollOptions || historicalPollData?.options;
          const pollDisabled = Boolean(
            message.pollDisabled ||
            isPollExplanation ||
            index < activeChat.messages.length - 1,
          );

          let selectedPollOption: string | undefined = undefined;
          if (isPollCard && index < activeChat.messages.length - 1) {
            const nextMessage = activeChat.messages[index + 1];
            if (nextMessage && nextMessage.query) {
              selectedPollOption = pollOptions?.find((opt) =>
                nextMessage.query!.startsWith(opt),
              );
            }
          }

          const cleanedCode = stripCompiledStatusBanner(message.code || "");
          const codeLines = cleanedCode
            ? cleanedCode.replace(/\r\n/g, "\n").split("\n")
            : [];
          const codeLinesCount = codeLines.length;
          const previewCodeLines = codeLines.slice(0, 4);
          const versionNum = messageVersionMap.get(index) ?? (index + 1);

          const activeStepIdx = getActiveStepIndex(generationStatus);
          const progressValue =
            generationStatus.progress && generationStatus.progress > 0
              ? generationStatus.progress
              : Math.round(((activeStepIdx + 1) / 6) * 100);

          const reqCount = message.requirements?.length || 0;
          const fallbackReqs = getFallbackRequirements(message.query, message.code);
          const effectiveReqCount = reqCount > 0 ? reqCount : fallbackReqs.length;

          const validatedCount = message.validatedChecklists
            ? message.validatedChecklists.filter((vc) =>
              vc.checklist ? vc.checklist.every((c) => c.checked) : true,
            ).length
            : reqCount > 0 ? reqCount : effectiveReqCount;

          const stepsList = [
            { label: "Read your prompt", meta: activeStepIdx > 0 ? "1s" : "" },
            {
              label: "Pulled out rules and settings",
              meta:
                activeStepIdx > 1
                  ? `${effectiveReqCount} found`
                  : activeStepIdx === 1 && step1CheckedCount > 0
                    ? `${Math.min(step1CheckedCount, effectiveReqCount)} / ${effectiveReqCount}`
                    : activeStepIdx === 1
                      ? "finding..."
                      : "",
            },
            {
              label: "Wrote the code",
              meta:
                activeStepIdx > 2
                  ? codeLinesCount > 0
                    ? `${codeLinesCount} lines`
                    : "38 lines"
                  : "",
            },
            {
              label: "Checking it matches your rules",
              meta:
                activeStepIdx > 3
                  ? `${effectiveReqCount} / ${effectiveReqCount}`
                  : activeStepIdx === 3 && step3CheckedCount > 0
                    ? `${Math.min(step3CheckedCount, effectiveReqCount)} / ${effectiveReqCount}`
                    : activeStepIdx >= 3
                      ? `${validatedCount} / ${effectiveReqCount}`
                      : "",
            },
            { label: "Compiling with TradingView v6", meta: "" },
            { label: "Running the backtest", meta: "" },
          ];

          const isExplain =
            (message.type || "").trim().toLowerCase() === "explain" ||
            (isLatest && generationStatus.phase === "explaining") ||
            (isLatest && (generationStatus.intent || "").toUpperCase() === "EXPLAIN") ||
            isExplanationRequest(
              message.query,
              message.type,
              isLatest ? generationStatus.intent : null,
              isLatest ? generationStatus.phase : null,
            );

          const isPureExplanation =
            Boolean(message.explanation) &&
            !isPollExplanation &&
            (!message.code || isExplain) &&
            !message.image_url &&
            (isExplain ||
              ["explain", "consult", "ask", "smalltalk", "small_talk", "chat", "other"].includes(
                (message.type || "").trim().toLowerCase(),
              ));

          const hasGeneratedCode = Boolean(message.code && message.code.trim().length > 0);
          const isIndicator = Boolean(
            message.code &&
            !message.code.includes("strategy(") &&
            (message.code.includes("indicator(") || message.code.includes("study("))
          );
          const suggestionChips = isIndicator
            ? ["Turn into a strategy with backtest", "Add TradingView alerts"]
            : ["Add TradingView alerts", "Explain how it works"];
          const strategyShortTitle = generateStrategyShortName(message.query, message.code);
          const versionLabel = isIndicator
            ? "Indicator version"
            : (strategyShortTitle && strategyShortTitle !== "New strategy" && strategyShortTitle !== "Untitled strategy")
              ? strategyShortTitle
              : getDisplayUserPrompt(message.query) || `Strategy v${versionNum}`;

          const showVersionPill =
            hasGeneratedCode &&
            !isCurrentlyGenerating &&
            !message.isSystemMessage &&
            !isPollCard &&
            !hasCompilationError &&
            !isExplain &&
            !isPureExplanation;

          const isCopied = copiedIndex === index || localCopiedIndex === index;
          const pnlData = getPnlPercentage(message.overview);

          return (
            <div
              key={`${message.timestamp || index}-${message.query?.slice(0, 20)}`}
              id={`chat-message-${index}`}
              className={`space-y-3.5 relative hover:z-20 scroll-mt-4 ${
                index > 0 ? "pt-6 border-t border-[#26262b]/80" : ""
              }`}
            >
              {/* User Message Bubble */}
              {message.query && !message.isSystemMessage && (
                <div className="flex flex-col items-start w-full">
                  {message.images && message.images.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 justify-start mb-1.5 max-w-full">
                      {message.images.map((img, imgIdx) => (
                        <div
                          key={imgIdx}
                          className="relative group rounded-lg overflow-hidden border border-[#2a303c] bg-black/40 cursor-pointer"
                          onClick={() =>
                            setSelectedUserImage({
                              src: img,
                              alt: `Attached screenshot ${imgIdx + 1}`,
                            })
                          }
                        >
                          <img
                            src={img}
                            alt={`Attached screenshot ${imgIdx + 1}`}
                            className="max-h-28 max-w-[160px] object-cover rounded-lg"
                            loading="lazy"
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  <PromptActions
                    prompt={getDisplayUserPrompt(message.query)}
                    className="w-full bg-[#1b1b1e] border border-[#333338] text-[#f1f1f3] rounded-2xl p-3.5 sm:p-4 text-[13px] sm:text-[13.5px] font-normal leading-relaxed text-left whitespace-pre-wrap break-words shadow-sm hover:border-[#404048] transition-colors"
                    canEditPrompt={canEditPrompt}
                    isEditing={editingMessageIndex === index}
                    onEditChange={(isEditing) => {
                      setEditingMessageIndex(isEditing ? index : null);
                    }}
                    onSend={(newPrompt) => {
                      if (submitPrompt) {
                        submitPrompt(newPrompt);
                      } else {
                        handleSubmit(
                          { preventDefault: () => { } } as React.FormEvent,
                          newPrompt,
                        );
                      }
                    }}
                  />
                </div>
              )}

              {/* System Message - Generation Stopped */}
              {((message.isSystemMessage && message.systemMessage) ||
                message.stopped) && (
                  <div className="bg-[#161a22] border border-[#2b3548] rounded-[9px] px-3 py-2 text-[11.5px] flex items-center gap-2 text-left">
                    <Ban size={14} className="text-[#9ca3af] shrink-0" />
                    <span className="font-medium text-[#d1d5db]">
                      {message.isSystemMessage && message.systemMessage
                        ? message.systemMessage
                        : "Generation Stopped - Start a New Request to Continue"}
                    </span>
                  </div>
                )}

              {/* Retry button for failed messages */}
              {isLatest &&
                !message.code &&
                !message.image_url &&
                !message.explanation &&
                !message.isSystemMessage &&
                lastFailedInput &&
                !isServerBusy && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      className="px-3 py-1 rounded-full bg-[#252a35] text-white text-xs font-medium hover:bg-[#303746] transition-colors"
                      onClick={() => {
                        setGenerationError("");
                        setShowServerBusyAlert(false);
                        sendMessageToAssistant(
                          lastFailedThreadId,
                          lastFailedInput,
                          true,
                          index,
                          null,
                          false,
                        );
                      }}
                    >
                      Retry
                    </button>
                  </div>
                )}

              {/* Generating: Explanation in progress (NO strategy checklist task box) */}
              {isCurrentlyGenerating && !hasCompilationError && isExplain && !message.explanation && (
                <div className="bg-[#161a22] border border-[#232834] rounded-[10px] p-3 text-left flex items-center gap-2.5 text-[#9ca3af] text-[12px]">
                  <span className="w-3.5 h-3.5 rounded-full border-2 border-[#3d7bff] border-t-transparent animate-spin flex-shrink-0" />
                  <span>Explaining your Pine Script strategy...</span>
                </div>
              )}

              {/* Generating: "Building your strategy" Checklist Card + Live Code Streaming */}
              {isCurrentlyGenerating && !hasCompilationError && !isExplain && (
                <div
                  data-inline-progress="true"
                  className="bg-[#161a22] border border-[#232834] rounded-[11px] p-3 text-left"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-semibold text-white">
                      {generationStatus.phase === "refining"
                        ? "Refining Pine Script to fix compiler issues..."
                        : generationStatus.stage === "compiling"
                          ? "Compiling with TradingView v6..."
                          : "Building your strategy"}
                    </span>
                    <span className="text-[11px] font-mono text-[#7c828f]">
                      {Math.min(100, Math.max(0, Math.round(progressValue)))}%
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="w-full h-1 bg-[#222733] rounded-full overflow-hidden my-2">
                    <div
                      className="h-full bg-gradient-to-r from-[#6366f1] to-[#3d7bff] rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(100, Math.max(15, progressValue))}%`,
                      }}
                    />
                  </div>

                  {/* 6 Checklist Steps */}
                  <div className="space-y-2 mt-2.5">
                    {stepsList.map((step, sIdx) => {
                      const isDone = sIdx < activeStepIdx;
                      const isActive = sIdx === activeStepIdx;
                      const isExpandable = sIdx === 1 || sIdx === 3;
                      const isExpanded = getIsSubstepExpanded(
                        index,
                        sIdx,
                        true,
                        activeStepIdx,
                      );

                      return (
                        <div key={sIdx} className="space-y-1.5">
                          <div
                            onClick={
                              isExpandable
                                ? () =>
                                    toggleSubstep(
                                      index,
                                      sIdx,
                                      true,
                                      activeStepIdx,
                                    )
                                : undefined
                            }
                            className={`flex items-center justify-between gap-2 text-[11.5px] ${
                              isExpandable
                                ? "cursor-pointer select-none hover:bg-white/[0.04] px-1 -mx-1 py-0.5 rounded transition-colors group/substep"
                                : ""
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              {isDone ? (
                                <span className="w-3.5 h-3.5 rounded-full bg-[#3cd593] text-[#091c14] flex items-center justify-center flex-shrink-0 text-[9px] font-bold">
                                  &#10003;
                                </span>
                              ) : isActive ? (
                                <span className="w-3.5 h-3.5 rounded-full border-2 border-[#3d7bff] border-t-transparent animate-spin flex-shrink-0" />
                              ) : (
                                <span className="w-3.5 h-3.5 rounded-full border border-[#374151] flex-shrink-0" />
                              )}
                              <span
                                className={`truncate ${
                                  isActive
                                    ? "text-white font-semibold"
                                    : isDone
                                      ? "text-[#c9cdd4]"
                                      : "text-[#6b7280]"
                                } ${isExpandable ? "group-hover/substep:text-white" : ""}`}
                              >
                                {step.label}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 flex-shrink-0">
                              {step.meta && (
                                <span className="text-[10.5px] font-mono text-[#7c828f]">
                                  {step.meta}
                                </span>
                              )}
                              {isExpandable && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleSubstep(
                                      index,
                                      sIdx,
                                      true,
                                      activeStepIdx,
                                    );
                                  }}
                                  aria-label={
                                    isExpanded
                                      ? "Collapse subtasks"
                                      : "Expand subtasks"
                                  }
                                  title={
                                    isExpanded
                                      ? "Collapse subtasks"
                                      : "Expand subtasks"
                                  }
                                  className={`p-1 -mr-1 rounded hover:bg-white/10 text-[#7c828f] hover:text-white transition-colors flex items-center justify-center ${
                                    isExpanded
                                      ? "text-white bg-white/[0.08]"
                                      : ""
                                  }`}
                                >
                                  <ChevronDown
                                    size={14}
                                    className={`transition-transform duration-200 ${
                                      isExpanded ? "rotate-180 text-white" : ""
                                    }`}
                                  />
                                </button>
                              )}
                            </div>
                          </div>

                          <AnimatePresence initial={false}>
                            {isExpandable && isExpanded && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{
                                  duration: 0.28,
                                  ease: [0.04, 0.62, 0.23, 0.98],
                                }}
                                className="overflow-hidden"
                              >
                                <div className="mt-1 mb-2 ml-5 mr-0.5 rounded-[9px] bg-[#0c0e12]/80 border border-[#202532] p-2.5">
                                  {sIdx === 1
                                    ? renderStep2Details(
                                        message,
                                        true,
                                        activeStepIdx,
                                        step1CheckedCount,
                                      )
                                    : renderStep4Details(
                                        message,
                                        true,
                                        activeStepIdx,
                                        step3CheckedCount,
                                      )}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Server Busy / Available Alerts */}
              {isLatest &&
                !assistantLoading &&
                !hasCompilationError &&
                !message.code &&
                !message.image_url &&
                !message.explanation && (
                  <AnimatePresence mode="wait">
                    {showServerBusyAlert && (
                      <motion.div
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        className="bg-[#231d12] border border-[#4a3919] rounded-[9px] px-3 py-2 text-[#f5b851] text-xs text-left"
                      >
                        <span className="font-semibold">Server Busy:</span> High
                        demand, please try again soon.
                      </motion.div>
                    )}
                    {showServerAvailableAlert && (
                      <motion.div
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        className="bg-[#0f241c] border border-[#1c4736] rounded-[9px] px-3 py-2 text-[#3cd593] text-xs text-left"
                      >
                        <span className="font-semibold">Server Available:</span>{" "}
                        Ready for your request!
                      </motion.div>
                    )}
                  </AnimatePresence>
                )}

              {/* V3 · 10 Error Card (Image 4) */}
              {hasCompilationError && (
                <div className="rounded-[10px] border border-[#481c20] bg-[#201214] p-3 text-left">
                  <div className="text-[12px] font-semibold text-[#ef4444]">
                    We couldn&apos;t get this code to compile
                  </div>
                  <div className="text-[11px] text-[#9ca3af] mt-1 leading-snug">
                    Tried 3 times to fix the errors. Your saved versions weren&apos;t changed.
                  </div>
                </div>
              )}

              {/* V3 · 12 Zero Trades Partial Card (Image 5) */}
              {(message.overview?.total_trades === "0" || message.overview?.total_trades === "0 trades") && !hasCompilationError && (
                <div className="rounded-[10px] border border-[#4a3618] bg-[#211a10] p-3 text-left">
                  <div className="text-[12px] font-semibold text-[#f59e0b]">
                    Your code is ready, but the backtest made 0 trades
                  </div>
                  <div className="text-[11px] text-[#9ca3af] mt-1 leading-snug">
                    The code compiled with 0 errors, but the backtest found no trades.
                  </div>
                </div>
              )}

              {/* Clarification Poll Card */}
              {isPollCard && pollQuestion && pollOptions && (
                <ClarificationPollCard
                  question={pollQuestion}
                  options={pollOptions}
                  disabled={pollDisabled === true}
                  selectedOption={selectedPollOption}
                  onSelect={(option) => {
                    onPollOptionSelect?.(
                      option,
                      message.query || "",
                      activeChat?.threadId ?? null,
                    );
                  }}
                />
              )}

              {/* Pure Explanation / Consult Bubble */}
              {(isPureExplanation || (isExplain && Boolean(message.explanation))) && !message.stopped && !hasCompilationError && (
                <div className="bg-[#161a22] border border-[#232834] text-[#e5e7eb] rounded-[10px] p-3 text-[12px] leading-relaxed text-left">
                  <TypewriterText
                    text={message.explanation!}
                    isStreaming={message.isStreaming}
                    speed={15}
                    isNewMessage={false}
                  />
                </div>
              )}

              {/* Completed Strategy Output in Chat Column */}
              {!isCurrentlyGenerating &&
                !message.stopped &&
                !hasCompilationError &&
                !isPollCard &&
                !isPureExplanation &&
                !isExplain &&
                Boolean(message.code) && (
                  <div className="space-y-2.5 text-left group/resp">
                    {/* 1. Status row: "✓ Fixed and compiled · 4 steps" or "✓ Built, compiled and backtested · 6 steps" */}
                    {!isExplain && (
                      <div className="pt-0.5">
                        {(() => {
                          const isFixPrompt =
                            (message.query && /^(?:fix|repair|debug|correct)\b/i.test(message.query.trim())) ||
                            Boolean(message.compileError);
                          const statusSummaryText = isFixPrompt
                            ? "Fixed and compiled · 4 steps"
                            : "Built, compiled and backtested · 6 steps";
                          return (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedStepsByIndex((prev) => ({
                                  ...prev,
                                  [index]: !prev[index],
                                }))
                              }
                              className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white py-0.5 transition-colors text-left font-normal"
                            >
                              <span className="text-[#3cd593] font-bold">✓</span>
                              <span>{statusSummaryText}</span>
                              <span className="sr-only">Built, checked and tested &middot; 6 steps</span>
                            </button>
                          );
                        })()}

                        {expandedStepsByIndex[index] && (
                          <div className="mt-1.5 bg-[#161a22] border border-[#232834] rounded-[9px] p-2.5 space-y-2">
                            {stepsList.map((st, i) => {
                              const isExpandable = i === 1 || i === 3;
                              const isExpanded = getIsSubstepExpanded(
                                index,
                                i,
                                false,
                                6,
                              );

                              return (
                                <div key={i} className="space-y-1.5">
                                  <div
                                    onClick={
                                      isExpandable
                                        ? () =>
                                            toggleSubstep(
                                              index,
                                              i,
                                              false,
                                              6,
                                            )
                                        : undefined
                                    }
                                    className={`flex items-center justify-between text-[11px] ${
                                      isExpandable
                                        ? "cursor-pointer select-none hover:bg-white/[0.04] px-1 -mx-1 py-0.5 rounded transition-colors group/substep"
                                        : ""
                                    }`}
                                  >
                                    <div className="flex items-center gap-2 text-[#c9cdd4]">
                                      <span className="text-[#3cd593] font-bold">
                                        &#10003;
                                      </span>
                                      <span
                                        className={
                                          isExpandable
                                            ? "group-hover/substep:text-white transition-colors"
                                            : ""
                                        }
                                      >
                                        {st.label}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-1.5 flex-shrink-0">
                                      {st.meta && (
                                        <span className="font-mono text-[#7c828f] text-[10px]">
                                          {st.meta}
                                        </span>
                                      )}
                                      {isExpandable && (
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            toggleSubstep(
                                              index,
                                              i,
                                              false,
                                              6,
                                            );
                                          }}
                                          aria-label={
                                            isExpanded
                                              ? "Collapse subtasks"
                                              : "Expand subtasks"
                                          }
                                          title={
                                            isExpanded
                                              ? "Collapse subtasks"
                                              : "Expand subtasks"
                                          }
                                          className={`p-1 -mr-1 rounded hover:bg-white/10 text-[#7c828f] hover:text-white transition-colors flex items-center justify-center ${
                                            isExpanded
                                              ? "text-white bg-white/[0.08]"
                                              : ""
                                          }`}
                                        >
                                          <ChevronDown
                                            size={13}
                                            className={`transition-transform duration-200 ${
                                              isExpanded ? "rotate-180 text-white" : ""
                                            }`}
                                          />
                                        </button>
                                      )}
                                    </div>
                                  </div>

                                  <AnimatePresence initial={false}>
                                    {isExpandable && isExpanded && (
                                      <motion.div
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: "auto", opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }}
                                        transition={{
                                          duration: 0.28,
                                          ease: [0.04, 0.62, 0.23, 0.98],
                                        }}
                                        className="overflow-hidden"
                                      >
                                        <div className="mt-1 mb-2 ml-5 mr-0.5 rounded-[9px] bg-[#0c0e12]/80 border border-[#202532] p-2.5">
                                          {i === 1
                                            ? renderStep2Details(
                                                message,
                                                false,
                                                6,
                                                999,
                                              )
                                            : renderStep4Details(
                                                message,
                                                false,
                                                6,
                                                999,
                                              )}
                                        </div>
                                      </motion.div>
                                    )}
                                  </AnimatePresence>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}







                    {/* TradingView Preview Chart (Mobile only - on desktop it is in StrategyWorkspacePane) */}
                    {
                      message.image_url && (
                        <div
                          className="md:hidden rounded-[11px] overflow-hidden border border-[#232834] bg-[#111317] cursor-pointer"
                          onClick={() => setZoomedImage(message.image_url)}
                        >
                          <img
                            src={message.image_url}
                            alt="TradingView Chart"
                            className="w-full object-contain max-h-[300px]"
                          />
                          <div className="text-center text-[11px] text-[#7c828f] py-1 bg-[#161a22]">
                            Click to zoom chart
                          </div>
                        </div>
                      )
                    }

                    {/* Backtest Overview Metrics Summary (Mobile only - on desktop it is in StrategyWorkspacePane) */}
                    {
                      hasBacktestOverview(message) && message.overview && (() => {
                        let displayPnl = message.overview.total_pnl || "-";
                        if (displayPnl !== "-") {
                          const pnlMatch = displayPnl.match(/^([+-])?\$?([0-9,.]+)/);
                          if (pnlMatch) {
                            const isNeg = displayPnl.startsWith("-");
                            const rawNum = pnlMatch[2];
                            const cleanNum = rawNum.includes(",")
                              ? rawNum.replace(/,/g, "")
                              : (/\.\d{3}$/.test(rawNum) ? rawNum.replace(/\./g, "") : rawNum);
                            const num = parseFloat(cleanNum);
                            if (!isNaN(num)) {
                              displayPnl = `${isNeg ? "-" : "+"}$${Math.round(num).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
                            }
                          }
                        }

                        let displayWinRate = message.overview.win_rate || "-";
                        if (displayWinRate !== "-") {
                          const num = parseFloat(displayWinRate.replace("%", ""));
                          if (!isNaN(num)) displayWinRate = Number.isInteger(num) ? `${num}%` : `${num.toFixed(2)}%`;
                        }

                        let displayDip = message.overview.max_drawdown_pct || message.overview.max_drawdown_value || "-";
                        if (displayDip !== "-" && displayDip.includes("%")) {
                          const num = parseFloat(displayDip.replace("%", ""));
                          if (!isNaN(num)) displayDip = `-${Math.abs(num).toFixed(2)}%`;
                        }

                        return (
                          <div className="md:hidden grid grid-cols-2 sm:grid-cols-4 gap-2">
                            <div className="bg-[#161a22] border border-[#232834] rounded-[9px] p-2.5 text-left">
                              <div className="text-[10px] uppercase font-mono text-[#7c828f]">
                                Total Profit
                              </div>
                              <div
                                className={`text-[13px] font-mono font-semibold mt-0.5 ${displayPnl.startsWith("-")
                                  ? "text-[#ef4444]"
                                  : "text-[#3cd593]"
                                  }`}
                              >
                                {displayPnl}
                              </div>
                            </div>

                            <div className="bg-[#161a22] border border-[#232834] rounded-[9px] p-2.5 text-left">
                              <div className="text-[10px] uppercase font-mono text-[#7c828f]">
                                Win Rate
                              </div>
                              <div className="text-[13px] font-mono font-semibold text-white mt-0.5">
                                {displayWinRate}
                              </div>
                            </div>

                            <div className="bg-[#161a22] border border-[#232834] rounded-[9px] p-2.5 text-left">
                              <div className="text-[10px] uppercase font-mono text-[#7c828f]">
                                Worst Dip
                              </div>
                              <div className="text-[13px] font-mono font-semibold text-[#ef4444] mt-0.5">
                                {displayDip}
                              </div>
                            </div>

                            <div className="bg-[#161a22] border border-[#232834] rounded-[9px] p-2.5 text-left">
                              <div className="text-[10px] uppercase font-mono text-[#7c828f]">
                                Total Trades
                              </div>
                              <div className="text-[13px] font-mono font-semibold text-white mt-0.5">
                                {message.overview.total_trades || "-"}
                              </div>
                            </div>
                          </div>
                        );
                      })()
                    }

                    {/* 2. Explanation / Bullets */}
                    {message.explanation && (() => {
                      const cleanExp = message.explanation
                        .replace(/```(?:pine|pinescript)?[\s\S]*?```/gi, "")
                        .replace(/(?:^|\n)\s*\/\/\s*@version\s*=\s*\d+[\s\S]*/gi, "")
                        .replace(/(?:^|\n)\s*(?:strategy|indicator)\s*\([^)]*\)[\s\S]*/gi, "")
                        .replace(/(?:^|\n)\s*pine\s*\/\/\s*@version[\s\S]*/gi, "")
                        .trim();

                      if (!cleanExp || cleanExp.toLowerCase() === "pine") return null;

                      const lines = cleanExp.split("\n").map((l) => l.trim()).filter(Boolean);
                      const bulletLines = lines.filter((l) => /^[-*•]\s+/.test(l));
                      const regularLines = lines.filter((l) => !/^[-*•]\s+/.test(l));

                      if (bulletLines.length > 0) {
                        return (
                          <div className="space-y-1.5 py-0.5 text-left">
                            {regularLines.map((line, rIdx) => (
                              <p key={rIdx} className="text-[13px] text-zinc-200 leading-relaxed font-normal">
                                {line}
                              </p>
                            ))}
                            <div className="space-y-1">
                              {bulletLines.map((bLine, bIdx) => (
                                <div key={bIdx} className="flex items-start gap-2 text-[13px] text-zinc-200 leading-snug">
                                  <span className="text-zinc-400 select-none text-[13px]">•</span>
                                  <span>{bLine.replace(/^[-*•]\s+/, "")}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div className="text-[13px] text-zinc-200 leading-relaxed font-normal py-0.5 text-left">
                          {cleanExp}
                        </div>
                      );
                    })()}

                    {/* 3. Version Card (v1, v2, v3...) matching image */}
                    {showVersionPill && (
                      <div className="bg-[#151518] border border-[#28282c] rounded-xl px-3.5 py-2.5 my-2 flex items-center justify-between gap-3 text-left transition-colors">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-[#172338] border border-[#25426e] flex items-center justify-center shrink-0">
                            <span className="text-[#60a5fa] font-mono font-semibold text-xs">
                              v{versionNum}
                            </span>
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="text-[13px] font-medium text-zinc-100 truncate">
                              {versionLabel}
                            </span>
                            <div className="text-xs text-zinc-400 flex items-center gap-1.5">
                              <span>{codeLinesCount} lines</span>
                              {pnlData && (
                                <>
                                  <span className="text-zinc-600">·</span>
                                  <span
                                    className={
                                      pnlData.isPositive
                                        ? "text-[#3cd593] font-medium"
                                        : pnlData.isNegative
                                          ? "text-[#f87171] font-medium"
                                          : "text-zinc-400"
                                    }
                                  >
                                    {pnlData.text}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2.5 flex-shrink-0">
                          {isCopied ? (
                            <span className="text-xs font-semibold text-[#3cd593]">
                              Copied!
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={async (e) => {
                                e.stopPropagation();
                                const codeToCopy = stripCompiledStatusBanner(message.code || "");
                                if (codeToCopy) {
                                  await copyToClipboard(codeToCopy);
                                  setLocalCopiedIndex(index);
                                  if (setCopiedIndex) setCopiedIndex(index);
                                  setTimeout(() => {
                                    setLocalCopiedIndex(null);
                                    if (setCopiedIndex) setCopiedIndex(null);
                                  }, 1500);
                                }
                              }}
                              className="text-xs font-medium text-zinc-400 hover:text-white flex items-center gap-1 transition-colors p-1"
                              title="Copy code"
                            >
                              <FiCopy className="w-3.5 h-3.5 text-zinc-400 hover:text-white" />
                              <span className="text-xs">Copy</span>
                            </button>
                          )}
                          {selectedMessageIndex === index ? (
                            <span className="text-xs font-semibold text-[#60a5fa]">
                              Viewing
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                onSelectMessageIndex?.(index);
                                onViewCode?.(index);
                              }}
                              className="text-xs font-medium text-zinc-400 hover:text-white transition-colors"
                            >
                              View
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {/* 4. Follow-up Assistant Message (Latest only) */}
                    {
                      isLatest && (
                        <div className="text-[13px] text-zinc-200 font-normal leading-relaxed pt-1 text-left break-words">
                          {(() => {
                            const codeMessages = (activeChat?.messages || []).filter(
                              (m) => m?.code && String(m.code).trim().length > 0,
                            );
                            const msgVersionNum =
                              codeMessages.indexOf(message) >= 0
                                ? codeMessages.indexOf(message) + 1
                                : Math.max(1, codeMessages.length);
                            return (
                              <span>
                                {getCleanAssistantMessage(
                                  message.explanation,
                                  Boolean(message.code),
                                  message.overview,
                                  msgVersionNum,
                                  message.query,
                                )}
                              </span>
                            );
                          })()}
                        </div>
                      )
                    }

                    {/* 5. Suggestion Chips (Latest only) */}
                    {
                      isLatest && (
                        <div className="flex flex-wrap gap-2 pt-1.5">
                          {suggestionChips.map((chip) => (
                            <button
                              key={chip}
                              type="button"
                              onClick={() => {
                                if (submitPrompt) {
                                  submitPrompt(chip);
                                } else {
                                  handleSubmit(
                                    { preventDefault: () => { } } as React.FormEvent,
                                    chip,
                                  );
                                }
                              }}
                              className="px-3.5 py-1.5 rounded-full bg-[#18181b] hover:bg-[#27272a] border border-[#2e2e32] hover:border-[#3f3f46] text-xs text-zinc-300 hover:text-white transition-colors font-medium"
                            >
                              {chip}
                            </button>
                          ))}
                        </div>
                      )
                    }

                    {/* 6. Response Actions (Thumbs Up / Down / Retry with timestamp) */}
                    {
                      isLatest && (
                        <div className="pt-0.5 relative z-30 hover:z-[9999]">
                          <ResponseActions
                            isGenerationComplete={!isCurrentlyGenerating}
                            isGenerating={isCurrentlyGenerating}
                            timestamp={message.timestamp}
                            initialFeedback={
                              feedbackMap[
                              message.message_id || message.timestamp
                              ] || null
                            }
                            onRetry={() => {
                              if (submitPrompt) {
                                submitPrompt(message.query, false, true);
                              } else {
                                handleSubmit(
                                  { preventDefault: () => { } } as React.FormEvent,
                                  message.query,
                                  false,
                                  true,
                                );
                              }
                            }}
                            onThumbsUp={() => handleFeedback("up", message, index)}
                            onThumbsDown={() =>
                              handleFeedback("down", message, index)
                            }
                          />
                        </div>
                      )
                    }
                  </div>
                )
              }
            </div >
          );
        })}

      <div ref={messagesEndRef} />

      {
        selectedUserImage && (
          <ImageZoomModal
            src={selectedUserImage.src}
            alt={selectedUserImage.alt}
            onClose={() => setSelectedUserImage(null)}
          />
        )
      }
    </div >
  );
};

export const ChatMessages = React.memo(ChatMessagesComponent);
