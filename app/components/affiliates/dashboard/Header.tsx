"use client";

import React, { useState } from "react";
import { FiCopy, FiCheck, FiPlus } from "react-icons/fi";

interface AffiliateHeaderProps {
  partnerName: string;
  joinedDate: string;
  partnerStatus?: string;
  affiliateLink: string;
  onRequestWithdrawal: () => void;
}

export default function AffiliateHeader({
  partnerName = "Partner",
  joinedDate = "Joined recently",
  partnerStatus = "Active Partner",
  affiliateLink,
  onRequestWithdrawal,
}: AffiliateHeaderProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyLink = async () => {
    if (!affiliateLink) return;
    try {
      await navigator.clipboard.writeText(affiliateLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {

    }
  };

  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 sm:gap-6 pb-6 border-b border-white/5">
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          Welcome back, {partnerName}
        </h1>
        <p className="text-xs sm:text-sm text-[#9CA3AF]">
          Here's how your PineGen AI affiliate partnership is performing.
        </p>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#10B981]/10 border border-[#10B981]/20 text-[#10B981] text-[11px] sm:text-xs font-semibold">
          <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-pulse" />
          <span>
            {partnerStatus} · {joinedDate}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0 flex-wrap">
        <button
          type="button"
          onClick={handleCopyLink}
          className="px-3.5 sm:px-4 py-2.5 rounded-xl bg-[#212126] border border-white/10 hover:border-white/20 hover:bg-[#27272e] text-xs sm:text-sm font-semibold text-white transition-all flex items-center gap-2 cursor-pointer shadow-xs"
        >
          {copied ? (
            <>
              <FiCheck className="w-4 h-4 text-white" />
              <span className="text-white">Copied!</span>
            </>
          ) : (
            <>
              <FiCopy className="w-4 h-4 text-[#9CA3AF]" />
              <span>Copy Link</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onRequestWithdrawal}
          className="px-4 py-2.5 rounded-xl bg-[#3541ED] hover:bg-[#2A34C7] active:scale-[0.98] text-xs sm:text-sm font-semibold text-white transition-all flex items-center gap-1.5 cursor-pointer shadow-md shadow-[#3541ED]/20"
        >
          <FiPlus className="w-4 h-4 stroke-[2.5]" />
          <span>Request Withdrawal</span>
        </button>
      </div>
    </div>
  );
}
