"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { CircleCheck, ThumbsDown, ThumbsUp, X } from "lucide-react";
import { FeedbackAnchoredLayer } from "./FeedbackAnchoredLayer";
import { FeedbackModalShell } from "./FeedbackModalShell";
import { submitFeedbackEvent } from "./api";

interface StrategySimpleFeedbackProps {
  userEmail?: string;
  sessionId: string;
  onComplete: () => void;
}

type SimpleStep = "initial" | "thank-you" | "closed";

export function StrategySimpleFeedback({
  userEmail,
  sessionId,
  onComplete,
}: StrategySimpleFeedbackProps) {
  const [step, setStep] = useState<SimpleStep>("initial");

  const save = async (action_type: "THUMBS_UP" | "THUMBS_DOWN" | "CLOSE") => {
    await submitFeedbackEvent({
      user_email: userEmail || null,
      feedback_type: "STRATEGY_SIMPLE",
      action_type,
      message: null,
      session_id: sessionId,
    });
  };


  useEffect(() => {
    if (step !== "thank-you") return;
    const timeoutId = window.setTimeout(async () => {
      await save("CLOSE");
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
        cardClassName="!bg-[#0f1219] !border-[#222836] p-0 overflow-hidden shadow-2xl"
      >
        <div className="flex items-center px-4 py-3">
          <CircleCheck className="w-5 h-5 text-emerald-400 shrink-0 mr-3" />
          <p className="text-white text-xs sm:text-sm font-medium">
            Did this strategy match your expectations?
          </p>
          <div className="ml-auto flex items-center gap-2 text-[#8e95a2]">
            <button
              type="button"
              className="inline-flex items-center justify-center w-8 h-8 rounded-[7px] bg-[#0c0f15] border border-[#242b3b] hover:border-[#2d3a54] hover:bg-[#182133] hover:text-[#7ab0ff] transition-colors"
              onClick={async () => {
                await save("THUMBS_UP");
                setStep("thank-you");
              }}
              aria-label="Thumbs up"
            >
              <ThumbsUp className="w-4 h-4" />
            </button>
            <button
              type="button"
              className="inline-flex items-center justify-center w-8 h-8 rounded-[7px] bg-[#0c0f15] border border-[#242b3b] hover:border-[#2d3a54] hover:bg-[#182133] hover:text-[#7ab0ff] transition-colors"
              onClick={async () => {
                await save("THUMBS_DOWN");
                setStep("thank-you");
              }}
              aria-label="Thumbs down"
            >
              <ThumbsDown className="w-4 h-4" />
            </button>
          </div>
          <div className="self-stretch border-l border-[#1f2533] mx-3" />
          <button
            type="button"
            className="inline-flex items-center justify-center w-7 h-7 rounded-[7px] text-[#8e95a2] hover:text-white hover:bg-[#161a24] transition-colors"
            onClick={() => {
              setStep("closed");
              onComplete();
            }}
            aria-label="Close feedback"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </FeedbackModalShell>

      <AnimatePresence mode="wait">
        {step === "thank-you" ? (
          <FeedbackAnchoredLayer
            key="strategy-simple-thank-you"
            anchorToInputArea
          >
            <div className="max-w-[260px] mx-auto rounded-[12px] border border-[#222836] bg-[#0f1219] py-2.5 px-3.5 shadow-xl pointer-events-auto">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-emerald-400">
                  <CircleCheck className="w-4 h-4 shrink-0" />
                  <p className="text-xs text-white font-medium">
                    Thanks for your feedback!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await save("CLOSE");
                    setStep("closed");
                    onComplete();
                  }}
                  className="inline-flex items-center justify-center w-5 h-5 rounded-[5px] text-[#8e95a2] hover:text-white hover:bg-[#161a24] transition-colors shrink-0"
                  aria-label="Close feedback"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </FeedbackAnchoredLayer>
        ) : null}
      </AnimatePresence>
    </>
  );
}
