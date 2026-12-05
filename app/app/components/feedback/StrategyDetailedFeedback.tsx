"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { CircleCheck, ThumbsDown, ThumbsUp } from "lucide-react";
import { FeedbackAnchoredLayer } from "./FeedbackAnchoredLayer";
import { FeedbackModalShell } from "./FeedbackModalShell";
import { submitFeedbackEvent } from "./api";
import { FeedbackActionType } from "./types";

interface StrategyDetailedFeedbackProps {
  userEmail?: string;
  sessionId: string;
  onComplete: () => void;
}

type DetailedStep = "initial" | "tell-more" | "thank-you" | "closed";

export function StrategyDetailedFeedback({
  userEmail,
  sessionId,
  onComplete,
}: StrategyDetailedFeedbackProps) {
  const [step, setStep] = useState<DetailedStep>("initial");
  const [selectedAction, setSelectedAction] = useState<
    "THUMBS_UP" | "THUMBS_DOWN" | null
  >(null);
  const [message, setMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const isThumbsDown = selectedAction === "THUMBS_DOWN";
  const canSubmit = useMemo(() => message.trim().length >= 4, [message]);

  const save = async (
    actionType: FeedbackActionType,
    customMessage?: string,
  ) => {
    setIsSaving(true);
    try {
      await submitFeedbackEvent({
        user_email: userEmail || null,
        feedback_type: "STRATEGY_DETAILED",
        action_type: actionType,
        message: customMessage ?? null,
        decision: selectedAction,
        session_id: sessionId,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleThumb = (action: "THUMBS_UP" | "THUMBS_DOWN") => {
    setSelectedAction(action);
    setStep("tell-more");
  };

  const handleSubmit = async () => {
    if (!canSubmit) return;
    await save("SUBMIT", message.trim());
    setStep("thank-you");
  };

  const handleSkip = async () => {
    await save("SKIP");
    setStep("thank-you");
  };

  useEffect(() => {
    if (step !== "thank-you") return;
    const timeoutId = window.setTimeout(() => {
      setStep("closed");
      onComplete();
    }, 3000);
    return () => window.clearTimeout(timeoutId);
  }, [step, onComplete]);

  if (step === "closed") return null;

  return (
    <>
      <FeedbackModalShell
        isOpen={step === "initial"}
        anchorToInputArea
        cardClassName="!bg-[#0f1219] !border-[#222836] shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <div>
            <h3 className="text-sm font-semibold text-white">
              Are these strategies matching your expectations?
            </h3>
            <p className="text-xs text-[#8e95a2] mt-0.5 leading-snug">
              Your feedback helps us improve strategy generations
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleThumb("THUMBS_UP")}
              disabled={isSaving}
              aria-label="Thumbs up"
              className="inline-flex items-center justify-center w-8 h-8 rounded-[7px] bg-[#0c0f15] border border-[#242b3b] hover:border-[#2d3a54] hover:bg-[#182133] text-[#8e95a2] hover:text-[#7ab0ff] transition-colors"
            >
              <ThumbsUp className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleThumb("THUMBS_DOWN")}
              disabled={isSaving}
              aria-label="Thumbs down"
              className="inline-flex items-center justify-center w-8 h-8 rounded-[7px] bg-[#0c0f15] border border-[#242b3b] hover:border-[#2d3a54] hover:bg-[#182133] text-[#8e95a2] hover:text-[#7ab0ff] transition-colors"
            >
              <ThumbsDown className="w-4 h-4" />
            </button>
          </div>
        </div>
      </FeedbackModalShell>

      <FeedbackModalShell
        isOpen={step === "tell-more"}
        anchorToInputArea
        cardClassName="!bg-[#0f1219] !border-[#222836] p-5 sm:p-6 shadow-2xl"
      >
        <div className="mb-3">
          <h3 className="text-base font-bold text-white mb-1">
            Thank you for your feedback!
          </h3>
          <p className="text-xs text-[#8e95a2]">Tell us more</p>
        </div>
        <div className="w-full mt-2 rounded-[8px] bg-[#0c0f15] border border-[#242b3b] focus-within:border-[#3b82f6] p-3 min-h-[100px] flex flex-col transition-colors">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Comments (optional)"
            className="h-full flex-1 w-full bg-transparent text-xs text-white placeholder:text-[#5e6677] outline-none resize-none"
          />
        </div>
        <div className="mt-4 flex items-center justify-end gap-2.5 pt-3 border-t border-[#1f2533]">
          <button
            type="button"
            onClick={handleSkip}
            disabled={isSaving}
            className="px-4 py-2 rounded-[8px] bg-[#161a22] hover:bg-[#1e232e] border border-[#262c38] text-[#d1d5db] text-xs font-medium transition-colors"
          >
            Skip
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!canSubmit || isSaving}
            className="px-5 py-2 rounded-[8px] bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-semibold transition-colors disabled:opacity-40 disabled:hover:bg-[#2563eb] shadow-sm"
          >
            Submit
          </button>
        </div>
      </FeedbackModalShell>

      <AnimatePresence mode="wait">
        {step === "thank-you" ? (
          <FeedbackAnchoredLayer
            key="strategy-detailed-thank-you"
            anchorToInputArea
          >
            <div className="max-w-[260px] mx-auto rounded-[12px] border border-[#222836] bg-[#0f1219] py-2.5 px-3.5 shadow-xl pointer-events-auto">
              <div className="flex items-center justify-center gap-2 text-emerald-400">
                <CircleCheck className="w-4 h-4 shrink-0" />
                <span className="text-xs font-medium text-white text-center leading-tight">
                  Thanks again for your feedback.
                </span>
              </div>
            </div>
          </FeedbackAnchoredLayer>
        ) : null}
      </AnimatePresence>
    </>
  );
}
