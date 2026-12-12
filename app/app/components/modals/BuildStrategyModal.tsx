"use client";
import React, { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiX, FiChevronDown, FiCopy, FiCheck } from "react-icons/fi";
import { Sliders, Sparkles } from "lucide-react";

interface BuildStrategyModalProps {
  onClose: () => void;
  onGenerate: (prompt: string, shouldAutoSubmit?: boolean) => void;
  aiCodeGenLimitReached?: boolean;
  setShowGenerationLimitModal?: (show: boolean) => void;
}

interface IndicatorBlock {
  id: number;
  name: string;
  length: string;
  color: string;
}

interface RuleCondition {
  id: number;
  left: string;
  operator: string;
  right: string;
  isNumericRight?: boolean;
}

const DOT_COLORS = ["#3d7bff", "#f5b851", "#3cd593", "#b584d8", "#f87171"];

const OPERATORS = [
  "crosses above",
  "crosses below",
  "is above",
  "is below",
  "equals",
];

const AVAILABLE_INDICATORS = [
  { short: "EMA", label: "Exponential Moving Average (EMA)", defaultLen: "20" },
  { short: "SMA", label: "Moving Average (SMA)", defaultLen: "50" },
  { short: "RSI", label: "Relative Strength Index (RSI)", defaultLen: "14" },
  { short: "MACD", label: "MACD", defaultLen: "12" },
  { short: "BB", label: "Bollinger Bands", defaultLen: "20" },
  { short: "ATR", label: "ATR (Average True Range)", defaultLen: "14" },
  { short: "VWAP", label: "Volume Weighted Average Price (VWAP)", defaultLen: "14" },
  { short: "Stoch", label: "Stochastic Oscillator", defaultLen: "14" },
  { short: "Supertrend", label: "Supertrend", defaultLen: "10" },
  { short: "ADX", label: "ADX (Average Directional Index)", defaultLen: "14" },
  { short: "CCI", label: "CCI (Commodity Channel Index)", defaultLen: "20" },
  { short: "WMA", label: "Weighted Moving Average (WMA)", defaultLen: "20" },
  { short: "HMA", label: "Hull Moving Average (HMA)", defaultLen: "20" },
];

function formatConditionOperand(op: string): string {
  const trimmed = op.trim();
  const emaMatch = trimmed.match(/^(EMA|SMA|WMA|HMA)\s+(\d+)$/i);
  if (emaMatch) {
    return `the ${emaMatch[2]} ${emaMatch[1].toUpperCase()}`;
  }
  const rsiMatch = trimmed.match(/^RSI\s+(\d+)$/i);
  if (rsiMatch) {
    return `RSI(${rsiMatch[1]})`;
  }
  return trimmed;
}

export const BuildStrategyModal = ({
  onClose,
  onGenerate,
  aiCodeGenLimitReached = false,
  setShowGenerationLimitModal,
}: BuildStrategyModalProps) => {
  const [indicators, setIndicators] = useState<IndicatorBlock[]>([
    { id: 1, name: "EMA", length: "9", color: "#3d7bff" },
    { id: 2, name: "EMA", length: "21", color: "#f5b851" },
    { id: 3, name: "RSI", length: "14", color: "#3cd593" },
  ]);

  const [buyConditions, setBuyConditions] = useState<RuleCondition[]>([
    {
      id: 101,
      left: "EMA 9",
      operator: "crosses above",
      right: "EMA 21",
      isNumericRight: false,
    },
    {
      id: 102,
      left: "RSI 14",
      operator: "is above",
      right: "50",
      isNumericRight: true,
    },
  ]);

  const [sellConditions, setSellConditions] = useState<RuleCondition[]>([
    {
      id: 201,
      left: "EMA 9",
      operator: "crosses below",
      right: "EMA 21",
      isNumericRight: false,
    },
  ]);

  const [stopLossPct, setStopLossPct] = useState("2");
  const [takeProfitPct, setTakeProfitPct] = useState("");
  const [accountSizePct, setAccountSizePct] = useState("10");

  const [includeRealisticCosts, setIncludeRealisticCosts] = useState(true);
  const [showSignalsOnChart, setShowSignalsOnChart] = useState(true);
  const [addBuySellAlerts, setAddBuySellAlerts] = useState(false);

  const [showIndicatorDropdown, setShowIndicatorDropdown] = useState(false);
  const [indicatorSearchTerm, setIndicatorSearchTerm] = useState("");

  const operandOptions = useMemo(() => {
    const fromInds = indicators.map(
      (ind) => `${ind.name} ${ind.length}`.trim(),
    );
    const base = ["Price (Close)", "EMA 9", "EMA 21", "RSI 14", "SMA 50", "VWAP"];
    return Array.from(new Set([...fromInds, ...base]));
  }, [indicators]);

  const builtPrompt = useMemo(() => {
    const parts: string[] = ["Create a Pine Script v6 strategy."];

    if (buyConditions.length > 0) {
      const buyClauses = buyConditions.map(
        (c) =>
          `${formatConditionOperand(c.left)} ${c.operator} ${formatConditionOperand(c.right)}`,
      );
      parts.push(`Buy when ${buyClauses.join(" and ")}.`);
    }

    if (sellConditions.length > 0) {
      const sellClauses = sellConditions.map(
        (c) =>
          `${formatConditionOperand(c.left)} ${c.operator} ${formatConditionOperand(c.right)}`,
      );
      parts.push(`Sell when ${sellClauses.join(" and ")}.`);
    }

    const riskClauses: string[] = [];
    if (stopLossPct.trim()) {
      riskClauses.push(`a ${stopLossPct.trim()}% stop loss`);
    }
    if (takeProfitPct.trim() && takeProfitPct.trim().toLowerCase() !== "none") {
      riskClauses.push(`a ${takeProfitPct.trim()}% take profit`);
    }
    if (accountSizePct.trim()) {
      riskClauses.push(`${accountSizePct.trim()}% of the account per trade`);
    }
    if (riskClauses.length > 0) {
      parts.push(`Use ${riskClauses.join(" and ")}.`);
    }

    if (includeRealisticCosts) {
      parts.push("Include 0.1% commission and 1 tick slippage.");
    }
    if (showSignalsOnChart) {
      parts.push("Show buy and sell signals on the chart.");
    }
    if (addBuySellAlerts) {
      parts.push("Add buy and sell alerts.");
    }

    return parts.join(" ");
  }, [
    buyConditions,
    sellConditions,
    stopLossPct,
    takeProfitPct,
    accountSizePct,
    includeRealisticCosts,
    showSignalsOnChart,
    addBuySellAlerts,
  ]);

  const [editablePrompt, setEditablePrompt] = useState(builtPrompt);

  useEffect(() => {
    setEditablePrompt(builtPrompt);
  }, [builtPrompt]);

  const addIndicator = (shortName: string, defaultLen: string) => {
    const nextColor = DOT_COLORS[indicators.length % DOT_COLORS.length];
    setIndicators((prev) => [
      ...prev,
      {
        id: Date.now(),
        name: shortName,
        length: defaultLen,
        color: nextColor,
      },
    ]);
    setShowIndicatorDropdown(false);
    setIndicatorSearchTerm("");
  };

  const updateIndicatorLength = (id: number, newLen: string) => {
    setIndicators((prev) =>
      prev.map((ind) => (ind.id === id ? { ...ind, length: newLen } : ind)),
    );
  };

  const removeIndicator = (id: number) => {
    setIndicators((prev) => prev.filter((ind) => ind.id !== id));
  };

  const addBuyCondition = () => {
    const defaultLeft = operandOptions[0] || "EMA 9";
    setBuyConditions((prev) => [
      ...prev,
      {
        id: Date.now(),
        left: defaultLeft,
        operator: "is above",
        right: "50",
        isNumericRight: true,
      },
    ]);
  };

  const updateCondition = (
    type: "buy" | "sell",
    id: number,
    field: keyof RuleCondition,
    value: string,
  ) => {
    const updater = (list: RuleCondition[]) =>
      list.map((item) => {
        if (item.id !== id) return item;
        const updated = { ...item, [field]: value };
        if (field === "operator") {
          updated.isNumericRight =
            value === "is above" || value === "is below" || value === "equals";
        }
        return updated;
      });
    if (type === "buy") {
      setBuyConditions(updater);
    } else {
      setSellConditions(updater);
    }
  };

  const removeBuyCondition = (id: number) => {
    if (buyConditions.length <= 1) return;
    setBuyConditions((prev) => prev.filter((c) => c.id !== id));
  };

  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    const textToCopy = editablePrompt.trim() || builtPrompt;
    if (!textToCopy) return;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleAction = (shouldAutoSubmit: boolean) => {
    if (aiCodeGenLimitReached && setShowGenerationLimitModal) {
      setShowGenerationLimitModal(true);
      return;
    }
    const finalPrompt = editablePrompt.trim() || builtPrompt;
    onGenerate(finalPrompt, shouldAutoSubmit);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 min-h-[100dvh] z-[100100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
      data-modal="true"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 8 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
        className="bg-[#0f1219] border border-[#222836] rounded-[18px] text-white relative w-full max-w-[880px] overflow-hidden shadow-2xl shadow-black/80 flex flex-col my-auto max-h-[92dvh]"
        onClick={(e) => {
          e.stopPropagation();
          if (showIndicatorDropdown) setShowIndicatorDropdown(false);
        }}
        role="dialog"
        aria-modal="true"
      >
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-[#1f2533] bg-[#0c0f15]/50 flex items-center justify-between text-left flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 text-[#60a5fa] flex items-center justify-center flex-shrink-0">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-[15px] font-bold text-white tracking-tight leading-snug">
                  Prompt Builder
                </h2>
                <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-[#182133] border border-[#26354f] text-[#7ab0ff]">
                  v6 Strategy
                </span>
              </div>
              <p className="text-[11.5px] text-[#8e95a2] mt-0.5">
                Pick your indicators and trading rules. We turn them into a clear prompt you can edit.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close prompt builder"
            className="w-7 h-7 rounded-[7px] bg-[#161a24] hover:bg-[#202634] border border-[#252c3c] text-[#9ca3af] hover:text-white flex items-center justify-center transition-colors flex-shrink-0"
          >
            <FiX className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Two-Column Body */}
        <div className="grid grid-cols-1 md:grid-cols-[1fr_310px] min-h-0 flex-1 overflow-hidden">
          {/* Left Column: Rules Builder */}
          <div className="p-5 sm:p-6 space-y-5 border-b md:border-b-0 md:border-r border-[#1f2533] text-left overflow-y-auto overscroll-contain bg-[#0f1219]">
            {/* 1 · INDICATORS */}
            <div>
              <div className="flex items-center gap-2 text-[10.5px] font-mono uppercase tracking-[0.08em] text-[#7c828f] mb-2.5">
                <span className="w-4 h-4 rounded-full bg-[#182030] border border-[#26334a] text-[#7ab0ff] text-[9.5px] flex items-center justify-center font-bold">
                  1
                </span>
                <span>Indicators</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {indicators.map((ind) => (
                  <div
                    key={ind.id}
                    className="inline-flex items-center gap-2 bg-[#141822] border border-[#242b3b] hover:border-[#2d374a] rounded-[8px] px-2.5 py-1 text-[11.5px] transition-colors"
                  >
                    <span
                      className="w-2 h-2 rounded-full flex-shrink-0"
                      style={{ backgroundColor: ind.color }}
                    />
                    <span className="font-semibold text-white">{ind.name}</span>
                    <span className="text-[#7c828f] text-[11px]">len</span>
                    <input
                      type="text"
                      value={ind.length}
                      onChange={(e) =>
                        updateIndicatorLength(ind.id, e.target.value)
                      }
                      className="w-8 bg-[#0c0f15] border border-[#242b3b] focus:border-[#3b82f6] rounded-[5px] px-1 py-0.5 text-center text-white font-mono text-[11px] outline-none transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => removeIndicator(ind.id)}
                      className="text-[#6b7280] hover:text-red-400 ml-0.5 transition-colors p-0.5"
                      aria-label={`Remove ${ind.name}`}
                    >
                      <FiX className="w-3 h-3" />
                    </button>
                  </div>
                ))}

                {/* + Add indicator */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowIndicatorDropdown((prev) => !prev);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-dashed border-[#2d3a54] bg-[#121620] hover:border-[#3b82f6] text-[#60a5fa] text-[11.5px] font-medium transition-colors"
                  >
                    <span>+ Add indicator</span>
                  </button>

                  <AnimatePresence>
                    {showIndicatorDropdown && (
                      <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.15 }}
                        onClick={(e) => e.stopPropagation()}
                        className="absolute top-full left-0 mt-1.5 w-64 rounded-[10px] bg-[#141822] border border-[#262f40] shadow-2xl z-30 overflow-hidden"
                      >
                        <div className="p-2 border-b border-[#202736]">
                          <input
                            type="text"
                            placeholder="Search indicators..."
                            value={indicatorSearchTerm}
                            onChange={(e) =>
                              setIndicatorSearchTerm(e.target.value)
                            }
                            className="w-full bg-[#0c0f15] border border-[#242b3b] rounded-[6px] px-2.5 py-1.5 text-[11.5px] text-white placeholder-[#6b7280] outline-none focus:border-[#3b82f6]"
                            autoFocus
                          />
                        </div>
                        <div className="max-h-48 overflow-y-auto py-1">
                          {AVAILABLE_INDICATORS.filter((item) =>
                            item.label
                              .toLowerCase()
                              .includes(indicatorSearchTerm.toLowerCase()),
                          ).map((item) => (
                            <button
                              key={item.short}
                              type="button"
                              onClick={() =>
                                addIndicator(item.short, item.defaultLen)
                              }
                              className="w-full text-left px-3 py-1.5 text-[11.5px] text-[#e5e7eb] hover:bg-[#1c2230] hover:text-white transition-colors flex items-center justify-between"
                            >
                              <span>{item.label}</span>
                              <span className="text-[10px] font-mono text-[#7c828f]">
                                {item.defaultLen}
                              </span>
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>

            {/* 2 · BUY WHEN (ALL TRUE) */}
            <div>
              <div className="flex items-center gap-2 text-[10.5px] font-mono uppercase tracking-[0.08em] text-[#7c828f] mb-2.5">
                <span className="w-4 h-4 rounded-full bg-[#182030] border border-[#26334a] text-[#7ab0ff] text-[9.5px] flex items-center justify-center font-bold">
                  2
                </span>
                <span>Buy When (All Conditions Met)</span>
              </div>
              <div className="space-y-2">
                {buyConditions.map((cond, idx) => (
                  <div
                    key={cond.id}
                    className="flex flex-wrap items-center gap-1.5"
                  >
                    {idx > 0 && (
                      <span className="text-[10px] font-mono uppercase text-[#7c828f] mr-1">
                        AND
                      </span>
                    )}

                    {/* Left Operand Select */}
                    <div className="relative">
                      <select
                        value={cond.left}
                        onChange={(e) =>
                          updateCondition(
                            "buy",
                            cond.id,
                            "left",
                            e.target.value,
                          )
                        }
                        className="appearance-none bg-[#10131b] border border-[#242b3b] hover:border-[#333d52] focus:border-[#3b82f6] rounded-[7px] pl-2.5 pr-6 py-1.5 text-[11.5px] font-medium text-white outline-none cursor-pointer transition-colors"
                      >
                        {operandOptions.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                      <FiChevronDown className="w-3 h-3 text-[#7c828f] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>

                    {/* Operator Select */}
                    <div className="relative">
                      <select
                        value={cond.operator}
                        onChange={(e) =>
                          updateCondition(
                            "buy",
                            cond.id,
                            "operator",
                            e.target.value,
                          )
                        }
                        className="appearance-none bg-[#141822] border border-[#242b3b] hover:border-[#333d52] focus:border-[#3b82f6] rounded-[7px] pl-2.5 pr-6 py-1.5 text-[11.5px] font-medium text-[#60a5fa] outline-none cursor-pointer transition-colors"
                      >
                        {OPERATORS.map((op) => (
                          <option key={op} value={op}>
                            {op}
                          </option>
                        ))}
                      </select>
                      <FiChevronDown className="w-3 h-3 text-[#7c828f] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>

                    {/* Right Operand (Select or Numeric Input) */}
                    {cond.isNumericRight ||
                    /^\d+(\.\d+)?$/.test(cond.right.trim()) ? (
                      <input
                        type="text"
                        value={cond.right}
                        onChange={(e) =>
                          updateCondition(
                            "buy",
                            cond.id,
                            "right",
                            e.target.value,
                          )
                        }
                        className="w-14 bg-[#10131b] border border-[#242b3b] focus:border-[#3b82f6] rounded-[7px] px-2 py-1.5 text-center text-[11.5px] font-medium text-white outline-none transition-colors"
                      />
                    ) : (
                      <div className="relative">
                        <select
                          value={cond.right}
                          onChange={(e) =>
                            updateCondition(
                              "buy",
                              cond.id,
                              "right",
                              e.target.value,
                            )
                          }
                          className="appearance-none bg-[#10131b] border border-[#242b3b] hover:border-[#333d52] focus:border-[#3b82f6] rounded-[7px] pl-2.5 pr-6 py-1.5 text-[11.5px] font-medium text-white outline-none cursor-pointer transition-colors"
                        >
                          {operandOptions.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                        <FiChevronDown className="w-3 h-3 text-[#7c828f] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    )}

                    {buyConditions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeBuyCondition(cond.id)}
                        className="text-[#6b7280] hover:text-red-400 text-xs px-1.5 py-1 transition-colors"
                        title="Remove condition"
                      >
                        <FiX className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={addBuyCondition}
                className="mt-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-[7px] border border-dashed border-[#2d3a54] bg-[#121620] hover:border-[#3d7bff] text-[#6094ff] text-[11.5px] font-medium transition-colors"
              >
                + Add condition
              </button>
            </div>

            {/* 3 · SELL WHEN */}
            <div>
              <div className="flex items-center gap-2 text-[10.5px] font-mono uppercase tracking-[0.08em] text-[#7c828f] mb-2.5">
                <span className="w-4 h-4 rounded-full bg-[#182030] border border-[#26334a] text-[#7ab0ff] text-[9.5px] flex items-center justify-center font-bold">
                  3
                </span>
                <span>Sell When (Exit Rules)</span>
              </div>
              <div className="space-y-2">
                {sellConditions.map((cond) => (
                  <div
                    key={cond.id}
                    className="flex flex-wrap items-center gap-1.5"
                  >
                    <div className="relative">
                      <select
                        value={cond.left}
                        onChange={(e) =>
                          updateCondition(
                            "sell",
                            cond.id,
                            "left",
                            e.target.value,
                          )
                        }
                        className="appearance-none bg-[#10131b] border border-[#242b3b] hover:border-[#333d52] focus:border-[#3b82f6] rounded-[7px] pl-2.5 pr-6 py-1.5 text-[11.5px] font-medium text-white outline-none cursor-pointer transition-colors"
                      >
                        {operandOptions.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                      <FiChevronDown className="w-3 h-3 text-[#7c828f] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>

                    <div className="relative">
                      <select
                        value={cond.operator}
                        onChange={(e) =>
                          updateCondition(
                            "sell",
                            cond.id,
                            "operator",
                            e.target.value,
                          )
                        }
                        className="appearance-none bg-[#141822] border border-[#242b3b] hover:border-[#333d52] focus:border-[#3b82f6] rounded-[7px] pl-2.5 pr-6 py-1.5 text-[11.5px] font-medium text-amber-400 outline-none cursor-pointer transition-colors"
                      >
                        {OPERATORS.map((op) => (
                          <option key={op} value={op}>
                            {op}
                          </option>
                        ))}
                      </select>
                      <FiChevronDown className="w-3 h-3 text-[#7c828f] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>

                    <div className="relative">
                      <select
                        value={cond.right}
                        onChange={(e) =>
                          updateCondition(
                            "sell",
                            cond.id,
                            "right",
                            e.target.value,
                          )
                        }
                        className="appearance-none bg-[#10131b] border border-[#242b3b] hover:border-[#333d52] focus:border-[#3b82f6] rounded-[7px] pl-2.5 pr-6 py-1.5 text-[11.5px] font-medium text-white outline-none cursor-pointer transition-colors"
                      >
                        {operandOptions.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                      <FiChevronDown className="w-3 h-3 text-[#7c828f] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 4 · RISK */}
            <div>
              <div className="flex items-center gap-2 text-[10.5px] font-mono uppercase tracking-[0.08em] text-[#7c828f] mb-2.5">
                <span className="w-4 h-4 rounded-full bg-[#182030] border border-[#26334a] text-[#7ab0ff] text-[9.5px] flex items-center justify-center font-bold">
                  4
                </span>
                <span>Risk Management</span>
              </div>
              <div className="grid grid-cols-3 gap-2.5 bg-[#141822] border border-[#202634] rounded-[10px] p-3">
                <div>
                  <label className="block text-[10.5px] text-[#8e95a2] mb-1">
                    Stop loss %
                  </label>
                  <input
                    type="text"
                    value={stopLossPct}
                    onChange={(e) => setStopLossPct(e.target.value)}
                    placeholder="none"
                    className="w-full bg-[#0c0f15] border border-[#242b3b] focus:border-[#3b82f6] rounded-[7px] px-2.5 py-1.5 text-[11.5px] text-white placeholder-[#5a6275] outline-none transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] text-[#8e95a2] mb-1">
                    Take profit %
                  </label>
                  <input
                    type="text"
                    value={takeProfitPct}
                    onChange={(e) => setTakeProfitPct(e.target.value)}
                    placeholder="none"
                    className="w-full bg-[#0c0f15] border border-[#242b3b] focus:border-[#3b82f6] rounded-[7px] px-2.5 py-1.5 text-[11.5px] text-white placeholder-[#5a6275] outline-none transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] text-[#8e95a2] mb-1">
                    Size (% account)
                  </label>
                  <input
                    type="text"
                    value={accountSizePct}
                    onChange={(e) => setAccountSizePct(e.target.value)}
                    placeholder="10"
                    className="w-full bg-[#0c0f15] border border-[#242b3b] focus:border-[#3b82f6] rounded-[7px] px-2.5 py-1.5 text-[11.5px] text-white placeholder-[#5a6275] outline-none transition-colors"
                  />
                </div>
              </div>
            </div>

            {/* 5 · OPTIONS */}
            <div>
              <div className="flex items-center gap-2 text-[10.5px] font-mono uppercase tracking-[0.08em] text-[#7c828f] mb-2.5">
                <span className="w-4 h-4 rounded-full bg-[#182030] border border-[#26334a] text-[#7ab0ff] text-[9.5px] flex items-center justify-center font-bold">
                  5
                </span>
                <span>Strategy Options</span>
              </div>
              <div className="space-y-2.5">
                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={includeRealisticCosts}
                    onChange={(e) => setIncludeRealisticCosts(e.target.checked)}
                    className="sr-only"
                  />
                  <span
                    className={`w-4 h-4 rounded-[4px] flex items-center justify-center border transition-colors ${
                      includeRealisticCosts
                        ? "bg-[#2563eb] border-[#2563eb] text-white"
                        : "bg-[#0c0f15] border-[#2d3648] hover:border-[#3d4960]"
                    }`}
                  >
                    {includeRealisticCosts && (
                      <svg
                        className="w-2.5 h-2.5"
                        viewBox="0 0 12 10"
                        fill="none"
                      >
                        <path
                          d="M1.5 5.2L4.3 8L10.5 1.8"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                  </span>
                  <span className="text-[11.5px] text-[#c4c9d4]">
                    Include realistic trading costs (0.1% commission, 1 tick slippage)
                  </span>
                </label>

                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={showSignalsOnChart}
                    onChange={(e) => setShowSignalsOnChart(e.target.checked)}
                    className="sr-only"
                  />
                  <span
                    className={`w-4 h-4 rounded-[4px] flex items-center justify-center border transition-colors ${
                      showSignalsOnChart
                        ? "bg-[#2563eb] border-[#2563eb] text-white"
                        : "bg-[#0c0f15] border-[#2d3648] hover:border-[#3d4960]"
                    }`}
                  >
                    {showSignalsOnChart && (
                      <svg
                        className="w-2.5 h-2.5"
                        viewBox="0 0 12 10"
                        fill="none"
                      >
                        <path
                          d="M1.5 5.2L4.3 8L10.5 1.8"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                  </span>
                  <span className="text-[11.5px] text-[#c4c9d4]">
                    Show buy and sell signals on the chart
                  </span>
                </label>

                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={addBuySellAlerts}
                    onChange={(e) => setAddBuySellAlerts(e.target.checked)}
                    className="sr-only"
                  />
                  <span
                    className={`w-4 h-4 rounded-[4px] flex items-center justify-center border transition-colors ${
                      addBuySellAlerts
                        ? "bg-[#2563eb] border-[#2563eb] text-white"
                        : "bg-[#0c0f15] border-[#2d3648] hover:border-[#3d4960]"
                    }`}
                  >
                    {addBuySellAlerts && (
                      <svg
                        className="w-2.5 h-2.5"
                        viewBox="0 0 12 10"
                        fill="none"
                      >
                        <path
                          d="M1.5 5.2L4.3 8L10.5 1.8"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                  </span>
                  <span className="text-[11.5px] text-[#c4c9d4]">
                    Add buy and sell alerts
                  </span>
                </label>
              </div>
            </div>
          </div>

          {/* Right Column: Editable Prompt + Action Buttons */}
          <div className="p-5 bg-[#0c0f15] flex flex-col justify-between text-left overflow-hidden flex-shrink-0">
            <div className="flex flex-col flex-1 min-h-0">
              <div className="flex items-center justify-between mb-2">
                <div className="text-[10.5px] font-mono uppercase tracking-[0.08em] text-[#7c828f]">
                  YOUR PROMPT (EDITABLE)
                </div>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 text-[11px] text-[#8e95a2] hover:text-white transition-colors"
                >
                  {copied ? (
                    <>
                      <FiCheck className="w-3 h-3 text-emerald-400" />
                      <span className="text-emerald-400">Copied</span>
                    </>
                  ) : (
                    <>
                      <FiCopy className="w-3 h-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <textarea
                value={editablePrompt}
                onChange={(e) => setEditablePrompt(e.target.value)}
                className="w-full flex-1 min-h-[220px] bg-[#10131b] border border-[#222836] focus:border-[#3b82f6] rounded-[10px] p-3 text-[11.5px] leading-[1.65] text-[#e5e7eb] resize-none outline-none font-mono transition-colors"
              />
            </div>

            <div className="space-y-2 mt-4 pt-3 border-t border-[#1f2533]">
              <button
                type="button"
                onClick={() => handleAction(true)}
                className="w-full py-2.5 px-3 rounded-[9px] bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-semibold text-[12px] transition-all shadow-sm active:scale-[0.99] flex items-center justify-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Generate strategy</span>
              </button>
              <button
                type="button"
                onClick={() => handleAction(false)}
                className="w-full py-2 px-3 rounded-[9px] bg-[#161a22] hover:bg-[#1e232e] border border-[#262c38] hover:border-[#343d4e] text-[#d1d5db] hover:text-white font-medium text-[11.5px] transition-all"
              >
                Put in chat box instead
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
