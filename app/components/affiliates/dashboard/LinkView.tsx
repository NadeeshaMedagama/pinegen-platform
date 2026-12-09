"use client";

import React, { useState } from "react";
import { FiCopy, FiCheck } from "react-icons/fi";
import {
  FaFacebookF,
  FaInstagram,
  FaLinkedinIn,
  FaDiscord,
  FaYoutube,
} from "react-icons/fa";
import type { AffiliateDashboardData } from "@/lib/affiliates/types";

interface AffiliateLinkViewProps {
  data: AffiliateDashboardData;
}

export default function AffiliateLinkView({ data }: AffiliateLinkViewProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedDisclosure, setCopiedDisclosure] = useState(false);
  const [socialToast, setSocialToast] = useState<string | null>(null);

  const affiliateUrl =
    data.affiliateLink?.fullUrl || "https://www.pinegen.ai/p/partner";

  const disclosureText =
    '"This content contains an affiliate link. If you sign up for PineGen AI through my link, I may earn a commission at no extra cost to you - and you\'ll get 15 free credits instead of the usual 5."';

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(affiliateUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {

    }
  };

  const handleCopyDisclosure = async () => {
    try {
      await navigator.clipboard.writeText(disclosureText);
      setCopiedDisclosure(true);
      setTimeout(() => setCopiedDisclosure(false), 2000);
    } catch {

    }
  };

  const handleSocialClick = async (platform: string) => {
    const promoText = `Generate TradingView Pine Script strategies in seconds with AI on PineGen AI. Use my affiliate link for 15 free credits: ${affiliateUrl}`;

    if (platform === "facebook") {
      window.open(
        `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(affiliateUrl)}`,
        "_blank",
        "noopener,noreferrer,width=600,height=500",
      );
    } else if (platform === "linkedin") {
      window.open(
        `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(affiliateUrl)}`,
        "_blank",
        "noopener,noreferrer,width=600,height=500",
      );
    } else {

      try {
        await navigator.clipboard.writeText(promoText);
        setSocialToast(`Promo copy for ${platform} copied to clipboard!`);
        setTimeout(() => setSocialToast(null), 3000);
      } catch {

      }
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8 max-w-5xl">

      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          Affiliate Link
        </h1>
        <p className="text-xs sm:text-sm text-[#9CA3AF]">
          Share this link across your channels. You earn 30% on your referral's
          subscription for their first 6 months.
        </p>
      </div>

      {socialToast && (
        <div className="p-3 rounded-xl bg-[#10B981]/15 border border-[#10B981]/30 text-xs text-[#10B981] flex items-center justify-between animate-fadeIn">
          <span>{socialToast}</span>
          <button
            type="button"
            onClick={() => setSocialToast(null)}
            className="text-white hover:underline text-[11px] font-semibold ml-4"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="p-6 sm:p-7 rounded-2xl bg-[#181720] border border-white/5 shadow-xs space-y-6">
        <h2 className="text-base font-bold text-white tracking-tight">
          Your Unique Link
        </h2>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <input
            type="text"
            readOnly
            value={affiliateUrl}
            className="flex-1 px-4 py-3 rounded-xl bg-[#21202c] border border-white/10 text-xs sm:text-sm font-mono text-white select-all focus:outline-none focus:border-[#767EF6]"
          />
          <button
            type="button"
            onClick={handleCopyLink}
            className="px-6 py-3 rounded-xl bg-[#3541ED] hover:bg-[#2A34C7] text-xs sm:text-sm font-semibold text-white transition-all flex items-center justify-center gap-2 cursor-pointer shrink-0 shadow-md shadow-[#3541ED]/25"
          >
            {copiedLink ? (
              <>
                <FiCheck className="w-4 h-4 text-white" />
                <span className="text-white">Copied</span>
              </>
            ) : (
              <span>Copy Link</span>
            )}
          </button>
        </div>

        <p className="text-xs text-[#6B7280] leading-relaxed">
          This link is unique to you. Do not share it with other affiliates or
          sub-license it. 60-day attribution window applies. Anyone who signs up
          through it gets 15 free credits instead of the standard 5.
        </p>


        <div className="pt-4 border-t border-white/5 space-y-3">
          <h3 className="text-xs font-bold text-white tracking-tight">
            Post to Social Media
          </h3>

          <div className="flex items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={() => handleSocialClick("facebook")}
              aria-label="Share on Facebook"
              className="w-10 h-10 rounded-xl bg-[#21202c] hover:bg-[#2c2b3d] border border-white/5 hover:border-white/15 text-[#9CA3AF] hover:text-white flex items-center justify-center transition-all cursor-pointer shadow-xs"
            >
              <FaFacebookF className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => handleSocialClick("instagram")}
              aria-label="Share on Instagram"
              className="w-10 h-10 rounded-xl bg-[#21202c] hover:bg-[#2c2b3d] border border-white/5 hover:border-white/15 text-[#9CA3AF] hover:text-white flex items-center justify-center transition-all cursor-pointer shadow-xs"
            >
              <FaInstagram className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => handleSocialClick("linkedin")}
              aria-label="Share on LinkedIn"
              className="w-10 h-10 rounded-xl bg-[#21202c] hover:bg-[#2c2b3d] border border-white/5 hover:border-white/15 text-[#9CA3AF] hover:text-white flex items-center justify-center transition-all cursor-pointer shadow-xs"
            >
              <FaLinkedinIn className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => handleSocialClick("discord")}
              aria-label="Share on Discord"
              className="w-10 h-10 rounded-xl bg-[#21202c] hover:bg-[#2c2b3d] border border-white/5 hover:border-white/15 text-[#9CA3AF] hover:text-white flex items-center justify-center transition-all cursor-pointer shadow-xs"
            >
              <FaDiscord className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => handleSocialClick("youtube")}
              aria-label="Share on YouTube"
              className="w-10 h-10 rounded-xl bg-[#21202c] hover:bg-[#2c2b3d] border border-white/5 hover:border-white/15 text-[#9CA3AF] hover:text-white flex items-center justify-center transition-all cursor-pointer shadow-xs"
            >
              <FaYoutube className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="p-6 sm:p-7 rounded-2xl bg-[#181720] border border-white/5 shadow-xs space-y-4">
        <div className="space-y-1">
          <h2 className="text-base font-bold text-white tracking-tight">
            Disclosure Template
          </h2>
          <p className="text-xs text-[#9CA3AF]">Copy & use in your content</p>
        </div>

        <div className="p-4 sm:p-5 rounded-xl bg-[#21202c]/60 border border-white/5">
          <p className="text-xs sm:text-sm text-[#9CA3AF] italic leading-relaxed">
            {disclosureText}
          </p>
        </div>

        <div>
          <button
            type="button"
            onClick={handleCopyDisclosure}
            className="px-5 py-2.5 rounded-xl bg-[#3541ED] hover:bg-[#2A34C7] text-xs sm:text-sm font-semibold text-white transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-[#3541ED]/25"
          >
            {copiedDisclosure ? (
              <>
                <FiCheck className="w-4 h-4 text-white" />
                <span className="text-white">Copied</span>
              </>
            ) : (
              <span>Copy Disclosure</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
