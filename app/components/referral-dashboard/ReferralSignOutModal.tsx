"use client";

import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useSafeTranslation } from "@/app/lib/useSafeTranslation";

interface ReferralSignOutModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  confirming?: boolean;
}

const ReferralSignOutModal: React.FC<ReferralSignOutModalProps> = ({
  open,
  onClose,
  onConfirm,
  confirming = false,
}) => {
  const { getTranslation } = useSafeTranslation("Referrals.dashboard.signOut");
  const [mounted, setMounted] = React.useState(false);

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

  return createPortal(
    <div
      className="fixed inset-0 z-[99999] flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="referral-sign-out-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[560px] rounded-2xl border border-[#2a2a2a] bg-[#1a1a1a] px-6 py-7 sm:px-10 sm:py-9 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          disabled={confirming}
          className="absolute top-5 right-5 p-1 text-[#FCFAFA]/50 hover:text-[#FCFAFA] transition-colors disabled:opacity-50"
          aria-label={getTranslation("close", "Close")}
        >
          <X size={22} strokeWidth={1.75} />
        </button>

        <div className="flex flex-col items-center text-center">
          <h2
            id="referral-sign-out-title"
            className="text-[#FFFFFF] font-bold text-2xl sm:text-[28px] leading-tight px-8 sm:px-12 mb-5 max-w-lg"
          >
            {getTranslation("title", "Sign out of Affiliate Section?")}
          </h2>

          <p className="text-[#FFFFFF] text-base sm:text-lg leading-relaxed mb-10 max-w-lg px-2">
            {getTranslation(
              "description",
              "Are you sure you want to sign out of the affiliate section? You can sign back in anytime to access your referral dashboard and rewards.",
            )}
          </p>

          <div className="flex flex-col-reverse sm:flex-row items-center justify-center gap-3 sm:gap-4 w-full">
            <button
              type="button"
              onClick={onClose}
              disabled={confirming}
              className="w-full sm:w-auto sm:min-w-[200px] px-6 py-3.5 rounded-[20px] border border-[#3541ED] bg-transparent text-[#FCFAFA] text-sm font-semibold hover:bg-white/5 transition-colors disabled:opacity-60"
            >
              {getTranslation("stay", "No, Stay Here")}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={confirming}
              className="w-full sm:w-auto sm:min-w-[200px] px-6 py-3.5 rounded-[20px] bg-[#3541ED] text-white text-sm font-semibold hover:bg-[#3541ED]/90 transition-colors disabled:opacity-60"
            >
              {confirming
                ? getTranslation("signingOut", "Signing out…")
                : getTranslation("confirm", "Yes, Cancel")}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default ReferralSignOutModal;
