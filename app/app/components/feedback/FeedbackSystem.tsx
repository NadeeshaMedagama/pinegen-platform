"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { PageFeedback } from "./PageFeedback";
import { StrategyDetailedFeedback } from "./StrategyDetailedFeedback";
import { StrategySimpleFeedback } from "./StrategySimpleFeedback";
import { FeedbackType } from "./types";
import feedbackConfig from "./feedback-config.json";

interface FeedbackSystemProps {
  userEmail?: string;
  isOpen: boolean;
  onClose: () => void;
  forcedFlowType?: FeedbackType | null;
  /** Called once per render of a specific feedback type so the centralized
   *  targeting hook can record the "shown" event in its persistent state. */
  onShown?: (type: FeedbackType) => void;
}

function ensureSessionId(): string {
  const key = "feedback_session_id";
  if (typeof window === "undefined") return "";
  try {
    const existing = window.localStorage.getItem(key);
    if (existing) return existing;
    const created = crypto.randomUUID();
    window.localStorage.setItem(key, created);
    return created;
  } catch {
    return typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `session-${Date.now()}`;
  }
}

export function FeedbackSystem({
  userEmail,
  isOpen,
  onClose,
  forcedFlowType = null,
  onShown,
}: FeedbackSystemProps) {
  const [sessionId, setSessionId] = useState<string>("");
  const [flowIndex, setFlowIndex] = useState(0);
  const lastShownNotifiedRef = useRef<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setSessionId(ensureSessionId());
  }, []);

  const enabledFlowOrder = useMemo(() => {
    const activeMap = feedbackConfig.active_feedback_types as Record<
      string,
      boolean
    >;
    const order = feedbackConfig.flow_order as FeedbackType[];
    if (forcedFlowType) {
      return activeMap[forcedFlowType] ? [forcedFlowType] : [];
    }
    return order.filter((type) => activeMap[type]);
  }, [forcedFlowType]);

  useEffect(() => {
    if (isOpen) {
      setFlowIndex(0);
    }
  }, [isOpen]);

  const handleFlowComplete = () => {
    const nextIndex = flowIndex + 1;
    if (nextIndex < enabledFlowOrder.length) {
      setFlowIndex(nextIndex);
      return;
    }
    onClose();
  };

  const activeFeedbackType = enabledFlowOrder[flowIndex];

  // Notify the targeting layer once per (open, flow) pair.
  useEffect(() => {
    if (!isOpen || !sessionId || !activeFeedbackType) return;
    const notifyKey = `${sessionId}:${flowIndex}:${activeFeedbackType}`;
    if (lastShownNotifiedRef.current === notifyKey) return;
    lastShownNotifiedRef.current = notifyKey;
    onShown?.(activeFeedbackType);
  }, [activeFeedbackType, flowIndex, isOpen, onShown, sessionId]);

  if (!isOpen) return null;
  if (!sessionId) return null;
  if (enabledFlowOrder.length === 0) return null;

  if (activeFeedbackType === "STRATEGY_DETAILED") {
    return (
      <StrategyDetailedFeedback
        userEmail={userEmail}
        sessionId={sessionId}
        onComplete={handleFlowComplete}
      />
    );
  }

  if (activeFeedbackType === "STRATEGY_SIMPLE") {
    return (
      <StrategySimpleFeedback
        userEmail={userEmail}
        sessionId={sessionId}
        onComplete={handleFlowComplete}
      />
    );
  }

  return (
    <PageFeedback
      userEmail={userEmail}
      sessionId={sessionId}
      onComplete={handleFlowComplete}
    />
  );
}
