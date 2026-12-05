"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { FiX, FiCopy, FiCheck } from "react-icons/fi";
import {
  FaTwitter,
  FaTelegramPlane,
  FaLinkedinIn,
  FaEnvelope,
} from "react-icons/fa";

interface AffiliateShareModalProps {
  open: boolean;
  onClose: () => void;
  affiliateUrl: string;
  referralCode: string;
}

export default function AffiliateShareModal({
  open,
  onClose,
  affiliateUrl,
  referralCode,
}: AffiliateShareModalProps) {
  const [mounted, setMounted] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedText, setCopiedText] = useState(false);

  const promoMessage = `Create, backtest and optimize TradingView Pine Script v6 strategies with PineGen AI. Sign up with my partner link and receive 15 FREE generations: ${affiliateUrl}`;

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open || !mounted) return null;

  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(affiliateUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch { }
  };

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(promoMessage);
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2000);
    } catch { }
  };

  const shareTwitter = () => {
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
      promoMessage,
    )}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const shareTelegram = () => {
    const url = `https://t.me/share/url?url=${encodeURIComponent(
      affiliateUrl,
    )}&text=${encodeURIComponent(promoMessage)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const shareLinkedIn = () => {
    const url = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
      affiliateUrl,
    )}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const shareEmail = () => {
    const subject = "Exclusive PineGen AI 15 Free Credits Invite";
    const body = `Hey!\n\nI thought you might find PineGen AI super helpful for creating custom Pine Script indicators and strategies for TradingView.\n\nUse my partner link to claim 15 free credits:\n${affiliateUrl}\n\nHappy trading!`;
    window.location.href = `mailto:?subject=${encodeURIComponent(
      subject,
    )}&body=${encodeURIComponent(body)}`;
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg rounded-2xl bg-[#181720] border border-white/10 p-6 sm:p-7 shadow-2xl space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-[#9CA3AF] hover:text-white hover:bg-white/5 transition-colors"
        >
          <FiX className="w-5 h-5" />
        </button>

        <div className="space-y-1">
          <h3 className="text-xl font-bold text-white">Share Your Affiliate Link</h3>
          <p className="text-xs text-[#9CA3AF]">
            Audience incentive: Anyone who joins with your link gets <span className="text-[#8B93FF] font-semibold">15 free credits</span> (3x standard).
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={shareTwitter}
            className="p-3 rounded-xl bg-[#21202c] hover:bg-[#272635] border border-white/5 flex flex-col items-center gap-2 text-white text-xs font-semibold transition-colors cursor-pointer group"
          >
            <FaTwitter className="w-5 h-5 text-[#1DA1F2] group-hover:scale-110 transition-transform" />
            <span>X / Twitter</span>
          </button>
          <button
            type="button"
            onClick={shareTelegram}
            className="p-3 rounded-xl bg-[#21202c] hover:bg-[#272635] border border-white/5 flex flex-col items-center gap-2 text-white text-xs font-semibold transition-colors cursor-pointer group"
          >
            <FaTelegramPlane className="w-5 h-5 text-[#229ED9] group-hover:scale-110 transition-transform" />
            <span>Telegram</span>
          </button>
          <button
            type="button"
            onClick={shareLinkedIn}
            className="p-3 rounded-xl bg-[#21202c] hover:bg-[#272635] border border-white/5 flex flex-col items-center gap-2 text-white text-xs font-semibold transition-colors cursor-pointer group"
          >
            <FaLinkedinIn className="w-5 h-5 text-[#0A66C2] group-hover:scale-110 transition-transform" />
            <span>LinkedIn</span>
          </button>
          <button
            type="button"
            onClick={shareEmail}
            className="p-3 rounded-xl bg-[#21202c] hover:bg-[#272635] border border-white/5 flex flex-col items-center gap-2 text-white text-xs font-semibold transition-colors cursor-pointer group"
          >
            <FaEnvelope className="w-5 h-5 text-[#10B981] group-hover:scale-110 transition-transform" />
            <span>Email</span>
          </button>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#9CA3AF]">Pre-written Promo Post</span>
            <button
              type="button"
              onClick={copyMessage}
              className="text-[#767EF6] hover:text-[#9ea4ff] font-semibold flex items-center gap-1"
            >
              {copiedText ? <FiCheck className="w-3.5 h-3.5" /> : <FiCopy className="w-3.5 h-3.5" />}
              <span>{copiedText ? "Copied Post!" : "Copy Post"}</span>
            </button>
          </div>
          <div className="p-3 rounded-xl bg-[#121118] border border-white/5 text-xs text-[#D1D5DB] leading-relaxed select-all">
            {promoMessage}
          </div>
        </div>

        <div className="space-y-2">
          <span className="text-xs font-semibold text-[#9CA3AF] block">Affiliate Link</span>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={affiliateUrl}
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#21202c] border border-white/10 text-xs font-mono text-white select-all"
            />
            <button
              type="button"
              onClick={copyUrl}
              className="px-4 py-2.5 rounded-xl bg-[#3541ED] hover:bg-[#2A34C7] text-xs font-semibold text-white transition-colors cursor-pointer shrink-0"
            >
              {copiedLink ? "Copied!" : "Copy"}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
