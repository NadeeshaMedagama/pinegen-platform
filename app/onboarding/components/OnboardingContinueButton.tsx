"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ROUTES } from "@/lib/routes";
import { isAllowedPostLoginReturnUrl } from "@/lib/postLoginReturnUrl";
import { toCompletePayload } from "@/lib/onboarding/submit";
import { canProceedFromStep } from "@/lib/onboarding/validation";
import { getOnboardingStep } from "@/lib/onboarding/steps";
import { useOnboardingStore } from "../stores/onboardingStore";
import { useQAMode } from "@/app/app/components/modals/QAOnboardingModal";

/** Read a safe post-onboarding destination from the current URL, else fall back to /app. */
function resolvePostOnboardingDestination(): string {
  if (typeof window === "undefined") return ROUTES.APP;
  const returnUrl = new URLSearchParams(window.location.search).get("returnUrl");
  if (returnUrl && isAllowedPostLoginReturnUrl(returnUrl)) {
    return returnUrl;
  }
  return ROUTES.APP;
}

type OnboardingContinueButtonProps = {
  /** Override disabled state (rare; prefer shared step validation). */
  disabled?: boolean;
  label?: string;
  disabledLabel?: string;
  onClick?: () => void;
};

/**
 * Primary CTA for each onboarding step.
 * Validation rules live in `lib/onboarding/validation.ts` (shared with API schema).
 */
export function OnboardingContinueButton({
  disabled,
  label = "Continue",
  disabledLabel,
  onClick,
}: OnboardingContinueButtonProps) {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const step = useOnboardingStore((s) => s.step);
  const isSubmitting = useOnboardingStore((s) => s.isSubmitting);
  const nextStep = useOnboardingStore((s) => s.nextStep);
  const setIsSubmitting = useOnboardingStore((s) => s.setIsSubmitting);
  const getFormState = useOnboardingStore((s) => s.getFormState);
  const markStepCompleted = useOnboardingStore((s) => s.markStepCompleted);
  const router = useRouter();
  const { isQAMode, onQAFinish } = useQAMode();

  const canProceed = useOnboardingStore((s) =>
    canProceedFromStep(s.step, {
      tradingExperience: s.tradingExperience,
      pineScriptExperience: s.pineScriptExperience,
      goals: s.goals,
      customGoal: s.customGoal,
      markets: s.markets,
      customMarket: s.customMarket,
      tradingStyle: s.tradingStyle,
      customTradingStyle: s.customTradingStyle,
      referralSources: s.referralSources,
      completedSteps: s.completedSteps,
      skippedSteps: s.skippedSteps,
    }),
  );
  const isDisabled = disabled ?? !canProceed;
  const isLastQuestion = step === 5;
  const isFinishing = isSubmitting && isLastQuestion;
  const defaultLabel = isLastQuestion ? "Finish & Start Generating" : label;
  const buttonLabel = isFinishing
    ? "Submitting..."
    : isDisabled && disabledLabel
      ? disabledLabel
      : defaultLabel;

  const handleClick = () => {
    if (isDisabled || isSubmitting) return;
    setSubmitError(null);
    if (onClick) {
      onClick();
      return;
    }

    const stepDef = getOnboardingStep(step);
    if (stepDef) markStepCompleted(stepDef.id);

    if (step === 5) {
      // QA modal: intercept submission — no real API call.
      if (isQAMode) {
        onQAFinish();
        return;
      }
      if (
        typeof window !== "undefined" &&
        window.location.pathname.includes("/preview")
      ) {
        alert("Preview complete! Form answers captured in Zustand store.");
        return;
      }
      void submitOnboardingAndGoToApp();
      return;
    }
    nextStep();
  };

  async function submitOnboardingAndGoToApp() {
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch("/api/onboarding/complete", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(toCompletePayload(getFormState())),
      });

      if (!res.ok) {
        let message = "We couldn't save your answers. Please try again.";
        try {
          const errBody = (await res.json()) as { error?: string };
          if (typeof errBody.error === "string" && errBody.error.length > 0) {
            message = errBody.error;
          }
        } catch {
          /* keep default */
        }
        setSubmitError(message);
        setIsSubmitting(false);
        return;
      }

      // Fire-and-forget: mark onboarding tracking status as completed
      fetch("/api/onboarding/track-progress", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ step: "completed", action: "ping" }),
      }).catch(() => {});

      router.push(resolvePostOnboardingDestination());
    } catch {
      setSubmitError(
        "We couldn't reach the server. Check your connection and try again.",
      );
      setIsSubmitting(false);
    }
  }

  return (
    <div className="w-full">
      <button
        type="button"
        onClick={handleClick}
        disabled={isDisabled || isSubmitting}
        aria-disabled={isDisabled || isSubmitting}
        aria-busy={isFinishing}
        className={`flex items-center justify-center gap-2 text-[14px] sm:text-[15px] font-semibold
            w-full py-3 px-6 rounded-[10px] border transition-all duration-150 ease-out text-center select-none
            ${
              isFinishing
                ? "text-white border-[#3d7bff] bg-[#3d7bff]/90 opacity-90 cursor-wait shadow-sm"
                : isDisabled || isSubmitting
                  ? "bg-[#15191f] border-[#242933] text-[#5e6677] cursor-not-allowed"
                  : "text-white border-[#3d7bff] bg-[#3d7bff] hover:bg-[#326ee8] shadow-[0_2px_12px_rgba(61,123,255,0.25)] hover:shadow-[0_4px_16px_rgba(61,123,255,0.35)] cursor-pointer"
            }`}
      >
        {isFinishing ? (
          <span
            className="inline-block h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin shrink-0"
            aria-hidden
          />
        ) : null}
        <span>{buttonLabel}</span>
      </button>
      {submitError ? (
        <div
          className="mt-3 flex items-center justify-center gap-2 p-2.5 rounded-[8px] bg-red-950/40 border border-red-800/40 text-xs text-red-300"
          role="alert"
        >
          <span>{submitError}</span>
        </div>
      ) : null}
    </div>
  );
}
