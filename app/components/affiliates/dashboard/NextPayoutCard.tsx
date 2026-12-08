"use client";

import React from "react";

interface NextPayoutProps {
  amount: number;
  scheduledDate?: string;
  minPayout?: number;
  progressPercentage?: number;
  readyToWithdraw?: boolean;
  payoutMethod?: string;
  commissionRate?: string;
  duration?: string;
  isEmptyState?: boolean;
  onRequestWithdrawal?: () => void;
}

export default function AffiliateNextPayoutCard({
  amount,
  scheduledDate,
  minPayout = 50,
  progressPercentage = 0,
  readyToWithdraw = false,
  payoutMethod = "PayPal",
  commissionRate = "30% recurring",
  duration = "First 6 months",
  isEmptyState = false,
  onRequestWithdrawal,
}: NextPayoutProps) {
  const displayAmount = isEmptyState
    ? "$0.00"
    : `$${(amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const displayProgress = isEmptyState ? 0 : progressPercentage;
  const isReady = !isEmptyState && (readyToWithdraw || amount >= minPayout);

  return (
    <div className="p-5 sm:p-6 rounded-2xl bg-[#181720] border border-white/5 shadow-xs flex flex-col justify-between space-y-6">
      <div className="space-y-1.5">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#9CA3AF] block">
          NEXT PAYOUT
        </span>
        <div className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
          {displayAmount}
        </div>
        <p className="text-xs text-[#9CA3AF]">
          Clears for payout · {scheduledDate ? `scheduled ${scheduledDate}` : "15th of each month"}
        </p>
      </div>

      <div className="space-y-2">
        <div className="w-full h-2 rounded-full bg-[#272535] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-700 ${isReady
              ? "bg-gradient-to-r from-[#3541ED] via-[#5D6BFA] to-[#10B981]"
              : "bg-[#3541ED]"
              }`}
            style={{ width: `${Math.min(100, displayProgress)}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-[#9CA3AF]">${minPayout} minimum</span>
          <span
            className={
              isReady ? "text-[#10B981] font-semibold" : "text-[#9CA3AF]"
            }
          >
            {isReady
              ? `${displayProgress}% · Ready to withdraw`
              : `${displayProgress}% towards $${minPayout} min`}
          </span>
        </div>
      </div>

      <div className="space-y-3 pt-2 border-t border-white/5 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-[#9CA3AF]">Payout method</span>
          <span className="text-white font-medium">
            {payoutMethod || "Bank Transfer"}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[#9CA3AF]">Commission rate</span>
          <span className="text-[#767EF6] font-semibold">
            {commissionRate || "30% recurring"}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[#9CA3AF]">Duration</span>
          <span className="text-white font-medium">
            {duration || "First 6 months"}
          </span>
        </div>
      </div>

      {onRequestWithdrawal && (
        <button
          type="button"
          onClick={onRequestWithdrawal}
          className={`w-full py-2.5 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            isReady
              ? "bg-[#3541ED] hover:bg-[#2A34C7] active:scale-[0.98] text-white shadow-md shadow-[#3541ED]/20"
              : "bg-[#21202c] hover:bg-[#2c2b3d] text-[#9CA3AF] hover:text-white border border-white/5"
          }`}
        >
          <span>Request Withdrawal</span>
        </button>
      )}
    </div>
  );
}
