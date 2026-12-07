"use client";

import React, { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { CircleAlert, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocalizedRoute } from "@/app/lib/useLocalizedRoute";
import { ROUTES } from "@/lib/routes";

export interface PaymentErrorModalProps {
  message: string;
  onDismiss: () => void;
  secondaryAction?: { label: string; onClick: () => void };
  /** "center" = middle of screen (e.g. /pricing, /payment). "top" = top-5 (e.g. inside /app modal). */
  position?: "center" | "top";
  /** Optional: Paddle fallback handler for the "Try Paddle" button. */
  onUsePaddle?: () => void | Promise<void>;
  /** While Paddle checkout is being prepared (e.g. API call). */
  paddleBusy?: boolean;
  /** True if we are fetching the error details. */
  isLoading?: boolean;
}

/**
 * Centered modal for payment errors. Matches app alert style, stays until
 * the user acknowledges (Dismiss or optional secondary action).
 * Locks body scroll while open. When position="top" (e.g. in /app), auto-scrolls
 * smoothly so the modal is in view. Responsive and accessible.
 */
export function PaymentErrorModal({
  message,
  onDismiss,
  secondaryAction,
  position = "center",
  onUsePaddle,
  paddleBusy = false,
  isLoading = false,
}: PaymentErrorModalProps) {
  const isTryPaddleEnabled = typeof onUsePaddle === "function";
  const modalRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const { getLocalizedRoute } = useLocalizedRoute();

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // When inside /app (position="top"), auto-scroll so the error modal is visible
  useEffect(() => {
    if (position !== "top") return;
    const t = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        window.scrollTo({ top: 0, behavior: "smooth" });
        modalRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      });
    });
    return () => cancelAnimationFrame(t);
  }, [position]);

  const positionClasses =
    position === "top"
      ? "flex items-start justify-center pt-5"
      : "flex items-center justify-center";

  const handleTryAgain = () => {
    if (isLoading) return;
    if (secondaryAction) {
      secondaryAction.onClick();
      return;
    }
    onDismiss();
  };

  const handleContactSupport = () => {
    const supportPath = getLocalizedRoute(ROUTES.SUPPORT);
    router.push(supportPath);
  };

  const handleTryPaddle = () => {
    if (!isTryPaddleEnabled || paddleBusy || isLoading) return;
    void onUsePaddle?.();
  };

  return (
    <motion.div
      ref={modalRef}
      className={`fixed inset-0 z-[100100] ${positionClasses} bg-black/70 backdrop-blur-sm p-4`}
      initial={false}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={onDismiss}
      data-modal="true"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-error-title"
      aria-describedby="payment-error-desc"
    >
      <motion.div
        className="bg-[#1F1F1F] rounded-2xl p-6 max-w-xl w-full mx-auto border border-[#2a2a2a] relative"
        initial={false}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onDismiss}
          className="absolute top-4 right-4 text-white/60 hover:text-white transition-colors"
          aria-label="Close"
        >
          <X size={20} />
        </button>
        <div className="flex justify-center mb-4">
          {isLoading ? (
            <span className="inline-block h-10 w-10 border-4 border-white/20 border-t-[#767EF6] rounded-full animate-spin" aria-hidden="true" />
          ) : (
            <CircleAlert size={40} className="text-[#D9282B]" aria-hidden />
          )}
        </div>
        <h2
          id="payment-error-title"
          className="text-xl sm:text-2xl font-bold mb-3 text-center text-white"
        >
          {isLoading ? "Checking Payment Status" : "Payment Error"}
        </h2>
        <p
          id="payment-error-desc"
          aria-live="polite"
          aria-busy={isLoading}
          className="mb-6 text-center text-base sm:text-[18px] leading-relaxed text-[#FCFAFA]"
        >
          {isLoading
            ? "We are retrieving the details of your transaction. Please wait a moment..."
            : message}
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            type="button"
            onClick={handleTryAgain}
            disabled={isLoading}
            className={`px-16 py-3 rounded-[25px] font-semibold text-white transition-opacity border border-[#3541ED] min-w-[140px] ${
              isLoading ? "opacity-50 cursor-not-allowed" : "hover:opacity-90"
            }`}
          >
            Try again
          </button>
          <button
            type="button"
            onClick={handleTryPaddle}
            disabled={!isTryPaddleEnabled || paddleBusy || isLoading}
            aria-disabled={!isTryPaddleEnabled || paddleBusy || isLoading}
            title={!isTryPaddleEnabled ? "Not available for this payment type" : undefined}
            className={`px-16 py-3 rounded-[25px] font-semibold text-white min-w-[140px] inline-flex items-center justify-center gap-2 ${
              isTryPaddleEnabled && !paddleBusy && !isLoading
                ? "bg-[#3541ED] transition-opacity hover:opacity-90"
                : "bg-[#3541ED]/50 cursor-not-allowed opacity-60"
            }`}
          >
            {paddleBusy ? (
              <>
                <span className="inline-block h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" aria-hidden="true" />
                <span>Starting…</span>
              </>
            ) : (
              "Try Paddle"
            )}
          </button>
        </div>
        <p className="mt-4 text-[16px] text-center text-white/50">
          Need help?{" "}
          <button
            type="button"
            onClick={handleContactSupport}
            className="underline text-[#767EF6] hover:text-[#a0a6ff] transition-colors"
          >
            Contact Support
          </button>
        </p>
      </motion.div>
    </motion.div>
  );
}
