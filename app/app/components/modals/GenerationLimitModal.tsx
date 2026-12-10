"use client";
import React from "react";

import { motion } from "framer-motion";
import { TriangleAlert, X } from "lucide-react";

interface GenerationLimitModalProps {
  onClose: () => void;
  /** Basic/Free: open pricing to upgrade plan */
  onUpgradePlan: () => void;
  /** Pro, Business, Enterprise: open buy-extra-credits flow */
  onBuyExtraCredits: () => void;
  packageType: string;
  isNearLimit?: boolean;
  remainingCredits?: number;
}

export const GenerationLimitModal = ({
  onClose,
  onUpgradePlan,
  onBuyExtraCredits,
  packageType,
  isNearLimit = false,
  remainingCredits = 0,
}: GenerationLimitModalProps) => {
  const pt = (packageType || "").trim().toLowerCase();
  const isBasicTier = pt === "hobby" || pt === "free";

  return (
    <motion.div
      className="fixed inset-0 z-[100100] flex items-center justify-center bg-black/60 backdrop-blur-sm px-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={onClose}
      data-modal="true"
    >
      <motion.div
        data-credit-limit-modal="true"
        className="bg-[#0f1219] rounded-[18px] p-6 max-w-md w-full border border-[#222836] shadow-2xl relative text-center"
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-7 h-7 rounded-[7px] bg-[#161a24] hover:bg-[#202634] border border-[#252c3c] text-[#9ca3af] hover:text-white flex items-center justify-center transition-colors"
          aria-label="Close"
        >
          <X size={15} />
        </button>

        {/* Warning Icon Badge */}
        <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center mx-auto mb-4">
          <TriangleAlert size={24} />
        </div>

        {/* Title */}
        <h2 className="text-white text-base sm:text-lg font-bold mb-2">
          {isNearLimit ? "Credit Limit Almost Reached" : "Credit Limit Reached"}
        </h2>

        {/* Body Text */}
        <p className="text-[#8e95a2] text-xs sm:text-sm leading-relaxed mb-6 px-1">
          {isNearLimit
            ? `You only have ${remainingCredits.toFixed(2)} credit${remainingCredits === 1 ? "" : "s"} left. ${
                isBasicTier
                  ? "Upgrade your plan soon to avoid interruptions."
                  : "Buy extra credits soon to avoid interruptions."
              }`
            : isBasicTier
              ? "You've reached your monthly credit limit. Upgrade to Pro or Business plan to get more generations."
              : "You've reached your monthly credit limit. Buy extra credits to continue, renew your plan, or wait for your next billing cycle."}
        </p>

        {/* Actions */}
        <div className="flex flex-col-reverse sm:flex-row items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2.5 rounded-[8px] bg-[#161a22] hover:bg-[#1e232e] border border-[#262c38] text-[#d1d5db] text-xs font-medium transition-colors"
          >
            Dismiss
          </button>
          <motion.button
            onClick={() => {
              if (isBasicTier) {
                onUpgradePlan();
              } else {
                onBuyExtraCredits();
              }
            }}
            className="w-full sm:w-auto px-5 py-2.5 rounded-[8px] bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-semibold shadow-sm transition-colors"
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
          >
            {isBasicTier ? "Upgrade Plan" : "Buy Extra Credits"}
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
};
