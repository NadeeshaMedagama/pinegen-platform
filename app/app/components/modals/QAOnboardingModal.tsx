"use client";

/**
 * QAOnboardingModal
 *
 * Full-screen modal that replicates the complete onboarding flow UI exactly
 * as it appears in production — for @test.pinegen QA accounts only.
 *
 * - Uses the real OnboardingShell structure (same animations, back button, all 6 steps).
 * - Resets the Zustand onboarding store when opened so each test starts fresh.
 * - Intercepts the final "Finish" step via QAModeContext — no real API calls.
 * - Includes a quick screen-jump panel mirroring DevScreenSelector.
 */

import { useEffect, useRef, useState, createContext, useContext } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronLeft, Check, Eye, EyeOff } from "lucide-react";
import {
  ONBOARDING_QUESTION_COUNT,
  useOnboardingStore,
} from "@/app/onboarding/stores/onboardingStore";
import { OnboardingScreens } from "@/app/onboarding/components/OnboardingScreens";
import { OnboardingSkipButton } from "@/app/onboarding/components/OnboardingSkipButton";

// ─── QA Mode Context ──────────────────────────────────────────────────────────
// Signals to child components (including OnboardingContinueButton) that we are
// in QA preview mode — submit should be intercepted without real API calls.
export const QAModeContext = createContext<{
  isQAMode: boolean;
  onQAFinish: () => void;
}>({ isQAMode: false, onQAFinish: () => {} });

export function useQAMode() {
  return useContext(QAModeContext);
}

// ─── Step transition config (matches real OnboardingShell exactly) ────────────
const stepTransition = {
  duration: 0.32,
  ease: [0.32, 0.72, 0, 1] as const,
};

const stepVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 24 : -24,
    opacity: 0,
  }),
  center: { x: 0, opacity: 1 },
  exit: (direction: number) => ({
    x: direction > 0 ? -24 : 24,
    opacity: 0,
  }),
};

// ─── Screen list (mirrors DevScreenSelector) ──────────────────────────────────
const SCREENS = [
  { id: 0, label: "1. Referral Source" },
  { id: 1, label: "2. Markets" },
  { id: 2, label: "3. Trading Style" },
  { id: 3, label: "4. Trading Exp" },
  { id: 4, label: "5. PineScript Exp" },
  { id: 5, label: "6. Primary Goals" },
];

// ─── QA Success Toast ─────────────────────────────────────────────────────────
function QASuccessToast({ onDismiss }: { onDismiss: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onDismiss, 3500);
    return () => clearTimeout(timer);
  }, [onDismiss]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 10, scale: 0.97 }}
      transition={{ duration: 0.28, ease: "easeOut" }}
      className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[10001] pointer-events-none"
    >
      <div className="flex items-center gap-3 px-5 py-3.5 rounded-[14px] bg-[#0d1f14] border border-[#1b4324] shadow-2xl backdrop-blur-md">
        <div className="size-7 flex items-center justify-center rounded-full bg-[#163820] shrink-0">
          <Check strokeWidth={2.5} className="size-4 text-[#4ade80]" />
        </div>
        <div>
          <p className="text-sm font-semibold text-[#4ade80]">QA Flow Complete</p>
          <p className="text-xs text-[#9ca3af] mt-0.5">
            All 6 steps passed — no API calls made.
          </p>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Quick-Jump Panel (floating inside modal) ─────────────────────────────────
function QAScreenJumper() {
  const [collapsed, setCollapsed] = useState(false);
  const currentStep = useOnboardingStore((s) => s.step);
  const goToStep = useOnboardingStore((s) => s.goToStep);

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={() => setCollapsed(false)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-[10px] bg-[#12151b]/95 backdrop-blur-md border border-[#242933] hover:border-[#3d7bff]/60 text-white shadow-xl hover:bg-[#161a22] transition-all"
        title="Open QA screen jumper"
        aria-label="Open QA screen jumper"
      >
        <span className="bg-[#3d7bff] text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded-[4px] uppercase tracking-wider">
          QA
        </span>
        <span className="text-xs font-medium text-[#c9cdd4]">
          Jump ({currentStep + 1}/{ONBOARDING_QUESTION_COUNT})
        </span>
        <Eye className="size-3.5 text-[#8e95a2] ml-0.5" />
      </button>
    );
  }

  return (
    <div className="w-60 rounded-[14px] bg-[#0f1219]/95 backdrop-blur-md border border-[#222836] p-3 text-white shadow-2xl">
      {/* Header */}
      <div className="flex items-center justify-between pb-2.5 border-b border-[#1f2533]">
        <div className="flex items-center gap-2">
          <span className="bg-[#3d7bff] text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded-[4px] uppercase tracking-wider">
            QA
          </span>
          <span className="font-semibold text-xs text-white">Screen Jump</span>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed(true)}
          title="Collapse"
          aria-label="Collapse screen jumper"
          className="p-1 rounded-[6px] hover:bg-[#1a202c] text-[#8e95a2] hover:text-white transition-colors"
        >
          <EyeOff className="size-3.5" />
        </button>
      </div>

      {/* Active step indicator */}
      <div className="flex items-center justify-between py-2 text-[11px] font-medium">
        <span className="text-[#8e95a2]">Active:</span>
        <span className="text-[#7ab0ff] font-bold">
          {currentStep + 1} / {ONBOARDING_QUESTION_COUNT}
        </span>
      </div>

      {/* Screen buttons */}
      <div className="flex flex-col gap-1.5">
        {SCREENS.map((screen) => {
          const isActive = currentStep === screen.id;
          return (
            <button
              key={screen.id}
              type="button"
              onClick={() => goToStep(screen.id)}
              className={`w-full text-left px-3 py-2 rounded-[8px] text-xs font-medium flex items-center justify-between transition-all duration-150 ${
                isActive
                  ? "bg-[#182338] text-white font-semibold border border-[#3d7bff] shadow-sm"
                  : "bg-[#15191f] hover:bg-[#1a202c] text-[#c9cdd4] border border-[#242933]"
              }`}
            >
              <span>{screen.label}</span>
              {isActive && (
                <span className="size-1.5 bg-[#3d7bff] rounded-full shadow-sm shrink-0 ml-1.5" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─── Inner Shell ──────────────────────────────────────────────────────────────
// Replicates OnboardingShell exactly: same animations, back button, step screens.
function QAOnboardingInnerShell() {
  const step = useOnboardingStore((s) => s.step);
  const goPrevStep = useOnboardingStore((s) => s.prevStep);
  const showBack = step > 0 && step < ONBOARDING_QUESTION_COUNT;

  const prevStepRef = useRef(step);
  const directionRef = useRef(1);

  if (step !== prevStepRef.current) {
    directionRef.current = step > prevStepRef.current ? 1 : -1;
    prevStepRef.current = step;
  }

  useEffect(() => {
    const el = document.getElementById("qa-onboarding-scroll-area");
    if (el) el.scrollTop = 0;
  }, [step]);

  const progressPercent = Math.min(
    100,
    Math.round(((step + 1) / ONBOARDING_QUESTION_COUNT) * 100),
  );

  return (
    <div className="flex min-h-full flex-col bg-[#0e1013] text-white">
      {/* Top Workspace-Style Navigation Bar */}
      <header className="h-[48px] bg-[#12151b] border-b border-[#1f242d] px-4 sm:px-6 flex items-center justify-between gap-3 w-full flex-shrink-0 z-40 select-none">
        {/* Left: Back button or PineGen Brand */}
        <div className="flex items-center gap-2 min-w-0">
          {showBack ? (
            <button
              type="button"
              onClick={goPrevStep}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[8px] bg-[#161a22] hover:bg-[#1e232e] border border-[#262c38] hover:border-[#363d4d] text-[#c9cdd4] hover:text-white text-xs font-medium transition-colors"
              aria-label="Go to previous step"
            >
              <ChevronLeft className="size-4 text-[#8e95a2]" />
              <span>Back</span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-2 text-[#9ca3af] select-none">
              <img
                src="/logo-icon-transparent.png"
                alt="PineGen"
                className="w-4 h-4 object-contain"
              />
              <span className="text-[12.5px] font-semibold text-white tracking-tight">
                PineGen AI
              </span>
            </div>
          )}
        </div>

        {/* Center: Step Badge */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#7ab0ff] bg-[#182133] border border-[#26354f] px-2.5 py-0.5 rounded-[6px]">
            Step {step + 1} of {ONBOARDING_QUESTION_COUNT}
          </span>
        </div>

        {/* Right: Skip button */}
        <div className="flex items-center">
          <OnboardingSkipButton />
        </div>
      </header>

      {/* Progress Bar under Header */}
      <div className="w-full h-[2px] bg-[#1f242d] relative overflow-hidden flex-shrink-0">
        <motion.div
          className="h-full bg-[#3d7bff]"
          initial={false}
          animate={{ width: `${progressPercent}%` }}
          transition={{ duration: 0.3, ease: "easeInOut" }}
        />
      </div>

      <div
        id="qa-onboarding-scroll-area"
        className="flex-1 flex flex-col justify-center items-center w-full px-4 sm:px-6 py-8 sm:py-12 relative overflow-y-auto"
      >
        <div className="w-full max-w-[760px] mx-auto flex flex-col items-center">
          <div className="w-full">
            <AnimatePresence mode="wait" custom={directionRef.current}>
              <motion.div
                key={step}
                custom={directionRef.current}
                variants={stepVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={stepTransition}
                className="w-full"
              >
                <OnboardingScreens step={step} />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main Modal ───────────────────────────────────────────────────────────────
interface QAOnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function QAOnboardingModal({ isOpen, onClose }: QAOnboardingModalProps) {
  const [showSuccessToast, setShowSuccessToast] = useState(false);
  const [mounted, setMounted] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Mount guard for SSR — portal requires document.body
  useEffect(() => {
    setMounted(true);
  }, []);

  // Reset store and clear success state whenever the modal is opened
  useEffect(() => {
    if (isOpen) {
      useOnboardingStore.getState().reset();
      setShowSuccessToast(false);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    }
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [isOpen]);

  // Prevent body scroll while modal is open
  useEffect(() => {
    if (!mounted) return;
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen, mounted]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  const handleQAFinish = () => {
    setShowSuccessToast(true);
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      setShowSuccessToast(false);
      onClose();
    }, 4000);
  };

  if (!mounted) return null;

  return createPortal(
    <QAModeContext.Provider
      value={{ isQAMode: true, onQAFinish: handleQAFinish }}
    >
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              key="qa-modal-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-[9998] bg-black/70 backdrop-blur-sm"
              onClick={onClose}
              aria-hidden="true"
            />

            {/* Full-screen modal panel */}
            <motion.div
              key="qa-modal-panel"
              initial={{ opacity: 0, scale: 0.98, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 8 }}
              transition={{ duration: 0.24, ease: [0.32, 0.72, 0, 1] }}
              className="fixed inset-0 z-[9999] flex flex-col overflow-hidden bg-[#0e1013]"
              role="dialog"
              aria-modal="true"
              aria-label="QA Onboarding Flow Preview"
            >
              {/* Modal Top bar */}
              <div className="h-[46px] flex items-center justify-between px-4 bg-[#12151b] border-b border-[#1f242d] shrink-0 z-10 select-none">
                {/* Left: badge + label + status pill */}
                <div className="flex items-center gap-2.5">
                  <span className="bg-[#3d7bff] text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded-[4px] uppercase tracking-wider">
                    QA
                  </span>
                  <span className="text-xs font-semibold text-white">
                    Onboarding Preview
                  </span>
                  <span className="text-[11px] font-mono text-[#8e95a2] bg-[#161a22] border border-[#242933] rounded-[6px] px-2 py-0.5">
                    Frontend only
                  </span>
                </div>

                {/* Right: close button */}
                <button
                  type="button"
                  onClick={onClose}
                  className="w-7 h-7 rounded-[7px] bg-[#161a24] hover:bg-[#202634] border border-[#252c3c] text-[#9ca3af] hover:text-white flex items-center justify-center transition-colors"
                  aria-label="Close QA onboarding modal"
                >
                  <X className="size-4" />
                </button>
              </div>

              {/* Scrollable onboarding content */}
              <div className="flex-1 overflow-y-auto relative">
                <QAOnboardingInnerShell />
              </div>

              {/* Floating screen-jump panel — bottom-left inside modal */}
              <div className="fixed bottom-6 left-6 z-[10000]">
                <QAScreenJumper />
              </div>
            </motion.div>

            {/* QA completion toast */}
            <AnimatePresence>
              {showSuccessToast && (
                <QASuccessToast onDismiss={() => setShowSuccessToast(false)} />
              )}
            </AnimatePresence>
          </>
        )}
      </AnimatePresence>
    </QAModeContext.Provider>,
    document.body,
  );
}
