"use client";

import React, { useState } from "react";
import { FiCopy, FiCheck } from "react-icons/fi";

interface AffiliateLinkCardProps {
  shortUrl: string;
  fullUrl: string;
  totalClicks?: number;
  conversions?: number;
  conversionRate?: number;
  isEmptyState?: boolean;
}

export default function AffiliateLinkCard({
  shortUrl,
  fullUrl,
  totalClicks = 0,
  conversions = 0,
  conversionRate = 0,
  isEmptyState = false,
}: AffiliateLinkCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const textToCopy = fullUrl || shortUrl;
    if (!textToCopy) return;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
    }
  };

  return (
    <div className="p-5 sm:p-6 rounded-2xl bg-[#181720] border border-white/5 shadow-xs flex flex-col justify-between space-y-6">
      <div className="space-y-3">
        <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
          Your Affiliate Link
        </h2>

        <div className="relative flex items-center">
          <input
            type="text"
            readOnly
            value={shortUrl || "pinegen.ai/p/code"}
            className="w-full pl-3.5 pr-20 py-2.5 rounded-xl bg-[#21202c] border border-white/10 text-xs font-mono text-white select-all focus:outline-none focus:border-[#767EF6]"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="absolute right-1.5 px-3 py-1.5 rounded-lg bg-[#2c2b3d] hover:bg-[#38374d] text-[11px] font-semibold text-[#8B93FF] hover:text-white transition-colors cursor-pointer"
          >
            {copied ? "Copied!" : "Copy"}
          </button>
        </div>

        <p className="text-xs text-[#9CA3AF] leading-relaxed">
          Share this link to track referrals and earn 30% recurring commission on every paid conversion.
        </p>
      </div>

      {/* <div className="space-y-3 pt-2 border-t border-white/5 text-xs"> 
        <div className="flex items-center justify-between">
          <span className="text-[#9CA3AF]">Total clicks</span>
          <span className="text-white font-semibold tabular-nums">
            {isEmptyState ? "-" : totalClicks.toLocaleString()}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[#9CA3AF]">Conversions</span>
          <span className="text-white font-semibold tabular-nums">
            {isEmptyState ? "-" : conversions.toLocaleString()}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[#9CA3AF]">Conversion rate</span>
          <span className="text-white font-semibold tabular-nums">
            {isEmptyState ? "-" : `${conversionRate}%`}
          </span>
        </div>
      </div> */}
    </div>
  );
}
