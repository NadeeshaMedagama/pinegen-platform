"use client";

import React, { useState } from "react";
import { FiArrowRight, FiChevronDown, FiChevronUp } from "react-icons/fi";
import type { MonthlyEarningPoint } from "@/lib/affiliates/types";

interface AffiliateEarningsChartProps {
  data: MonthlyEarningPoint[];
  isEmptyState?: boolean;
  onViewHistory?: () => void;
}

const FULL_MONTH_NAMES: Record<string, string> = {
  Jan: "January",
  Feb: "February",
  Mar: "March",
  Apr: "April",
  May: "May",
  Jun: "June",
  Jul: "July",
  Aug: "August",
  Sep: "September",
  Oct: "October",
  Nov: "November",
  Dec: "December",
};

export default function AffiliateEarningsChart({
  data,
  isEmptyState = false,
  onViewHistory,
}: AffiliateEarningsChartProps) {
  const months =
    data && data.length > 0
      ? data
      : [
          { month: "Apr", amount: 0 },
          { month: "May", amount: 0 },
          { month: "Jun", amount: 0 },
          { month: "Jul", amount: 0 },
          { month: "Aug", amount: 0 },
          { month: "Sep", amount: 0, isCurrent: true },
        ];

  const highestAmount = Math.max(...months.map((m) => m.amount), 0);
  const maxVal = Math.max(500, Math.ceil(highestAmount / 100) * 100);
  const step = Math.round(maxVal / 4);
  const yAxisTicks = [maxVal, step * 3, step * 2, step, 0];

  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [showInlineTable, setShowInlineTable] = useState(false);

  const startMonthName =
    FULL_MONTH_NAMES[months[0]?.month || "Apr"] || months[0]?.month || "April";
  const endMonthName =
    FULL_MONTH_NAMES[months[months.length - 1]?.month || "Sep"] ||
    months[months.length - 1]?.month ||
    "September";

  const selectedAmount =
    hoveredIdx !== null
      ? months[hoveredIdx]?.amount || 0
      : months[months.length - 1]?.amount || 0;

  return (
    <div className="p-5 sm:p-6 rounded-2xl bg-[#181720] border border-white/5 shadow-xs space-y-6">
      <div>
        <div className="flex items-center justify-between gap-4 mb-2">
          <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
            Earnings Overview
          </h2>
          {onViewHistory && (
            <button
              type="button"
              onClick={onViewHistory}
              className="text-xs font-semibold text-[#767EF6] hover:text-[#9ea4ff] flex items-center gap-1 transition-colors cursor-pointer"
            >
              <span>View full history</span>
              <FiArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#5D6BFA]" />
          <span className="text-xs text-[#9CA3AF]">
            Monthly commission (USD)
          </span>
        </div>
      </div>

      <div className="relative h-56 sm:h-64 pt-6 pb-2">
        <div className="absolute inset-0 flex flex-col justify-between pointer-events-none pb-6">
          {yAxisTicks.map((tick) => (
            <div key={tick} className="flex items-center gap-3 w-full">
              <span className="text-[11px] font-mono text-[#6B7280] w-7 text-right shrink-0">
                {tick}
              </span>
              <div className="w-full h-px bg-white/5" />
            </div>
          ))}
        </div>

        {!isEmptyState && (
          <div className="absolute top-1 right-20 hidden sm:flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#252431] border border-white/10 text-[11px] font-mono text-white shadow-lg pointer-events-none">
            <span className="font-bold text-[#8B93FF]">
              ${selectedAmount.toLocaleString()}
            </span>
            <span className="text-[10px] text-[#9CA3AF]">USD</span>
          </div>
        )}

        <div className="relative h-full flex items-end justify-around pl-10 pr-2 pb-6">
          {months.map((item, idx) => {
            const amount = isEmptyState ? 0 : item.amount;
            const barHeightPct = Math.min(100, Math.max(0, (amount / maxVal) * 100));
            const isCurrent = item.isCurrent;

            return (
              <div
                key={idx}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="flex flex-col items-center justify-end h-full group relative cursor-pointer"
                style={{ width: "12%" }}
              >
                {isCurrent && !isEmptyState && (
                  <span className="mb-1.5 px-1.5 py-0.5 rounded-[4px] bg-[#3541ED] text-[9px] font-bold text-white uppercase tracking-wider shadow-sm">
                    Current
                  </span>
                )}

                <div
                  className={`w-full max-w-[44px] rounded-t-md transition-all duration-300 relative ${isCurrent
                    ? "bg-[#5D6BFA] shadow-[0_0_18px_rgba(93,107,250,0.4)]"
                    : "bg-[#383758] group-hover:bg-[#4a4975]"
                    }`}
                  style={{
                    height: `${barHeightPct}%`,
                    minHeight: amount > 0 ? "4px" : "0px",
                  }}
                />

                <span className="absolute -bottom-6 text-[11px] font-medium text-[#9CA3AF] group-hover:text-white transition-colors">
                  {item.month}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="pt-4 border-t border-white/5">
        <button
          type="button"
          onClick={() => setShowInlineTable(!showInlineTable)}
          className="text-left w-full group cursor-pointer focus:outline-none"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#767EF6] group-hover:text-[#9ea4ff] transition-colors">
              View exact monthly figures as a table
            </span>
            {showInlineTable ? (
              <FiChevronUp className="w-3.5 h-3.5 text-[#767EF6]" />
            ) : (
              <FiChevronDown className="w-3.5 h-3.5 text-[#767EF6]" />
            )}
          </div>
          <p className="text-[11px] text-[#6B7280] mt-1">
            Monthly commission, {startMonthName}–{endMonthName} 2026
          </p>
        </button>


        {showInlineTable && (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/5 text-[#5D6BFA] font-bold text-[11px] tracking-wider uppercase">
                  <th className="pb-2.5 pr-4">MONTH</th>
                  <th className="pb-2.5 pl-4 text-right">COMMISSION (USD)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {months.map((item, idx) => {
                  const fullMonth =
                    FULL_MONTH_NAMES[item.month] || item.month;
                  const label = item.isCurrent
                    ? `${fullMonth} (Current)`
                    : fullMonth;
                  const amt = isEmptyState ? 0 : item.amount;

                  return (
                    <tr
                      key={idx}
                      className="hover:bg-white/[0.02] transition-colors"
                    >
                      <td className="py-3 pr-4 text-white font-medium">
                        {label}
                      </td>
                      <td className="py-3 pl-4 text-right font-mono font-medium text-white">
                        ${amt.toFixed(2)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
