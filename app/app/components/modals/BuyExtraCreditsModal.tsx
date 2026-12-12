"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { FiX } from "react-icons/fi";

interface BuyExtraCreditsModalProps {
  showModal: boolean;
  setShowModal: (show: boolean) => void;
  packageType: string;
  pricing: {
    proMonthly: number;
    businessMonthly: number;
    enterpriseMonthly?: number;
  };
  /** Must reject/throw on API failure so the modal can show an error; on success typically redirects to Stripe. */
  onBuyNow: (credits: number, amount: number) => void | Promise<void>;
}

export const BuyExtraCreditsModal: React.FC<BuyExtraCreditsModalProps> = ({
  showModal,
  setShowModal,
  packageType,
  pricing,
  onBuyNow,
}) => {
  const [credits, setCredits] = useState(20);
  const [pricePerCredit, setPricePerCredit] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Business logic: Prevent Basic/Free users from purchasing credits
  const isHobbyOrFree = packageType?.toLowerCase() === "hobby" || packageType?.toLowerCase() === "free";
  
  // Close modal immediately if Basic/Free user tries to access
  useEffect(() => {
    if (showModal && isHobbyOrFree) {
      setShowModal(false);
      console.warn("Credit purchase is not available for Basic/Free plan users. Please upgrade your plan.");
    }
  }, [showModal, isHobbyOrFree, setShowModal]);

  useEffect(() => {
    if (showModal) {
      setErrorMessage(null);
      setIsSubmitting(false);
      setCredits((c) => (c < 1 ? 20 : c));
    }
  }, [showModal]);

  // Calculate price per credit based on package type
  useEffect(() => {
    // Only calculate for eligible plans
    if (isHobbyOrFree) {
      return; // Don't set pricing for Basic/Free users
    }
    
    const normalizedPackageType = String(packageType ?? "").toLowerCase();
    if (normalizedPackageType === "business") {
      setPricePerCredit(pricing.businessMonthly / 500);
    } else if (normalizedPackageType === "enterprise") {
      const enterpriseMonthly = Number(pricing.enterpriseMonthly ?? 0);
      setPricePerCredit(enterpriseMonthly > 0 ? enterpriseMonthly / 2500 : 0);
    } else if (normalizedPackageType === "pro") {
      setPricePerCredit(pricing.proMonthly / 50);
    } else {
      setPricePerCredit(0);
    }
  }, [packageType, pricing, isHobbyOrFree]);

  const totalPrice = credits * pricePerCredit;

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value);
    setCredits(value);
  };

  const handleBuyNow = async () => {
    if (isHobbyOrFree) {
      console.error("Credit purchase is not available for Basic/Free plan users.");
      setShowModal(false);
      return;
    }
    if (credits < 1 || totalPrice <= 0 || isSubmitting) {
      return;
    }
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await onBuyNow(credits, totalPrice);
    } catch (e) {
      setErrorMessage(
        e instanceof Error
          ? e.message
          : "Payment could not be started. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const [mounted, setMounted] = useState(false);

  // Prevent body scroll when modal is open
  useEffect(() => {
    setMounted(true);
    if (showModal) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [showModal]);

  if (!mounted) return null;

  const modalContent = (
    <AnimatePresence>
      {showModal && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 min-h-[100dvh] z-[100100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setShowModal(false)}
          data-modal="true"
          style={{ WebkitOverflowScrolling: "touch", touchAction: "pan-y" }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{
              type: "spring",
              damping: 25,
              stiffness: 300,
              duration: 0.3,
            }}
            className="w-full max-w-lg rounded-[18px] border border-[#222836] bg-[#0f1219] relative flex flex-col overflow-hidden shadow-2xl shadow-black/80 my-auto text-left"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            {/* Header */}
            <div className="px-6 py-4.5 border-b border-[#1f2533] bg-[#0c0f15]/50 flex items-center justify-between flex-shrink-0">
              <div>
                <h2 className="text-lg font-bold text-white tracking-tight">
                  Buy Extra Credits
                </h2>
                <p className="text-xs text-[#8e95a2] mt-0.5">
                  Get instant credits to keep generating strategies without interruption.
                </p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="w-7 h-7 rounded-[7px] bg-[#161a24] hover:bg-[#202634] border border-[#252c3c] text-[#9ca3af] hover:text-white flex items-center justify-center transition-colors flex-shrink-0"
                aria-label="Close modal"
              >
                <FiX size={16} />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-5">
              {/* Choose Quantity and Total Credits Row */}
              <div className="bg-[#141822] rounded-[14px] p-5 border border-[#222836]">
                <div className="flex flex-col sm:flex-row gap-5">
                  {/* Left Side - Choose Quantity */}
                  <div className="border-b sm:border-b-0 sm:border-r border-[#1f2533] pb-4 sm:pb-0 sm:pr-5 flex-1 sm:flex-[0_0_70%]">
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-semibold uppercase tracking-wider text-[#8e95a2]">
                        Choose Quantity
                      </label>
                      <span className="text-xs text-[#7ab0ff] font-mono font-medium">
                        ${pricePerCredit.toFixed(2)}/credit
                      </span>
                    </div>
                    <div className="mt-3">
                      <input
                        type="range"
                        min="1"
                        max="100"
                        value={credits}
                        onChange={handleSliderChange}
                        className="w-full h-2 rounded-lg appearance-none cursor-pointer accent-[#2563eb] bg-[#1a202c]"
                      />
                      <div className="w-full flex justify-between mt-2 text-[11px] text-[#7c828f] font-mono">
                        <span>1</span>
                        <span>50</span>
                        <span>100</span>
                      </div>
                    </div>
                  </div>

                  {/* Right Side - Total Credits */}
                  <div className="flex flex-col justify-center items-center sm:items-start sm:pl-3 flex-1">
                    <div className="text-xs font-semibold uppercase tracking-wider text-[#8e95a2] mb-1">
                      Total Credits
                    </div>
                    <div className="text-3xl font-bold text-white tracking-tight">
                      {credits}
                    </div>
                  </div>
                </div>
              </div>

              {/* Total Price Box */}
              <div className="bg-[#141822] rounded-[12px] p-4 border border-[#222836] flex items-center justify-between">
                <div>
                  <span className="text-xs text-[#8e95a2] block">Total Amount</span>
                  <span className="text-xs text-[#5e6677]">Billed immediately via Stripe</span>
                </div>
                <div className="text-2xl font-bold text-white tracking-tight">
                  ${totalPrice.toFixed(2)}
                </div>
              </div>

              {errorMessage && (
                <p
                  className="text-xs text-red-400 text-center max-w-md px-2"
                  role="alert"
                >
                  {errorMessage}
                </p>
              )}

              {/* Buy Now Button */}
              <button
                type="button"
                onClick={() => void handleBuyNow()}
                disabled={credits < 1 || totalPrice === 0 || isSubmitting}
                className="w-full py-3 rounded-[10px] bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-semibold text-xs tracking-wide shadow-sm transition-all active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? "Redirecting…" : "Buy Credits Now"}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return createPortal(modalContent, document.body);
};

