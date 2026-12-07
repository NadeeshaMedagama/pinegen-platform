"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiCheck, FiCircle, FiPlayCircle } from "react-icons/fi";
import { GenerationStatus } from "../../../types/chat";
import {
  PIPELINE_STATUS_REGISTRY,
  mapStageToRegistryId,
} from "./PipelineStatusRegistry";
import { PipelineAnimationsStyles } from "./PipelineAnimationsStyles";

export interface PipelineSubtask {
  id: string;
  label: string;
  status: "pending" | "active" | "done";
}

interface PipelineStatusCardProps {
  status: GenerationStatus;
  progress: number;
  flowSequence: string[];
  subtasks?: PipelineSubtask[];
  isVisible?: boolean;
}

const RotatingCaption = ({
  captions,
  activeStatusId,
}: {
  captions: string[];
  activeStatusId: string;
}) => {
  const [index, setIndex] = useState(0);

  // Reset index when status changes
  useEffect(() => {
    setIndex(0);
  }, [activeStatusId]);

  // Rotate messages
  useEffect(() => {
    if (!captions || captions.length === 0) return;

    // Hold on the final message rather than looping indefinitely
    if (index >= captions.length - 1) return;

    const timer = setTimeout(() => {
      setIndex((prev) => Math.min(prev + 1, captions.length - 1));
    }, 2500);

    return () => clearTimeout(timer);
  }, [index, captions, activeStatusId]);

  if (!captions || captions.length === 0) return null;

  return (
    <div className="h-5 flex items-center justify-start mt-1 mb-3 overflow-hidden">
      <AnimatePresence mode="wait">
        <motion.p
          key={captions[index]}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="text-xs text-gray-400 text-left truncate max-w-full"
        >
          {captions[index]}
        </motion.p>
      </AnimatePresence>
    </div>
  );
};

/**
 * Per-stage progress driven by real elapsed time.
 *
 * Primary:  `stageStartedAt` - a client-side Date.now() stamp captured in
 *           useStreaming.ts at the exact moment the backend confirmed the stage
 *           transition. This is the real clock origin.
 *
 * Fallback: If `stageStartedAt` is undefined (e.g. preview mode or very first
 *           render), we capture Date.now() at hook mount and use that instead.
 *
 * Progress is computed as:
 *   elapsed  = Date.now() - stageStartedAt
 *   ratio    = elapsed / estimatedDurationMs
 *   eased    = 1 - (1 - min(ratio, 1)) ^ 2.5   (ease-out curve)
 *   value    = min(eased * 90, 90)              (soft-caps at 90%)
 *
 * The bar never auto-completes - it plateaus at 90% when the stage runs
 * longer than estimated. It only shows 100% when `isFinished` is true
 * (i.e. overall progress === 100).
 */
const useStageProgress = (
  stageId: string,
  stageStartedAt: number | undefined,
  estimatedDurationMs: number,
  isFinished: boolean,
) => {
  const [stageProgress, setStageProgress] = useState(0);
  const rafRef = useRef<number | null>(null);
  // Capture a local fallback time in case stageStartedAt is not yet populated
  const fallbackStartRef = useRef<number>(Date.now());

  useEffect(() => {
    // Reset & capture new fallback start time whenever stage changes
    fallbackStartRef.current = Date.now();
    setStageProgress(0);

    if (isFinished) return;

    const SOFT_CAP = 90;

    const tick = () => {
      const origin = stageStartedAt ?? fallbackStartRef.current;
      const elapsed = Date.now() - origin;
      const rawRatio = elapsed / estimatedDurationMs;
      const eased = 1 - Math.pow(1 - Math.min(rawRatio, 1), 2.5);
      const next = Math.min(eased * SOFT_CAP, SOFT_CAP);

      setStageProgress(Math.round(next));

      if (next < SOFT_CAP) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
    // Re-run when stage changes OR when stageStartedAt is first populated
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stageId, stageStartedAt, isFinished]);

  return isFinished ? 100 : stageProgress;
};

export const PipelineStatusCard: React.FC<PipelineStatusCardProps> = ({
  status,
  progress,
  flowSequence,
  subtasks = [],
  isVisible = true,
}) => {
  const activeRegistryId = mapStageToRegistryId(
    status.stage,
    status.isCompiling,
    status.isRegenerating,
  );
  const activeConfig =
    PIPELINE_STATUS_REGISTRY[activeRegistryId] ||
    PIPELINE_STATUS_REGISTRY["idle"];

  // Calculate active index in the flow sequence
  const activeFlowIndex = flowSequence.indexOf(activeRegistryId);
  const currentIndex = activeFlowIndex !== -1 ? activeFlowIndex : 0;

  const isCompactStepper = flowSequence.length > 5;
  const AnimationComponent = activeConfig.AnimationComponent;

  // Independent per-stage progress - driven by real elapsed time from backend-confirmed stage start
  const stageProgress = useStageProgress(
    activeRegistryId,
    status.stageStartedAt,
    activeConfig.estimatedDurationMs,
    progress >= 100,
  );

  if (!isVisible) return null;

  return (
    <motion.div
      className="w-full bg-transparent flex flex-col overflow-hidden"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.3 }}
      layout
    >
      <PipelineAnimationsStyles />

      {/* Container for original progress bar layout */}
      <div className="w-[350px] max-w-full flex flex-col mb-2">
        <div className="flex items-center justify-between mb-2 gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-0.5">
            <motion.p
              key={activeConfig.label}
              initial={{ opacity: 0, x: -5 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.2 }}
              className={`truncate text-sm font-medium ${
                progress >= 100
                  ? "font-semibold text-[#22c55e]"
                  : "text-gray-300"
              }`}
            >
              {progress >= 100
                ? "Done - your strategy is ready!"
                : activeConfig.label}
            </motion.p>
            {progress < 100 && (
              <span
                className="inline-flex shrink-0 items-end gap-0.5"
                aria-hidden
              >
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
            <span
              className={`text-xs ${progress >= 100 ? "text-green-400" : "text-gray-400"}`}
            >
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
              backgroundPosition:
                progress >= 100 ? "0% 0%" : ["0% 0%", "100% 0%"],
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
        </div>
      </div>

      {/* 3. Rotating status caption */}
      <RotatingCaption
        captions={activeConfig.captions}
        activeStatusId={activeRegistryId}
      />

      {/* Stage-local progress bar - independent from overall progress above */}
      {progress < 100 && (
        <div className="w-full mb-4">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] uppercase tracking-wider text-gray-500">
              {activeConfig.shortLabel} progress
            </span>
            <span className="text-[10px] text-gray-500">{stageProgress}%</span>
          </div>
          <div className="relative w-full h-1 bg-gray-700/60 rounded-full overflow-hidden">
            <motion.div
              className="h-full rounded-full bg-[#3541ED]/70"
              initial={{ width: "0%" }}
              animate={{ width: `${stageProgress}%` }}
              transition={{ ease: "easeOut", duration: 0.4 }}
            />
          </div>
        </div>
      )}

      {/* 5. Subtask list (Dynamic) */}
      {subtasks.length > 0 && (
        <div className="w-full flex flex-col gap-2 mb-4 bg-black/20 rounded-xl p-3 border border-white/5">
          {subtasks.map((task) => (
            <div key={task.id} className="flex items-center gap-2">
              {task.status === "done" ? (
                <FiCheck className="text-green-500 shrink-0" size={14} />
              ) : task.status === "active" ? (
                <div className="w-3.5 h-3.5 rounded-full border-2 border-[#3541ED] border-t-transparent animate-spin shrink-0" />
              ) : (
                <FiCircle className="text-gray-600 shrink-0" size={14} />
              )}
              <span
                className={`text-xs truncate ${
                  task.status === "done"
                    ? "text-gray-400"
                    : task.status === "active"
                      ? "text-white"
                      : "text-gray-600"
                }`}
              >
                {task.label}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* 6. Per-status Animation */}
      {progress < 100 && (
        <div className="w-full mt-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeRegistryId}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.3 }}
            >
              <AnimationComponent />
            </motion.div>
          </AnimatePresence>
        </div>
      )}
    </motion.div>
  );
};
