"use client";
import React from "react";

import { motion, AnimatePresence } from "framer-motion";
import { X, ArrowUpRight, Trash2, Sparkles } from "lucide-react";

/** When set, modal is in "thread limit reached" mode for this plan; content varies by plan. */
export type ThreadLimitPlan =
  | "pro"
  | "business"
  | "enterprise"
  | "hobby"
  | "free"
  | "delete"
  | null;

interface UpgradePlanModalProps {
  showModal: boolean;
  setShowModal: (show: boolean) => void;
  onUpgrade: () => void;
  /** When set, shows thread-limit copy and actions (delete thread / upgrade for pro, delete only for business). */
  threadLimitPlan?: ThreadLimitPlan | null;
  /** Called when user chooses to manage/delete a thread (e.g. open sidebar). */
  onManageThreads?: () => void;
  /** Active strategy name to personalize the free plan guidance. */
  currentStrategyName?: string;
  /** Called when the user clicks 'Continue in this strategy'. */
  onContinueInStrategy?: () => void;
  /** The action that triggered this modal ('new_strategy' or 'delete'). */
  modalSource?: "new_strategy" | "delete" | null;
}

export const UpgradePlanModal = ({
  showModal,
  setShowModal,
  onUpgrade,
  threadLimitPlan = null,
  onManageThreads,
  currentStrategyName,
  onContinueInStrategy,
  modalSource = "new_strategy",
}: UpgradePlanModalProps) => {
  if (!showModal) return null;

  const isDeleteLocked = modalSource === "delete" || threadLimitPlan === "delete";
  const isThreadLimitPro = threadLimitPlan === "pro";
  const isThreadLimitBusiness = threadLimitPlan === "business";
  const isThreadLimitEnterprise = threadLimitPlan === "enterprise";
  const isThreadLimitMode =
    isThreadLimitPro || isThreadLimitBusiness || isThreadLimitEnterprise;
  const isUpgradeFromFree =
    !isDeleteLocked &&
    !isThreadLimitMode &&
    (threadLimitPlan === "hobby" ||
      threadLimitPlan === "free" ||
      !threadLimitPlan);

  const title = isDeleteLocked
    ? "Delete is a Pro feature"
    : isThreadLimitMode
      ? "Thread limit reached"
      : "Upgrade Plan";
  const showUpgradeButton = isDeleteLocked || isThreadLimitPro || isUpgradeFromFree;
  const showManageThreadsButton = !isDeleteLocked && isThreadLimitMode;

  const bodyContent = () => {
    if (isDeleteLocked) {
      return (
        <p className="text-[#8e95a2] text-xs sm:text-sm leading-relaxed">
          Upgrade to Pro or Business to delete and organize multiple strategies.
        </p>
      );
    }
    if (isThreadLimitBusiness) {
      return (
        <p className="text-[#8e95a2] text-xs sm:text-sm leading-relaxed">
          Delete an existing thread to create a new one.
        </p>
      );
    }
    if (isThreadLimitEnterprise) {
      return (
        <p className="text-[#8e95a2] text-xs sm:text-sm leading-relaxed">
          Your Enterprise plan supports unlimited threads. Please refresh and try
          again. If this persists, contact support.
        </p>
      );
    }
    if (isThreadLimitPro) {
      return (
        <>
          <p className="text-white text-xs sm:text-sm font-medium mb-1.5">
            You&apos;ve reached the thread limit for your plan.
          </p>
          <p className="text-[#8e95a2] text-xs sm:text-sm leading-relaxed">
            Delete an existing thread or upgrade to Business for more threads.
          </p>
        </>
      );
    }
    return (
      <>
        <p className="text-white text-xs sm:text-sm font-medium mb-1.5">
          You&apos;ve reached the thread limit for your current plan.
        </p>
        <p className="text-[#8e95a2] text-xs sm:text-sm leading-relaxed">
          Upgrade to Pro or Business to create multiple threads and unlock more
          features.
        </p>
      </>
    );
  };

  const handleClose = () => {
    setShowModal(false);
  };

  return (
    <AnimatePresence>
      {showModal && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[100100] bg-black/60 backdrop-blur-sm"
            onClick={handleClose}
            data-modal="true"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 16 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[100101] flex items-center justify-center p-4"
            onClick={(e) => e.stopPropagation()}
            data-modal="true"
          >
            {isDeleteLocked ? (
              /* Delete Pro Feature Modal */
              <div className="bg-[#12151c] rounded-[18px] p-6 sm:p-7 max-w-[440px] w-full border border-[#222836] shadow-2xl shadow-black/80 relative text-left">
                {/* Close Button */}
                <button
                  onClick={handleClose}
                  className="w-7 h-7 rounded-[7px] bg-[#161a24] hover:bg-[#202634] border border-[#252c3c] text-[#9ca3af] hover:text-white flex items-center justify-center transition-colors absolute top-4 right-4"
                  aria-label="Close"
                >
                  <X size={14} />
                </button>



                {/* Title */}
                <h2 className="text-white text-lg font-bold tracking-tight mb-2 pr-6">
                  Delete is a Pro feature
                </h2>

                {/* Body Text */}
                <p className="text-[#9ca3af] text-xs sm:text-[13.5px] leading-relaxed mb-6">
                  Upgrade to Pro or Business to delete, manage, and create more.
                </p>

                {/* Action Buttons */}
                <div className="flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      handleClose();
                      onUpgrade();
                    }}
                    className="w-full py-2.5 sm:py-3 px-4 rounded-[10px] bg-[#3d7bff] hover:bg-[#326ee8] text-white font-semibold text-xs sm:text-sm transition-all shadow-sm active:scale-[0.99] text-center flex items-center justify-center gap-1.5"
                  >
                    <span>See Pro plans</span>
                    <ArrowUpRight size={15} />
                  </button>

                  <button
                    type="button"
                    onClick={handleClose}
                    className="w-full py-2.5 px-4 rounded-[10px] bg-[#1a1d26] hover:bg-[#222734] border border-[#262c3a] text-[#d1d5db] hover:text-white font-medium text-xs sm:text-sm transition-colors text-center"
                  >
                    Keep strategy
                  </button>
                </div>
              </div>
            ) : isUpgradeFromFree ? (
              /* Free Plan Guidance Modal - No dead end */
              <div className="bg-[#12151c] rounded-[18px] p-6 sm:p-7 max-w-[440px] w-full border border-[#222836] shadow-2xl shadow-black/80 relative text-left">
                {/* Close Button */}
                <button
                  onClick={handleClose}
                  className="w-7 h-7 rounded-[7px] bg-[#161a24] hover:bg-[#202634] border border-[#252c3c] text-[#9ca3af] hover:text-white flex items-center justify-center transition-colors absolute top-4 right-4"
                  aria-label="Close"
                >
                  <X size={14} />
                </button>

                {/* Title */}
                <h2 className="text-white text-lg font-bold tracking-tight mb-2 pr-6">
                  Your free plan has 1 strategy
                </h2>

                {/* Body Text */}
                <div className="space-y-1.5 mb-6 text-[#9ca3af] text-xs sm:text-[13.5px] leading-relaxed">
                  <p>
                    You can keep testing new ideas inside{" "}
                    <span className="font-semibold text-white">
                      {currentStrategyName || "this strategy"}
                    </span>
                    .
                  </p>
                  <p>
                    Just type your next idea in the chat and we&apos;ll update it.
                  </p>
                </div>

                {/* Action Buttons: Primary & Secondary */}
                <div className="flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      handleClose();
                      onContinueInStrategy?.();
                    }}
                    className="w-full py-2.5 sm:py-3 px-4 rounded-[10px] bg-[#3d7bff] hover:bg-[#326ee8] text-white font-semibold text-xs sm:text-sm transition-all shadow-sm active:scale-[0.99] text-center"
                  >
                    Continue in this chat
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      handleClose();
                      onUpgrade();
                    }}
                    className="w-full py-2.5 px-4 rounded-[10px] bg-[#1a1d26] hover:bg-[#222734] border border-[#262c3a] text-[#d1d5db] hover:text-white font-medium text-xs sm:text-sm transition-colors text-center"
                  >
                    See Pro plans · unlimited strategies
                  </button>
                </div>
              </div>
            ) : (
              /* Higher Tier Thread Limit Modal */
              <div className="bg-[#0f1219] rounded-[18px] p-6 sm:p-7 max-w-md w-full border border-[#222836] shadow-2xl shadow-black/80 relative text-left">
                {/* Close Button */}
                <button
                  onClick={handleClose}
                  className="w-7 h-7 rounded-[7px] bg-[#161a24] hover:bg-[#202634] border border-[#252c3c] text-[#9ca3af] hover:text-white flex items-center justify-center transition-colors absolute top-4 right-4"
                  aria-label="Close"
                >
                  <X size={15} />
                </button>

                {/* Icon */}
                <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 text-[#60a5fa] flex items-center justify-center mb-4">
                  <Sparkles className="w-5 h-5" />
                </div>

                {/* Title */}
                <h2 className="text-white text-lg sm:text-xl font-bold tracking-tight mb-2">
                  {title}
                </h2>

                {/* Body Text */}
                <div className="mb-6">{bodyContent()}</div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[#1f2533]">
                  {showUpgradeButton && (
                    <button
                      className="px-4 py-2.5 rounded-[9px] bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-medium text-xs transition-all shadow-sm flex items-center gap-1.5 active:scale-[0.99]"
                      onClick={() => {
                        handleClose();
                        onUpgrade();
                      }}
                    >
                      <span>{isDeleteLocked ? "See Pro plans" : "View plan"}</span>
                      <ArrowUpRight size={14} />
                    </button>
                  )}
                  {showManageThreadsButton &&
                    !isThreadLimitPro &&
                    !isThreadLimitBusiness &&
                    onManageThreads && (
                      <button
                        className="px-3.5 py-2.5 rounded-[9px] bg-[#161a22] hover:bg-[#1e232e] border border-[#262c38] text-[#d1d5db] hover:text-white font-medium text-xs transition-colors flex items-center gap-1.5"
                        onClick={() => {
                          handleClose();
                          onManageThreads();
                        }}
                      >
                        <span>Delete thread</span>
                        <Trash2 size={14} />
                      </button>
                    )}
                  {isThreadLimitMode && (
                    <button
                      className="px-3.5 py-2.5 rounded-[9px] bg-[#161a22] hover:bg-[#1e232e] border border-[#262c38] text-[#d1d5db] hover:text-white font-medium text-xs transition-colors ml-auto"
                      onClick={handleClose}
                    >
                      Okay, Got it
                    </button>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
