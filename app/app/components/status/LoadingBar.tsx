"use client";
import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface LoadingBarProps {
  progress: number; // 0-100
  status: string;
  isVisible: boolean;
}

export const LoadingBar: React.FC<LoadingBarProps> = ({
  progress,
  status,
  isVisible,
}) => {
  const [shouldShow, setShouldShow] = useState(isVisible);
  useEffect(() => {
    if (progress >= 100) {
      setShouldShow(false);
    } else {
      setShouldShow(isVisible);
    }
  }, [progress, isVisible]);

  if (!shouldShow) return null;

  const normalizedStatus = (status || "").toLowerCase();
  const completionMessage = normalizedStatus.includes("compil")
    ? "Compilation successful"
    : "Generation completed successfully";
  const headlineStatus = status || "Processing...";

  return (
    <AnimatePresence mode="wait">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ 
          opacity: 0, 
          y: -10,
          transition: {
            duration: 0.8, // Slow, smooth fade-out over 0.8 seconds
            ease: [0.25, 0.1, 0.25, 1] // Very smooth ease-in-out curve
          }
        }}
        transition={{ 
          duration: 0.3,
          ease: [0.25, 0.46, 0.45, 0.94]
        }}
        className="w-full max-w-md"
      >
        {/* Status Text */}
        <div className="flex items-center justify-between mb-2 gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-0.5">
            <motion.p
              key={headlineStatus}
              initial={{ opacity: 0, x: -5 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.2 }}
              className={`truncate text-sm font-medium ${
                progress >= 100 ? "font-semibold text-[#22c55e]" : "text-gray-300"
              }`}
            >
              {headlineStatus}
            </motion.p>
            {progress < 100 && (
              <span className="inline-flex shrink-0 items-end gap-0.5" aria-hidden>
                {[0, 1, 2].map((i) => (
                  <motion.span
                    key={i}
                    className="inline-block h-1 w-1 rounded-full bg-gray-400"
                    animate={{
                      y: [0, -3, 0],
                      opacity: [0.45, 1, 0.45],
                    }}
                    transition={{
                      duration: 0.55,
                      repeat: Infinity,
                      ease: "easeInOut",
                      delay: i * 0.12,
                    }}
                  />
                ))}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className={`text-xs ${progress >= 100 ? "text-green-400" : "text-gray-400"}`}>
              {progress}%
            </span>
            {progress < 100 && (
              <>
                <style>{`
                  .progress-loader {
                    width: 16px;
                    height: 16px;
                    aspect-ratio: 1;
                    display: grid;
                    border-radius: 50%;
                    background:
                      linear-gradient(0deg, rgba(156, 163, 175, 0.5) 30%, transparent 0 70%, rgba(156, 163, 175, 1) 0) 50% / 8% 100%,
                      linear-gradient(90deg, rgba(156, 163, 175, 0.25) 30%, transparent 0 70%, rgba(156, 163, 175, 0.75) 0) 50% / 100% 8%;
                    background-repeat: no-repeat;
                    animation: progress-spin 1s infinite steps(12);
                  }
                  .progress-loader::before,
                  .progress-loader::after {
                    content: "";
                    grid-area: 1/1;
                    border-radius: 50%;
                    background: inherit;
                    opacity: 0.915;
                    transform: rotate(30deg);
                  }
                  .progress-loader::after {
                    opacity: 0.83;
                    transform: rotate(60deg);
                  }
                  @keyframes progress-spin {
                    100% { transform: rotate(1turn); }
                  }
                `}</style>
                <div className="progress-loader rounded-full" />
              </>
            )}
          </div>
        </div>

        {/* Progress Bar Container */}
        <div className="relative w-full h-2 bg-[#868686] rounded-full overflow-hidden border border-white/5">
          <motion.div
            className={`h-full rounded-full ${
              progress >= 100
                ? "bg-gradient-to-r from-green-500 via-emerald-500 to-green-500"
                : "bg-gradient-to-r from-[#3541ED] via-[#3541ED] to-[#3541ED] bg-[length:200%_100%]"
            }`}
            initial={{ width: "0%" }}
            animate={{
              width: `${Math.min(Math.max(progress, 0), 100)}%`,
              backgroundPosition: progress >= 100 ? "0% 0%" : ["0% 0%", "100% 0%"],
            }}
            transition={{
              width: {
                duration: 0.5,
                ease: "easeInOut",
              },
              backgroundPosition: {
                duration: progress >= 100 ? 0 : 2,
                repeat: progress >= 100 ? 0 : Infinity,
                ease: "linear",
              },
            }}
          />
          {progress >= 100 && (
            <motion.span
              className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rotate-[-28deg] whitespace-nowrap text-[11px] font-semibold tracking-[0.18em] uppercase text-emerald-200/40"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              style={{ transformOrigin: "center" }}
            >
              {completionMessage}
            </motion.span>
          )}
        </div>


        {/* Completion indicator */}
        {progress >= 100 && (
          <motion.div
            className="flex items-center gap-2 mt-2 text-green-400"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            </svg>
            <span className="text-xs font-medium">{completionMessage}</span>
          </motion.div>
        )}
      </motion.div>
    </AnimatePresence>
  );
};

