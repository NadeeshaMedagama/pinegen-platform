"use client";

import React, { useEffect, useMemo, useState } from "react";
import { CircleCheck } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { FeedbackModalShell } from "./FeedbackModalShell";
import { submitFeedbackEvent } from "./api";
import { FeedbackCategory } from "./types";

interface PageFeedbackProps {
  userEmail?: string;
  sessionId: string;
  onComplete: () => void;
}

const categoryOptions: Array<{ label: string; value: FeedbackCategory }> = [
  { label: "Suggestion", value: "Suggestion" },
  { label: "Something is not quite right", value: "Issue" },
  { label: "Compliment", value: "Compliment" },
];

export function PageFeedback({
  userEmail,
  sessionId,
  onComplete,
}: PageFeedbackProps) {
  const [rating, setRating] = useState<number | null>(null);
  const [category, setCategory] = useState<FeedbackCategory>(null);
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [closed, setClosed] = useState(false);
  const [showRatingPulse, setShowRatingPulse] = useState(false);
  const [showCategoryPulse, setShowCategoryPulse] = useState(false);
  const [showMessagePulse, setShowMessagePulse] = useState(false);

  const emojis = ["😞", "😕", "😐", "🙂", "😄"];

  useEffect(() => {
    if (!submitted) return;
    const timer = window.setTimeout(() => {
      setClosed(true);
      onComplete();
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [submitted, onComplete]);

  if (closed) return null;

  if (submitted) {
    return (
      <AnimatePresence mode="wait">
        <motion.div
          key="page-feedback-thank-you"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.2 }}
          className="absolute left-0 right-0 lg:bottom-[200px] md:bottom-[150px] bottom-[130px] z-[90] w-full max-w-4xl mx-auto px-3 sm:px-4 pointer-events-none"
        >
          <div className="max-w-[260px] mx-auto rounded-[12px] border border-[#222836] bg-[#0f1219] py-2.5 px-3.5 shadow-xl pointer-events-auto">
            <div className="flex items-center justify-center gap-2 text-emerald-400">
              <CircleCheck className="w-4 h-4 shrink-0" />
              <p className="text-xs font-medium text-white leading-tight">
                Thanks for your feedback.
              </p>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    );
  }

  return (
    <FeedbackModalShell
      isOpen
      title="Your feedback"
      anchorClassName="!bottom-[150px] md:!bottom-[130px] lg:!bottom-[130px]"
      cardClassName="!bg-[#0f1219] !border-[#222836] p-0 max-h-[min(700px,calc(100dvh-190px))] overflow-y-auto overflow-x-hidden overscroll-contain shadow-2xl"
      headerClassName="px-5 pt-5 pb-3 mb-0"
      titleClassName="!text-base sm:!text-lg !font-bold text-white"
      closeButtonClassName="!text-[#8e95a2] hover:!text-white"
      onClose={async () => {
        await submitFeedbackEvent({
          user_email: userEmail || null,
          feedback_type: "PAGE_FEEDBACK",
          action_type: "CLOSE",
          rating: null,
          category: null,
          message: null,
          session_id: sessionId,
        });
        setClosed(true);
        onComplete();
      }}
    >
      <div className="px-5 pb-5">
        <div className="border-t border-[#1f2533] mb-4 sm:mb-5" />

        <div className="space-y-3 text-center">
          <p className="text-xs text-[#8e95a2]">
            We would like your feedback to improve PineGen AI.
          </p>
          <p className="text-xs sm:text-sm font-medium text-[#d1d5db]">
            What is your opinion of this page?
          </p>
          <div className="flex items-center justify-center gap-2.5 sm:gap-3.5 pt-1">
            {emojis.map((emoji, index) => {
              const value = index + 1;
              const active = rating === value;
              return (
                <button
                  key={value}
                  type="button"
                  className={`w-10 h-10 sm:w-11 sm:h-11 text-base sm:text-lg rounded-[10px] border transition-colors flex items-center justify-center ${
                    active
                      ? "bg-[#182133] border-[#2563eb] text-white shadow-sm"
                      : showRatingPulse
                        ? "bg-[#0c0f15] border-[#2563eb] shadow-[0_0_0_2px_rgba(37,99,235,0.3)]"
                        : "bg-[#0c0f15] border-[#242b3b] hover:border-[#3b82f6]"
                  }`}
                  onClick={() => setRating(value)}
                  aria-label={`Rate ${value}`}
                >
                  {emoji}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5 border-t border-[#1f2533] pt-4">
          <p className="text-xs sm:text-sm text-[#d1d5db] font-medium mb-2.5">
            Please select your feedback category below (optional):
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {categoryOptions.map((option) => (
              <button
                key={option.label}
                type="button"
                onClick={() => setCategory(option.value)}
                className={`px-3 py-2 rounded-[8px] text-xs font-medium border transition-colors text-center ${
                  category === option.value
                    ? "bg-[#182133] text-[#7ab0ff] border-[#2563eb]"
                    : showCategoryPulse
                      ? "bg-[#0c0f15] text-[#d1d5db] border-[#2563eb] shadow-[0_0_0_2px_rgba(37,99,235,0.3)]"
                      : "bg-[#0c0f15] text-[#d1d5db] border-[#242b3b] hover:border-[#3b82f6]"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div
          className={`mt-4 transition-all ${
            showMessagePulse ? "animate-pulse" : ""
          }`}
        >
          <label className="block text-xs sm:text-sm text-[#d1d5db] font-medium mb-1.5">
            Please leave your comments below:
          </label>
          <div className="w-full mt-1.5 rounded-[8px] bg-[#0c0f15] border border-[#242b3b] focus-within:border-[#3b82f6] p-3 min-h-[90px] flex flex-col transition-colors">
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="h-full flex-1 w-full bg-transparent text-xs text-white placeholder:text-[#5e6677] outline-none resize-none"
              placeholder="Tell us what you liked or how we can improve..."
            />
          </div>
        </div>

        <div className="flex justify-end mt-4 pt-3 border-t border-[#1f2533]">
          <button
            type="button"
            onClick={async () => {
              const missingRating = !rating;
              if (missingRating) {
                setShowRatingPulse(true);
                window.setTimeout(() => setShowRatingPulse(false), 700);
                return;
              }

              await submitFeedbackEvent({
                user_email: userEmail || null,
                feedback_type: "PAGE_FEEDBACK",
                action_type: "SUBMIT",
                rating,
                category,
                message: message.trim() || null,
                session_id: sessionId,
              });
              setSubmitted(true);
            }}
            className="px-5 py-2 rounded-[8px] bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-semibold shadow-sm transition-colors"
          >
            Send Feedback
          </button>
        </div>
      </div>
    </FeedbackModalShell>
  );
}
