"use client";

import React, { useState } from "react";
import { FiCopy, FiCheck, FiArrowRight } from "react-icons/fi";

interface AffiliateTopLinkBannerProps {
  affiliateUrl: string;
  onOpenShareOptions?: () => void;
}

export default function AffiliateTopLinkBanner({
  affiliateUrl,
  onOpenShareOptions,
}: AffiliateTopLinkBannerProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!affiliateUrl) return;
    try {
      await navigator.clipboard.writeText(affiliateUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {

    }
  };

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-[#1b1928] border border-[#312e47] flex flex-col md:flex-row md:items-center md:justify-between gap-4 shadow-lg shadow-black/40">
      <div className="space-y-1.5 min-w-0 flex-1">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#767EF6] block">
          YOUR AFFILIATE LINK
        </span>
        <div className="font-mono text-xs sm:text-sm text-white truncate select-all">
          {affiliateUrl || "https://www.pinegen.ai/p/[YOUR-CODE]"}
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={handleCopy}
          className="px-4 py-2.5 rounded-xl bg-[#3541ED] hover:bg-[#2A34C7] text-xs sm:text-sm font-semibold text-white transition-all flex items-center gap-2 cursor-pointer shadow-md shadow-[#3541ED]/20"
        >
          {copied ? (
            <>
              <FiCheck className="w-4 h-4" />
              <span>Copied!</span>
            </>
          ) : (
            <>
              <FiCopy className="w-4 h-4" />
              <span>Copy Link</span>
            </>
          )}
        </button>

        {onOpenShareOptions && (
          <button
            type="button"
            onClick={onOpenShareOptions}
            className="px-4 py-2.5 rounded-xl bg-[#272535] hover:bg-[#312e43] border border-white/10 text-xs sm:text-sm font-semibold text-white transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <span>Share Options</span>
            <FiArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
