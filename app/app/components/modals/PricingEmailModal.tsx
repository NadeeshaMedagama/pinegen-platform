"use client";
import React from "react";

interface PricingEmailModalProps {
  showModal: boolean;
  email: string;
  setEmail: (email: string) => void;
  errorMessage: string | null;
  attemptedSubmit: boolean;
  setErrorMessage: (error: string | null) => void;
  setAttemptedSubmit: (attempted: boolean) => void;
  setShowModal: (show: boolean) => void;
  handleContinue: () => void;
  loadingPlan: string | null;
}

export const PricingEmailModal: React.FC<PricingEmailModalProps> = ({
  showModal,
  email,
  setEmail,
  errorMessage,
  attemptedSubmit,
  setErrorMessage,
  setAttemptedSubmit,
  setShowModal,
  handleContinue,
  loadingPlan,
}) => {
  if (!showModal) return null;

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100100] p-4 overflow-y-auto overscroll-contain"
      data-modal="true"
      style={{ WebkitOverflowScrolling: "touch", touchAction: "pan-y" }}
      onClick={() => {
        setShowModal(false);
        setErrorMessage(null);
        setAttemptedSubmit(false);
      }}
    >
      <div
        className="bg-[#0f1219] rounded-[18px] max-w-md w-full p-6 sm:p-7 border border-[#222836] shadow-2xl relative text-left"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={() => {
            setShowModal(false);
            setErrorMessage(null);
            setAttemptedSubmit(false);
          }}
          className="absolute top-4 right-4 w-7 h-7 rounded-[7px] bg-[#161a24] hover:bg-[#202634] border border-[#252c3c] text-[#9ca3af] hover:text-white flex items-center justify-center transition-colors"
          aria-label="Close"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M18 6L6 18M6 6L18 18"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        <h3 className="text-base sm:text-lg font-bold mb-1.5 text-white">
          Enter your email to continue
        </h3>
        <p className="text-[#8e95a2] text-xs leading-relaxed mb-5">
          You can complete your account setup after checkout.
        </p>

        <div className="space-y-3 mb-5">
          <input
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (attemptedSubmit && errorMessage) {
                setErrorMessage(null);
              }
            }}
            placeholder="your@email.com"
            className="w-full bg-[#0c0f15] border border-[#242b3b] focus:border-[#3b82f6] rounded-[8px] px-3.5 py-2.5 text-xs text-white placeholder-[#5e6677] outline-none transition-colors"
            required
          />

          {errorMessage && attemptedSubmit && (
            <div className="text-red-400 text-xs px-1">{errorMessage}</div>
          )}
        </div>

        <button
          onClick={handleContinue}
          className="w-full bg-[#2563eb] hover:bg-[#1d4ed8] text-white rounded-[8px] py-2.5 text-xs font-semibold shadow-sm transition-colors disabled:opacity-50"
          disabled={loadingPlan !== null}
        >
          {loadingPlan ? "Processing..." : "Continue to Checkout"}
        </button>
      </div>
    </div>
  );
};
