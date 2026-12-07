"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  FiCheckCircle,
  FiCopy,
  FiCheck,
  FiX,
  FiClock,
  FiShield,
  FiCreditCard,
  FiGlobe,
  FiDollarSign,
  FiArrowRight,
} from "react-icons/fi";

export interface PaymentProcessingSuccessData {
  amount: number;
  payoutMethod: string;
  payoutAddress: string;
  requestId: string;
  createdAt?: string | Date;
}

interface PaymentProcessingSuccessModalProps {
  open: boolean;
  onClose: () => void;
  data: PaymentProcessingSuccessData | null;
  onViewHistory?: () => void;
}

export default function PaymentProcessingSuccessModal({
  open,
  onClose,
  data,
  onViewHistory,
}: PaymentProcessingSuccessModalProps) {
  const [mounted, setMounted] = useState(typeof window !== "undefined");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = typeof document !== "undefined" ? document.body.style.overflow : "";
    if (typeof document !== "undefined") {
      document.body.style.overflow = "hidden";
    }
    return () => {
      if (typeof document !== "undefined") {
        document.body.style.overflow = prev;
      }
    };
  }, [open]);

  if (!open || !mounted || !data) return null;

  const handleCopyReference = async () => {
    if (!data.requestId) return;
    try {
      await navigator.clipboard.writeText(data.requestId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const handlePrimaryAction = () => {
    if (onViewHistory) {
      onViewHistory();
    }
    onClose();
  };

  const renderMethodIcon = (method: string) => {
    const normalized = (method || "").toLowerCase();
    if (normalized.includes("paypal")) {
      return <FiDollarSign className="w-4 h-4 text-[#0079C1] shrink-0" />;
    }
    if (normalized.includes("wise")) {
      return <FiGlobe className="w-4 h-4 text-[#2ED06E] shrink-0" />;
    }
    return <FiCreditCard className="w-4 h-4 text-[#767EF6] shrink-0" />;
  };

  const formattedDate = data.createdAt
    ? new Date(data.createdAt).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });

  const modalContent = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-success-title"
    >
      <div
        className="relative w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-2xl bg-[#181720] border border-white/10 p-6 sm:p-7 shadow-2xl space-y-6 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-[#9CA3AF] hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
          aria-label="Close modal"
        >
          <FiX className="w-5 h-5" />
        </button>

        {/* Top Celebration & Status */}
        <div className="text-center space-y-3 pt-2">
          <div className="relative inline-flex items-center justify-center">
            {/* Pulsing ring aura */}
            <div className="absolute w-20 h-20 rounded-full bg-[#10B981]/20 animate-ping opacity-60" />
            <div className="relative w-16 h-16 rounded-full bg-gradient-to-br from-[#10B981]/20 to-[#10B981]/10 border border-[#10B981]/40 flex items-center justify-center text-[#10B981] shadow-lg shadow-[#10B981]/15">
              <FiCheckCircle className="w-9 h-9" />
            </div>
          </div>

          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#10B981]/10 border border-[#10B981]/20 text-[#10B981] text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" />
              <span>Payment Processing Initiated</span>
            </div>
            <h3
              id="payment-success-title"
              className="text-xl sm:text-2xl font-extrabold text-white tracking-tight"
            >
              Withdrawal Submitted!
            </h3>
            <p className="text-xs sm:text-sm text-[#9CA3AF] max-w-md mx-auto leading-relaxed">
              Your payout request has been securely recorded and queued for processing.
            </p>
          </div>
        </div>

        {/* Highlighted Amount */}
        <div className="p-4 rounded-xl bg-gradient-to-b from-[#21202c] to-[#1a1924] border border-white/10 text-center space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#9CA3AF]">
            Requested Amount
          </span>
          <div className="text-3xl sm:text-4xl font-extrabold font-mono text-white tracking-tight">
            ${data.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            <span className="text-sm sm:text-base font-sans font-semibold text-[#9CA3AF] ml-1.5">
              USD
            </span>
          </div>
        </div>

        {/* 3-Step Process Timeline */}
        <div className="p-4 rounded-xl bg-[#21202c]/60 border border-white/5 space-y-3">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#9CA3AF] block">
            Payment Progress
          </span>
          <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
            <div className="space-y-1.5">
              <div className="w-6 h-6 rounded-full bg-[#10B981] text-[#0D0C10] font-bold flex items-center justify-center mx-auto text-xs">
                ✓
              </div>
              <span className="font-semibold text-white block">Submitted</span>
              <span className="text-[10px] text-[#10B981] block">Completed</span>
            </div>

            <div className="space-y-1.5">
              <div className="w-6 h-6 rounded-full bg-[#3541ED] text-white font-bold flex items-center justify-center mx-auto text-xs animate-pulse">
                2
              </div>
              <span className="font-semibold text-white block">Processing</span>
              <span className="text-[10px] text-[#767EF6] block">In Review</span>
            </div>

            <div className="space-y-1.5">
              <div className="w-6 h-6 rounded-full bg-[#2c2b3d] text-[#6B7280] font-bold flex items-center justify-center mx-auto text-xs">
                3
              </div>
              <span className="font-medium text-[#6B7280] block">Dispatched</span>
              <span className="text-[10px] text-[#6B7280] block">Pending</span>
            </div>
          </div>
        </div>

        {/* Transaction Summary Card */}
        <div className="p-4 sm:p-5 rounded-xl bg-[#21202c] border border-white/10 space-y-3 text-xs">
          <div className="flex items-center justify-between pb-2.5 border-b border-white/5">
            <span className="text-[#9CA3AF]">Reference ID</span>
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold text-white">
                {data.requestId}
              </span>
              <button
                type="button"
                onClick={handleCopyReference}
                className="p-1 rounded bg-white/5 hover:bg-white/10 text-[#9CA3AF] hover:text-white transition-colors cursor-pointer"
                title="Copy reference ID"
              >
                {copied ? (
                  <FiCheck className="w-3.5 h-3.5 text-[#10B981]" />
                ) : (
                  <FiCopy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pb-2.5 border-b border-white/5">
            <span className="text-[#9CA3AF]">Payout Method</span>
            <div className="flex items-center gap-1.5 font-medium text-white">
              {renderMethodIcon(data.payoutMethod)}
              <span>{data.payoutMethod}</span>
            </div>
          </div>

          <div className="pb-2.5 border-b border-white/5 space-y-1">
            <span className="text-[#9CA3AF] block">Destination Account</span>
            <span className="font-mono text-[11px] text-white break-words block bg-[#181720] p-2 rounded-lg border border-white/5">
              {data.payoutAddress}
            </span>
          </div>

          <div className="flex items-center justify-between pb-2.5 border-b border-white/5">
            <span className="text-[#9CA3AF]">Estimated Arrival</span>
            <div className="flex items-center gap-1.5 text-amber-300 font-medium">
              <FiClock className="w-3.5 h-3.5" />
              <span>1–2 Business Days (15th of Month)</span>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[#9CA3AF]">Submitted At</span>
            <span className="text-white font-medium">{formattedDate}</span>
          </div>
        </div>

        {/* Security & Email Notice */}
        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#3541ED]/10 border border-[#3541ED]/20 text-xs text-[#9CA3AF] leading-relaxed">
          <FiShield className="w-4 h-4 text-[#767EF6] shrink-0 mt-0.5" />
          <span>
            A confirmation receipt has been generated. You will receive an email confirmation once the payout is approved and disbursed.
          </span>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2 pt-1">
          <button
            type="button"
            onClick={handlePrimaryAction}
            className="w-full py-3 rounded-xl bg-[#3541ED] hover:bg-[#2A34C7] active:scale-[0.99] text-xs sm:text-sm font-semibold text-white transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-[#3541ED]/25"
          >
            <span>View in Payout Requests</span>
            <FiArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-[#21202c] hover:bg-[#2c2b3d] text-xs font-semibold text-[#9CA3AF] hover:text-white transition-colors cursor-pointer"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    </div>
  );

  if (typeof document !== "undefined" && document.body) {
    return createPortal(modalContent, document.body);
  }

  return modalContent;
}
