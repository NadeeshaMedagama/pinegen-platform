"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { FiX, FiCheckCircle, FiLoader, FiChevronDown } from "react-icons/fi";
import PayoutDetailsForm from "./PayoutDetailsForm";
import {
  PayoutFormState,
  INITIAL_PAYOUT_FORM_STATE,
  validateAndFormatPayout,
} from "@/lib/affiliates/payoutTypes";

import PaymentProcessingSuccessModal, {
  PaymentProcessingSuccessData,
} from "./PaymentProcessingSuccessModal";

interface AffiliateWithdrawModalProps {
  open: boolean;
  onClose: () => void;
  availableBalance: number;
  partnerEmail?: string;
  partnerName?: string;
  onWithdrawSuccess?: () => void;
}

export default function AffiliateWithdrawModal({
  open,
  onClose,
  availableBalance,
  partnerName,
  onWithdrawSuccess,
}: AffiliateWithdrawModalProps) {
  const [mounted, setMounted] = useState(false);
  const [amount, setAmount] = useState<number | string>("");
  const [payoutMethod, setPayoutMethod] = useState("Bank Transfer");
  const [formState, setFormState] = useState<PayoutFormState>(INITIAL_PAYOUT_FORM_STATE);
  const [submitting, setSubmitting] = useState(false);
  const [successData, setSuccessData] = useState<PaymentProcessingSuccessData | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState("");

  const generateIdempotencyKey = () =>
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `wd_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;

  const resetFormState = () => {
    setAmount("");
    setFormState(INITIAL_PAYOUT_FORM_STATE);
    setErrorMsg("");
    setSubmitting(false);
    setIdempotencyKey(generateIdempotencyKey());
  };

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) {
      setSuccessData(null);
      resetFormState();
      return;
    }
    setIdempotencyKey(generateIdempotencyKey());
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {

      if (prevOverflow && prevOverflow !== "hidden") {
        document.body.style.overflow = prevOverflow;
      } else {
        document.body.style.overflow = "";
      }
    };
  }, [open]);

  if (!open || !mounted) return null;

  const handleClose = () => {
    setSuccessData(null);
    resetFormState();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!amount || isNaN(numericAmount) || numericAmount < 50) {
      setErrorMsg("Minimum withdrawal amount is $50 USD. Please enter a valid amount.");
      return;
    }

    const validation = validateAndFormatPayout(payoutMethod, formState);
    if (!validation.valid) {
      setErrorMsg(validation.error || "Please fill in all required payout details.");
      return;
    }

    const currentKey = idempotencyKey || generateIdempotencyKey();
    if (!idempotencyKey) {
      setIdempotencyKey(currentKey);
    }

    setSubmitting(true);
    setErrorMsg("");

    try {
      const res = await fetch("/api/affiliates/withdraw", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": currentKey,
        },
        credentials: "include",
        body: JSON.stringify({
          amount: numericAmount,
          payoutMethod,
          payoutAddress: validation.payoutAddress,
          payoutDetails: validation.payoutDetails,
          idempotencyKey: currentKey,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status >= 500) {
          throw new Error("Unable to process withdrawal request at this time. Please try again later or contact support.");
        }
        throw new Error(data.error || "Failed to submit withdrawal request.");
      }

      const reqId =
        data.requestId ||
        data.paymentRequestId ||
        data.withdrawalId ||
        "REQ-" + Math.floor(100000 + Math.random() * 900000);

      setSuccessData({
        amount: numericAmount,
        payoutMethod,
        payoutAddress: validation.payoutAddress,
        requestId: reqId,
        createdAt: new Date(),
      });

      // Reset form state to avoid stale inputs on subsequent submissions
      resetFormState();

      if (onWithdrawSuccess) onWithdrawSuccess();
    } catch (err: any) {
      const rawMsg = typeof err?.message === "string" ? err.message : "";
      const lower = rawMsg.toLowerCase();
      // Block leaking raw database, connection, or technical exception messages
      const isTechnicalError =
        !rawMsg ||
        lower.includes("mongo") ||
        lower.includes("e11000") ||
        lower.includes("topology") ||
        lower.includes("connection") ||
        lower.includes("replica") ||
        lower.includes("econn") ||
        lower.includes("fetch") ||
        lower.includes("network") ||
        lower.includes("stack") ||
        lower.includes("syntax") ||
        lower.includes("object object") ||
        lower.includes("undefined");

      if (isTechnicalError) {
        setErrorMsg("Unable to process withdrawal request at this time. Please try again later or contact support.");
      } else {
        setErrorMsg(rawMsg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (successData) {
    return (
      <PaymentProcessingSuccessModal
        open={true}
        onClose={handleClose}
        data={successData}
        onViewHistory={handleClose}
      />
    );
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={handleClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="withdraw-modal-title"
        className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-[#181720] border border-white/10 p-6 sm:p-7 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-[#9CA3AF] hover:text-white hover:bg-white/5 transition-colors"
        >
          <FiX className="w-5 h-5" />
        </button>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="space-y-1">
            <h3 id="withdraw-modal-title" className="text-xl font-bold text-white">Request Withdrawal</h3>
            <p className="text-xs text-[#9CA3AF]">
              Available balance for payout: <span className="text-white font-semibold">${availableBalance.toLocaleString()} USD</span>
            </p>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-300">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#9CA3AF] mb-1.5">
              Amount  *
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-3 text-xs text-[#9CA3AF] font-bold">
                $
              </span>
              <input
                type="number"
                step="any"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  setErrorMsg("");
                }}
                className="w-full pl-7 pr-4 py-2.5 rounded-xl bg-[#21202c] border border-white/10 text-white text-xs font-mono focus:outline-none focus:border-[#767EF6]"
              />
            </div>
            <span className="text-[11px] text-[#6B7280] mt-1 block">
              Minimum payout threshold is $50.00 USD
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#9CA3AF] mb-1.5">
              Payout Method *
            </label>
            <div className="relative">
              <select
                value={payoutMethod}
                onChange={(e) => {
                  setPayoutMethod(e.target.value);
                  setErrorMsg("");
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#21202c] border border-white/10 text-white text-xs focus:outline-none focus:border-[#767EF6] cursor-pointer appearance-none pr-10 transition-colors"
              >
                <option value="Bank Transfer" className="bg-[#181720] text-white">Bank Transfer  </option>
                <option value="Wise" className="bg-[#181720] text-white">Wise  </option>
                <option value="PayPal" className="bg-[#181720] text-white">PayPal</option>


              </select>
              <FiChevronDown className="w-4 h-4 text-[#9CA3AF] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>


          <div className="pt-1">
            <PayoutDetailsForm
              payoutMethod={payoutMethod}
              formState={formState}
              onChange={setFormState}
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-[#3541ED] hover:bg-[#2A34C7] disabled:opacity-50 text-xs sm:text-sm font-semibold text-white transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-[#3541ED]/25 mt-5"
          >
            {submitting ? (
              <>
                <FiLoader className="w-4 h-4 animate-spin" />
                <span>Processing...</span>
              </>
            ) : (
              "Confirm Withdrawal"
            )}
          </button>
        </form>
      </div>
    </div>,
    document.body,
  );
}
