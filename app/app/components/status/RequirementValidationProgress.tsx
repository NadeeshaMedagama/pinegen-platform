"use client";
import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { motion } from "framer-motion";
import { FiCheck, FiAlertCircle, FiList, FiX } from "react-icons/fi";
import type { StreamRequirementData, StreamValidatedRequirement, StreamChecklistItem } from "../../types/aiStream";

export interface RequirementValidationProgressProps {
  isVisible: boolean;
  isCompiling: boolean;
  isSuccess: boolean;
  isError?: boolean;
  requirements?: StreamRequirementData[];
  validatedChecklists?: StreamValidatedRequirement[];
  statusMessage?: string;
  children?: React.ReactNode;
  className?: string;
}

interface DisplayItem {
  id: string;
  _type: "requirement" | "checklist" | "validated_requirement";
  requirement: string;
  priority?: string;
  checked?: boolean;
  checklist?: StreamChecklistItem[];
}

const STYLE = `
  @keyframes cvp-blink {
    0%,80%,100% { opacity: 0.2; }
    40%          { opacity: 1; }
  }
  @keyframes cvp-pop {
    0%   { opacity: 0; transform: scale(0.7); }
    65%  { transform: scale(1.12); }
    100% { opacity: 1; transform: scale(1); }
  }
  @keyframes cvp-ring-pulse {
    0%,100% { transform: scale(1);    opacity: 0.5; }
    50%     { transform: scale(1.12); opacity: 1; }
  }
  @keyframes cvp-error-shake {
    0%,100% { transform: translateX(0); }
    20%     { transform: translateX(-5px); }
    40%     { transform: translateX(5px); }
    60%     { transform: translateX(-3px); }
    80%     { transform: translateX(3px); }
  }
  @keyframes cvp-slide-in {
    from { opacity: 0; transform: translateX(-14px); }
    to   { opacity: 1; transform: translateX(0); }
  }
`;

function PriorityBadge({ priority }: { priority?: string }) {
  const p = (priority || "").toUpperCase();
  const colorMap: Record<string, string> = {
    HIGH: "text-[#93c5fd] border-[#3b82f6]/30 bg-[#3b82f6]/[0.08]",
    MEDIUM: "text-[#cbd5e1] border-white/20 bg-white/[0.04]",
    LOW: "text-[#9ca3af] border-white/10 bg-white/[0.02]",
  };
  const cls = colorMap[p] ?? "text-gray-400 border-white/10 bg-white/[0.04]";
  return (
    <span className={`inline-block px-1.5 py-[2px] text-[9px] font-bold tracking-[0.18em] uppercase border rounded flex-shrink-0 ${cls}`}>
      {p || "CORE"}
    </span>
  );
}

export const RequirementValidationProgress = ({
  isVisible,
  isCompiling,
  isSuccess,
  isError = false,
  requirements,
  validatedChecklists,
  statusMessage,
  children,
  className = "",
}: RequirementValidationProgressProps) => {
  const [overlayActive, setOverlayActive] = useState(false);
  const [errorState, setErrorState] = useState(false);
  const [animKey, setAnimKey] = useState(0);
  const [localSuccess, setLocalSuccess] = useState(false);
  const [localError, setLocalError] = useState(false);
  const [requirementsTimeout, setRequirementsTimeout] = useState(false);

  const hasStartedRef = useRef(false);
  const prevSuccessRef = useRef(false);
  const prevErrorRef = useRef(false);
  const errorTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const missingDataTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const messageLower = (statusMessage || "").toLowerCase();
  const isRepairMode = messageLower.includes("repairing requirements");

  // Active requirements -- real (Type 28 data), no mock fallback
  // If in repair mode, flatten the checklists into DisplayItems. Otherwise map requirements.
  const activeReqs = useMemo<DisplayItem[]>(() => {
    return isRepairMode
      ? (validatedChecklists && validatedChecklists.length > 0
        ? validatedChecklists.map((r, rIdx) => ({
          id: `${rIdx}-${r.requirement}`,
          _type: "validated_requirement",
          requirement: r.requirement,
          priority: r.priority,
          checklist: r.checklist
        } as DisplayItem))
        : [])
      : (requirements && requirements.length > 0
        ? requirements.map((r, rIdx) => ({
          id: `${rIdx}-${r.requirement}`,
          _type: "requirement",
          requirement: r.requirement,
          priority: r.priority
        } as DisplayItem))
        : []);
  }, [isRepairMode, validatedChecklists, requirements]);

  const MAX_REQUIREMENTS = activeReqs.length;

  const [hasBegunChecklist, setHasBegunChecklist] = useState(false);
  const isValidatingRequirements = messageLower.includes("validating requirements") || isRepairMode;

  useEffect(() => {
    if (isVisible && isValidatingRequirements) {
      setHasBegunChecklist(true);
    }
  }, [isVisible, isValidatingRequirements]);

  useEffect(() => {
    if (hasBegunChecklist && activeReqs.length === 0) {
      // If we've started but have no requirements, start a timeout to detect missing data
      missingDataTimeoutRef.current = setTimeout(() => {
        setRequirementsTimeout(true);
      }, 15000); // 15 seconds wait
    } else {
      if (missingDataTimeoutRef.current) {
        clearTimeout(missingDataTimeoutRef.current);
        missingDataTimeoutRef.current = null;
      }
      setRequirementsTimeout(false);
    }

    return () => {
      if (missingDataTimeoutRef.current) {
        clearTimeout(missingDataTimeoutRef.current);
        missingDataTimeoutRef.current = null;
      }
    };
  }, [hasBegunChecklist, activeReqs.length]);

  const isCodeValidationStarted =
    messageLower.includes("code compilation started") ||
    messageLower.includes("code validation started") ||
    messageLower.includes("validating your script");

  const isRequirementValidationComplete = isCodeValidationStarted;

  useEffect(() => {
    if (hasBegunChecklist && isRequirementValidationComplete) {
      const timer = setTimeout(() => {
        setOverlayActive(false);
        setHasBegunChecklist(false);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [hasBegunChecklist, isRequirementValidationComplete]);

  const clearTimers = useCallback(() => {
    if (errorTimeoutRef.current) { clearTimeout(errorTimeoutRef.current); errorTimeoutRef.current = null; }
    if (missingDataTimeoutRef.current) { clearTimeout(missingDataTimeoutRef.current); missingDataTimeoutRef.current = null; }
  }, []);

  type FlatStep =
    | { type: 'checklistItem'; reqId: string; reqIndex: number; itemIndex: number; totalItems: number; }
    | { type: 'req'; reqId: string; reqIndex: number; totalItems: number; };

  const flatSteps = useMemo<FlatStep[]>(() => {
    return activeReqs.flatMap((req, reqIndex): FlatStep[] => {
      if (req._type === 'validated_requirement' && req.checklist && req.checklist.length > 0) {
        return req.checklist.map((_, itemIndex) => ({
          type: 'checklistItem' as const,
          reqId: req.id,
          reqIndex,
          itemIndex,
          totalItems: req.checklist!.length
        }));
      } else {
        return [{
          type: 'req' as const,
          reqId: req.id,
          reqIndex,
          totalItems: 1
        }];
      }
    });
  }, [activeReqs]);

  const flatStepsRef = useRef(flatSteps);
  useEffect(() => {
    flatStepsRef.current = flatSteps;
  }, [flatSteps]);

  const animIndexRef = useRef(0);
  const [animIndex, setAnimIndexState] = useState(0);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const setAnimIndex = useCallback((val: number | ((prev: number) => number)) => {
    if (typeof val === 'function') {
      const next = val(animIndexRef.current);
      animIndexRef.current = next;
      setAnimIndexState(next);
    } else {
      animIndexRef.current = val;
      setAnimIndexState(val);
    }
  }, []);

  const scheduleNext = useCallback(() => {
    if (timeoutRef.current) return;
    if (!hasStartedRef.current) return;
    if (isSuccess || localSuccess || errorState) return;

    const steps = flatStepsRef.current;
    if (animIndexRef.current < steps.length) {
      const step = steps[animIndexRef.current];
      const delay = step.type === 'checklistItem' ? 20000 / step.totalItems : 3000;

      timeoutRef.current = setTimeout(() => {
        timeoutRef.current = null;
        setAnimIndex(prev => prev + 1);
        scheduleNext();
      }, delay);
    }
  }, [isSuccess, localSuccess, errorState, setAnimIndex]);

  useEffect(() => {
    scheduleNext();
  }, [flatSteps.length, scheduleNext]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (isSuccess || localSuccess || errorState) {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    }
  }, [isSuccess, localSuccess, errorState]);

  const handleError = useCallback(() => {
    clearTimers();
    setErrorState(true);
    errorTimeoutRef.current = setTimeout(() => {
      setErrorState(false);
      hasStartedRef.current = false;
      prevSuccessRef.current = false;
      prevErrorRef.current = false;
      setOverlayActive(false); // Hide the validation overlay so we show the typewriter generation screen
      setHasBegunChecklist(false);
    }, 1800);
  }, [clearTimers]);

  useEffect(() => {
    if (!isVisible) return;

    // Validation starts (when hasBegunChecklist becomes true)
    if (hasBegunChecklist && !hasStartedRef.current) {
      hasStartedRef.current = true;
      prevSuccessRef.current = false;
      prevErrorRef.current = false;
      setLocalSuccess(false);
      setLocalError(false);
      setOverlayActive(true); // instant, no animation

      setErrorState(false);
      setAnimKey((k) => k + 1);
      setAnimIndex(0);
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      scheduleNext();
    }

    if (!isCompiling && !isSuccess && !localSuccess && !localError && activeReqs.length === 0) {
      hasStartedRef.current = false;
    }

    // Compilation succeeded -- show all steps then instantly remove overlay
    if (isSuccess && !prevSuccessRef.current && hasStartedRef.current) {
      prevSuccessRef.current = true;
      setLocalSuccess(true);

      clearTimers();
      setErrorState(false);
      setOverlayActive(false);
      setHasBegunChecklist(false);
    }

    // Compilation error -- trigger retry cycle
    if (isError && !prevErrorRef.current && !isSuccess && hasStartedRef.current) {
      prevErrorRef.current = true;
      setLocalError(true);
      handleError();
    }
  }, [isVisible, isCompiling, isSuccess, isError, localSuccess, localError, activeReqs.length, hasBegunChecklist, clearTimers, handleError, setAnimIndex, scheduleNext]);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const completedReqsCount = useMemo(() => {
    if (isSuccess || localSuccess) return MAX_REQUIREMENTS;
    let count = 0;
    for (let rIdx = 0; rIdx < activeReqs.length; rIdx++) {
      let lastStepIdx = -1;
      for (let i = flatSteps.length - 1; i >= 0; i--) {
        if (flatSteps[i].reqIndex === rIdx) {
          lastStepIdx = i;
          break;
        }
      }
      if (lastStepIdx !== -1 && animIndex > lastStepIdx) {
        count++;
      }
    }
    return count;
  }, [isSuccess, localSuccess, MAX_REQUIREMENTS, activeReqs.length, flatSteps, animIndex]);

  // Control overlay and blur styling only when visible and compiled state matches.
  // Note: we DO NOT exit early with returns, ensuring structural DOM consistency 
  // between compiling and non-compiling states to prevent component unmounting/flickers.
  const showOverlay = isVisible && overlayActive;
  const calculatedProgress = MAX_REQUIREMENTS > 0
    ? Math.round((completedReqsCount / MAX_REQUIREMENTS) * 100)
    : 0;
  const progressPercent = (isSuccess || isRequirementValidationComplete)
    ? 100
    : Math.min(99, calculatedProgress);

  const effectiveAnimIndex = (isSuccess || localSuccess) ? flatSteps.length : animIndex;

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const prevAnimIndexRef = useRef(effectiveAnimIndex);

  useEffect(() => {
    if (effectiveAnimIndex > prevAnimIndexRef.current && scrollContainerRef.current) {
      const container = scrollContainerRef.current;
      
      // Target the NEXT loading item
      let element = container.querySelector(`[data-step-index="${effectiveAnimIndex}"]`) as HTMLElement;
      
      // Fallback to the latest completed item if we're at the very end
      if (!element) {
        element = container.querySelector(`[data-step-index="${effectiveAnimIndex - 1}"]`) as HTMLElement;
      }

      if (element) {
        const containerRect = container.getBoundingClientRect();
        const elementRect = element.getBoundingClientRect();

        // Calculate the absolute bottom position of the element within the scroll container
        const absoluteElementBottom = elementRect.bottom - containerRect.top + container.scrollTop;
        
        // Target scroll position to place the element at the bottom of the viewport
        // with a small 24px padding so it doesn't touch the exact edge.
        const targetScrollTop = absoluteElementBottom - container.clientHeight + 24;

        // Always scroll to keep the loading item at the bottom (unless the list is short)
        // This creates a "one by one" upward scrolling effect.
        container.scrollTo({
          top: Math.max(0, targetScrollTop),
          behavior: "smooth"
        });
      }
    }
    prevAnimIndexRef.current = effectiveAnimIndex;
  }, [effectiveAnimIndex]);

  return (
    <div className={`relative ${className}`}>
      <style>{STYLE}</style>

      {/*
        Code (children) always stays mounted in the DOM.
        We adjust inline style attributes instead of wrapping / unwrapping DOM nodes,
        which keeps the internal state of children intact and prevents visual flickers.
      */}
      <div
        style={
          showOverlay
            ? { filter: "blur(16px)", userSelect: "none", pointerEvents: "none", transition: "none" }
            : { transition: "none" }
        }
      >
        {children}
      </div>

      {/* Overlay -- mounts/unmounts instantly, no AnimatePresence fade */}
      {showOverlay && (
        <div
          className="absolute inset-0 z-20 rounded-xl overflow-hidden flex flex-col"
          style={{ backdropFilter: "blur(4px)", WebkitBackdropFilter: "blur(4px)" }}
        >
          {/* Dark semi-transparent matching container background */}
          <div className="absolute inset-0 rounded-xl bg-[#2a2a2a]/85 pointer-events-none" />

          {/* Main flex container, covers full height */}
          <div className="relative z-10 flex flex-col h-full">

            {/* Fixed Header Area */}
            <div className="flex flex-col gap-3 px-5 pt-5 pb-4 flex-shrink-0 border-b border-white/[0.05]">
              {/* Header */}
            <div className="flex items-center justify-between flex-shrink-0">
              <div className="flex items-center gap-0.5">
                {errorState ? (
                  <span
                    className="text-[15px] font-semibold text-red-400"
                    style={{ animation: "cvp-error-shake 0.5s ease-out both" }}
                  >
                    Requirements validation failed -- retrying
                  </span>
                ) : (
                  <>
                    <span className="text-[15px] font-semibold text-white">
                      {isRepairMode ? "Loading requirement checked list" : "Requirements validation started"}
                    </span>
                    {[0, 1, 2].map((i) => (
                      <span
                        key={i}
                        className="text-gray-400 text-[15px] leading-none ml-[2px] select-none"
                        style={{ animation: `cvp-blink 1.4s ${i * 0.22}s ease-in-out infinite` }}
                      >.</span>
                    ))}
                  </>
                )}
              </div>

              <div className="flex items-center gap-2 flex-shrink-0">
                <span className={`text-[13px] font-semibold tabular-nums text-[#767EF6]`}>
                  {progressPercent}%
                </span>
                {!errorState && !isSuccess && (
                  <svg className="w-4 h-4 text-[#767EF6] animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" strokeOpacity="0.2" />
                    <path d="M12 3a9 9 0 0 1 9 9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                  </svg>
                )}
                {errorState && (
                  <FiAlertCircle className="w-4 h-4 text-red-400" style={{ animation: "cvp-pop 0.3s ease-out both" }} />
                )}
                {isSuccess && !errorState && (
                  <FiCheck className="w-4 h-4 text-[#00C950]" style={{ animation: "cvp-pop 0.3s ease-out both" }} />
                )}
              </div>
            </div>

            {/* Progress bar */}
            <div className="h-[2px] bg-white/10 rounded-full overflow-hidden flex-shrink-0">
              <motion.div
                className={`h-full rounded-full ${errorState ? "bg-red-500" : "bg-gradient-to-r from-[#767EF6] to-[#9DA4F9]"}`}
                initial={{ width: "0%" }}
                animate={{ width: `${progressPercent}%` }}
                transition={{ duration: 0.8, ease: "easeOut" }}
              />
            </div>

            {/* Badge */}
            <div className="flex-shrink-0 flex justify-between items-center">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-[3px] text-[9px] font-bold tracking-[0.22em] uppercase text-[#767EF6]/45 border border-[#767EF6]/20 rounded">
                <FiList style={{ width: 9, height: 9 }} /> {validatedChecklists && validatedChecklists.length > 0 ? "VALIDATING & REPAIRING" : "EXTRACTED REQUIREMENTS"}
              </span>
            </div>
            </div>

            {/* Scrollable list area */}
            <div 
              ref={scrollContainerRef}
              className="flex-1 overflow-y-auto px-5 pt-3 pb-5 flex flex-col gap-3"
            >
              {/* Steps list */}
              <div className="flex flex-col flex-1">
              {activeReqs.length === 0 ? (
                <div className="flex items-center gap-2 py-2">
                  {requirementsTimeout ? (
                    <>
                      <FiAlertCircle className="w-5 h-5 text-red-400 flex-shrink-0" style={{ animation: "cvp-pop 0.3s ease-out both" }} />
                      <span className="text-xs text-red-400/80">Failed to receive requirements from the server.</span>
                    </>
                  ) : (
                    <>
                      <div
                        className="w-5 h-5 rounded-full border border-[#767EF6]/20 flex items-center justify-center flex-shrink-0"
                        style={{ animation: "cvp-ring-pulse 2s ease-in-out infinite" }}
                      >
                        <div className="w-1.5 h-1.5 rounded-full bg-[#767EF6] animate-pulse" />
                      </div>
                      <span className="text-xs text-white/30">Extracting requirements...</span>
                    </>
                  )}
                </div>
              ) : (
                <div className="flex flex-col">
                  {activeReqs.map((req, rIdx) => {
                    const reqSteps = flatSteps.filter(s => s.reqIndex === rIdx);
                    const firstStepIdx = flatSteps.findIndex(s => s.reqIndex === rIdx);
                    const lastStepIdx = firstStepIdx + reqSteps.length - 1;

                    let parentStatus: 'pending' | 'completed' | 'failed' = 'pending';

                    if (effectiveAnimIndex <= lastStepIdx) {
                      parentStatus = 'pending';
                    } else {
                      if (req._type === 'validated_requirement' && req.checklist && req.checklist.length > 0) {
                        const hasFailure = req.checklist.some(c => c.checked === false);
                        parentStatus = hasFailure ? 'failed' : 'completed';
                      } else {
                        parentStatus = req.checked === false ? 'failed' : 'completed';
                      }
                    }

                    return (
                      <div
                        key={req.id}
                        className="flex flex-col gap-3 py-3 border-b border-white/[0.05] last:border-0"
                      >
                        <div 
                          className="flex items-start gap-3"
                          data-step-index={(!req.checklist || req.checklist.length === 0) ? lastStepIdx : undefined}
                        >
                          <div
                            className={`w-6 h-6 rounded-full border ${parentStatus === 'failed' ? 'border-red-400/50 bg-red-400/[0.08]' : parentStatus === 'pending' ? 'border-[#767EF6]/50 bg-[#767EF6]/[0.08]' : 'border-[#00C950]/50 bg-[#00C950]/[0.08]'} flex items-center justify-center flex-shrink-0 mt-0.5`}
                          >
                            {parentStatus === 'failed' ? (
                              <FiX className="text-red-400" style={{ width: 11, height: 11, strokeWidth: 2.8 }} />
                            ) : parentStatus === 'pending' ? (
                              <svg className="w-[11px] h-[11px] text-[#767EF6] animate-spin" viewBox="0 0 24 24" fill="none">
                                <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.8" strokeOpacity="0.2" />
                                <path d="M12 3a9 9 0 0 1 9 9" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
                              </svg>
                            ) : (
                              <FiCheck className="text-[#00C950]" style={{ width: 11, height: 11, strokeWidth: 2.8, animation: "cvp-pop 0.35s ease-out both" }} />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className={`text-sm leading-tight font-semibold ${req._type === 'validated_requirement' ? 'text-white' : 'text-white/80'}`}>{req.requirement}</p>
                              {(req._type === "requirement" || req._type === "validated_requirement") && req.priority && <PriorityBadge priority={req.priority} />}
                            </div>
                          </div>
                        </div>

                        {req._type === 'validated_requirement' && req.checklist && req.checklist.length > 0 && (
                          <div className="ml-9 rounded-md bg-[#222222]/80 border border-white/[0.03] p-3.5 flex flex-col gap-2.5">
                            {req.checklist.map((c, cIdx) => {
                              const itemStepIdx = firstStepIdx + cIdx;
                              let itemStatus: 'pending' | 'completed' | 'failed' = 'pending';

                              if (effectiveAnimIndex <= itemStepIdx) {
                                itemStatus = 'pending';
                              } else {
                                itemStatus = c.checked ? 'completed' : 'failed';
                              }

                              return (
                                <div key={cIdx} className="flex items-start gap-2" data-step-index={itemStepIdx}>
                                  {itemStatus === 'pending' ? (
                                    <svg className="w-[13px] h-[13px] text-[#767EF6] animate-spin flex-shrink-0 mt-[2px]" viewBox="0 0 24 24" fill="none">
                                      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.8" strokeOpacity="0.2" />
                                      <path d="M12 3a9 9 0 0 1 9 9" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
                                    </svg>
                                  ) : itemStatus === 'failed' ? (
                                    <FiX className="text-red-400 flex-shrink-0 mt-[2px]" style={{ width: 13, height: 13, strokeWidth: 2.5 }} />
                                  ) : (
                                    <FiCheck className="text-[#00C950] flex-shrink-0 mt-[2px]" style={{ width: 13, height: 13, strokeWidth: 2.5 }} />
                                  )}
                                  <span className="text-[12.5px] text-white/70 font-mono leading-tight">{c.item}</span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Counter */}
            {activeReqs.length > 0 && (
              <div className="flex justify-end flex-shrink-0">
                <span className="text-[11px] font-semibold text-white/20 tabular-nums">
                  {completedReqsCount} / {MAX_REQUIREMENTS} requirements extracted
                </span>
              </div>
            )}
            </div>

          </div>
        </div>
      )}
    </div>
  );
};
