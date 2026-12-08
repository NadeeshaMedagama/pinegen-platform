"use client";

import { ChevronLeft } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef } from "react";
import {
  ONBOARDING_QUESTION_COUNT,
  useOnboardingStore,
} from "../stores/onboardingStore";
import { OnboardingScreens } from "./OnboardingScreens";
import { OnboardingSkipButton } from "./OnboardingSkipButton";

const stepTransition = {
  duration: 0.32,
  ease: [0.32, 0.72, 0, 1] as const,
};

const stepVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 24 : -24,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction > 0 ? -24 : 24,
    opacity: 0,
  }),
};

export function OnboardingShell() {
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
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [step]);

  const progressPercent = Math.min(
    100,
    Math.round(((step + 1) / ONBOARDING_QUESTION_COUNT) * 100),
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex min-h-screen flex-col bg-[#0e1013] text-white selection:bg-[#3d7bff]/30 selection:text-white"
    >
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

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col justify-center items-center w-full px-4 sm:px-6 py-8 sm:py-12 relative overflow-y-auto">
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
      </main>
    </motion.div>
  );
}
