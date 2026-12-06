import React, { useState, useEffect } from "react";
import { ThumbsUp, ThumbsDown } from "lucide-react";
import { RiLoopLeftLine } from "react-icons/ri";
import { motion, AnimatePresence } from "framer-motion";
import { formatRelativeTime } from "../../utils/strategySubtitle";

interface ResponseActionsProps {
  isGenerationComplete: boolean;
  isGenerating: boolean;
  initialFeedback?: 'up' | 'down' | null;
  onRetry: () => void;
  onThumbsUp: () => Promise<void>;
  onThumbsDown: () => Promise<void>;
  timestamp?: string;
}

export function formatTimeAgo(timestamp?: string | number): string {
  if (!timestamp) return "1d ago";
  const str = formatRelativeTime(timestamp);
  if (!str) return "1d ago";
  return `${str} ago`;
}

export const ResponseActions: React.FC<ResponseActionsProps> = ({
  isGenerationComplete,
  isGenerating,
  initialFeedback: feedback = null,
  onRetry,
  onThumbsUp,
  onThumbsDown,
  timestamp,
}) => {
  const [showThanks, setShowThanks] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // When parent clears feedback (undo), also hide the thanks label
  useEffect(() => {
    if (feedback === null) setShowThanks(false);
  }, [feedback]);

  // Auto-dismiss "Thanks" label after 1.5 seconds
  useEffect(() => {
    if (!showThanks) return;
    const timer = setTimeout(() => setShowThanks(false), 1500);
    return () => clearTimeout(timer);
  }, [showThanks]);

  const handleThumbsUp = async () => {
    if (isSubmitting) return;
    const isUndoing = feedback === 'up';
    setIsSubmitting(true);
    if (isUndoing) {
      setShowThanks(false);
    }
    try {
      await onThumbsUp();
      if (!isUndoing) setShowThanks(true);
    } catch {
      setShowThanks(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleThumbsDown = async () => {
    if (isSubmitting) return;
    const isUndoing = feedback === 'down';
    setIsSubmitting(true);
    if (isUndoing) {
      setShowThanks(false);
    }
    try {
      await onThumbsDown();
      if (!isUndoing) setShowThanks(true);
    } catch {
      setShowThanks(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isGenerationComplete) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="relative z-30 hover:z-[9999] focus-within:z-[9999] flex w-fit items-center gap-3 mt-3 mb-1 h-7"
    >
      {/* ── Relative timestamp (e.g. "1d ago") matching image ── */}
      {timestamp && (
        <span className="text-zinc-500 text-[11.5px] select-none font-normal shrink-0">
          {formatTimeAgo(timestamp)}
        </span>
      )}

      {/* ── Thumb icons – both always visible ── */}
      <div className="relative z-30 hover:z-[9999] flex items-center gap-2.5 text-zinc-500 opacity-80 hover:opacity-100 transition-opacity duration-200">
        {/* Good response */}
        <motion.button
          layout
          whileTap={{ scale: 0.88 }}
          onClick={handleThumbsUp}
          disabled={isSubmitting}
          aria-label={feedback === 'up' ? 'Remove Feedback' : 'Good response'}
          className={`group relative hover:z-[9999] focus:z-[9999] p-1 sm:p-0.5 rounded transition-colors duration-150 disabled:cursor-not-allowed ${feedback === 'up' ? 'text-white' : 'hover:text-white'
            }`}
        >
          <ThumbsUp
            className="w-[17px] h-[17px] min-w-[17px] min-h-[17px] sm:w-[14px] sm:h-[14px] sm:min-w-0 sm:min-h-0"
            strokeWidth={1.8}
            fill={feedback === 'up' ? 'currentColor' : 'none'}
          />
          {/* Custom Tooltip */}
          <span className="absolute bottom-full mb-1.5 left-0 2 translate-x-0 opacity-0 group-hover:opacity-100 group-focus:opacity-100 transition-opacity bg-[#1c1c1f] text-white text-xs px-2.5 py-1.5 rounded-lg whitespace-nowrap z-[9999] pointer-events-none shadow-lg border border-[#2e2e32]">
            {feedback === 'up' ? 'Remove Feedback' : 'Good response'}
          </span>
        </motion.button>

        {/* Bad response */}
        <motion.button
          layout
          whileTap={{ scale: 0.88 }}
          onClick={handleThumbsDown}
          disabled={isSubmitting}
          aria-label={feedback === 'down' ? 'Remove Feedback' : 'Bad response'}
          className={`group relative hover:z-[9999] focus:z-[9999] p-1 sm:p-0.5 rounded transition-colors duration-150 disabled:cursor-not-allowed ${feedback === 'down' ? 'text-white' : 'hover:text-white'
            }`}
        >
          <ThumbsDown
            className="w-[17px] h-[17px] min-w-[17px] min-h-[17px] sm:w-[14px] sm:h-[14px] sm:min-w-0 sm:min-h-0"
            strokeWidth={1.8}
            fill={feedback === 'down' ? 'currentColor' : 'none'}
          />
          {/* Custom Tooltip */}
          <span className="absolute bottom-full mb-1.5 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 group-focus:opacity-100 transition-opacity bg-[#1c1c1f] text-white text-xs px-2.5 py-1.5 rounded-lg whitespace-nowrap z-[9999] pointer-events-none shadow-lg border border-[#2e2e32]">
            {feedback === 'down' ? 'Remove Feedback' : 'Bad response'}
          </span>
        </motion.button>

        {/* Retry */}
        <motion.button
          layout
          whileTap={{ scale: 0.88 }}
          onClick={onRetry}
          disabled={isGenerating}
          aria-label="Retry"
          className="group relative hover:z-[9999] focus:z-[9999] p-1 sm:p-0.5 rounded hover:text-white transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <RiLoopLeftLine className="w-[17px] h-[17px] min-w-[17px] min-h-[17px] sm:w-[14px] sm:h-[14px] sm:min-w-0 sm:min-h-0" />
          {/* Custom Tooltip */}
          <span className="absolute bottom-full mb-1.5 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 group-focus:opacity-100 transition-opacity bg-[#1c1c1f] text-white text-xs px-2.5 py-1.5 rounded-lg whitespace-nowrap z-[9999] pointer-events-none shadow-lg border border-[#2e2e32]">
            Retry
          </span>
        </motion.button>
      </div>

      {/* ── "Thanks for your feedback!" – only when rated, white text, no toast ── */}
      <AnimatePresence>
        {showThanks && feedback !== null && (
          <motion.span
            key="thanks"
            initial={{ opacity: 0, x: -4 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -4 }}
            transition={{ duration: 0.2 }}
            className="ml-2 text-xs text-white whitespace-nowrap"
          >
            Thanks for your feedback!
          </motion.span>
        )}
      </AnimatePresence>
    </motion.div>
  );
};