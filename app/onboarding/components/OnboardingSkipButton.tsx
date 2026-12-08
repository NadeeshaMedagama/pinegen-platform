"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ROUTES } from "@/lib/routes";
import { isAllowedPostLoginReturnUrl } from "@/lib/postLoginReturnUrl";
import { stepAllowsSkip, getOnboardingStep } from "@/lib/onboarding/steps";
import { toCompletePayload } from "@/lib/onboarding/submit";
import { useOnboardingStore } from "../stores/onboardingStore";
import { useQAMode } from "@/app/app/components/modals/QAOnboardingModal";

/** Resolve a safe post-onboarding destination from the URL, fallback to /app. */
function resolvePostOnboardingDestination(): string {
  if (typeof window === "undefined") return ROUTES.APP;
  const returnUrl = new URLSearchParams(window.location.search).get("returnUrl");
  if (returnUrl && isAllowedPostLoginReturnUrl(returnUrl)) {
    return returnUrl;
  }
  return ROUTES.APP;
}

/**
 * "Skip" button — skips the current step and moves to the next.
 * Placed in the OnboardingShell top-right header, matching dashboard toolbar actions.
 * If on the final step, skipping completes the flow (saving skipped fields as empty).
 */
export function OnboardingSkipButton() {
  const step = useOnboardingStore((s) => s.step);
  const isSubmitting = useOnboardingStore((s) => s.isSubmitting);
  const setIsSubmitting = useOnboardingStore((s) => s.setIsSubmitting);
  const getFormState = useOnboardingStore((s) => s.getFormState);
  const markStepSkipped = useOnboardingStore((s) => s.markStepSkipped);

  const [isSkipping, setIsSkipping] = useState(false);
  const router = useRouter();
  const { isQAMode, onQAFinish } = useQAMode();

  // Guard: only render when this step is marked skippable
  if (!stepAllowsSkip(step)) {
    return null;
  }

  const handleSkip = async () => {
    if (isSkipping || isSubmitting) return;

    const stepDef = getOnboardingStep(step);
    if (stepDef) markStepSkipped(stepDef.id);

    // Last step: skipping means completing the flow
    if (isQAMode) {
      onQAFinish();
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/onboarding/complete", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(toCompletePayload(getFormState())),
      });

      if (!res.ok) {
        setIsSubmitting(false);
        return;
      }

      fetch("/api/onboarding/track-progress", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ step: "completed", action: "skip" }),
      }).catch(() => {});

      router.push(resolvePostOnboardingDestination());
    } catch {
      setIsSubmitting(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleSkip}
      disabled={isSkipping || isSubmitting}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-[#161a22] hover:bg-[#1e232e] border border-[#262c38] hover:border-[#363d4d] text-[#8e95a2] hover:text-white text-xs font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed select-none"
      aria-label="Skip this step"
    >
      {isSubmitting ? (
        <span
          className="inline-block h-3.5 w-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin shrink-0"
          aria-hidden
        />
      ) : null}
      <span>{isSubmitting ? "Finishing..." : "Skip"}</span>
    </button>
  );
}
