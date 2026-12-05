"use client";

import { useEffect, useRef, useCallback } from "react";

type TrackingAction = "ping" | "exit";

interface TrackProgressPayload {
  step: string;
  action: TrackingAction;
}

interface UseOnboardingTrackerOptions {
  /** The tracking API endpoint. Defaults to "/api/onboarding/track-progress" */
  endpoint?: string;
  /** Debounce delay (ms) for pings to prevent spamming when users rapidly click next/skip. Defaults to 350ms */
  debounceMs?: number;
  /** Cooldown (ms) for exit events to prevent spamming on rapid tab switching. Defaults to 1000ms */
  exitCooldownMs?: number;
}

/**
 * Custom hook to track onboarding step views (ping) and drop-offs (exit).
 *
 * @param step - The current active step (number or string).
 * @param options - Configuration options for endpoint and throttling.
 */
export function useOnboardingTracker(
  step: number | string,
  options: UseOnboardingTrackerOptions = {}
) {
  const {
    endpoint = "/api/onboarding/track-progress",
    debounceMs = 350,
    exitCooldownMs = 1000,
  } = options;

  // Convert 0-indexed step number (0-5) to 1-indexed string ("1"-"6"), or keep string as-is (e.g. "completed")
  const currentStepStr = typeof step === "number" ? String(step + 1) : String(step);

  // Keep a ref to the latest step to prevent stale closures in event listeners
  const stepRef = useRef<string>(currentStepStr);
  stepRef.current = currentStepStr;

  const pingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastExitTimeRef = useRef<number>(0);

  /**
   * Resilient, fire-and-forget fetch helper.
   * Uses keepalive: true and credentials: "include" to pass HTTP-only session cookies.
   */
  const sendTrackingEvent = useCallback(
    async (stepValue: string, action: TrackingAction) => {
      try {
        const payload: TrackProgressPayload = {
          step: stepValue,
          action,
        };

        await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
          keepalive: true,
          credentials: "include",
        });
      } catch (err) {
        // Fail silently in production to never block UI or throw unhandled rejections
        if (process.env.NODE_ENV === "development") {
          console.warn(
            `[OnboardingTracker] Failed to send "${action}" event for step ${stepValue}:`,
            err
          );
        }
      }
    },
    [endpoint]
  );

  // 1. Log-on-Load & Step Changes (Debounced Ping)
  useEffect(() => {
    const currentStepStr =
      typeof step === "number" ? String(step + 1) : String(step);

    // Clear any pending ping if the step changes quickly (e.g. user rapidly clicks "Next")
    if (pingTimeoutRef.current) {
      clearTimeout(pingTimeoutRef.current);
    }

    // Schedule debounced ping
    pingTimeoutRef.current = setTimeout(() => {
      sendTrackingEvent(currentStepStr, "ping");
    }, debounceMs);

    return () => {
      if (pingTimeoutRef.current) {
        clearTimeout(pingTimeoutRef.current);
      }
    };
  }, [step, debounceMs, sendTrackingEvent]);

  // 2. Exit Catching (Drop-off via visibilitychange and pagehide)
  useEffect(() => {
    if (typeof window === "undefined" || typeof document === "undefined") {
      return;
    }

    const handleExit = () => {
      const now = Date.now();
      // Throttle rapid visibility toggles
      if (now - lastExitTimeRef.current < exitCooldownMs) {
        return;
      }
      lastExitTimeRef.current = now;

      // Always captures the freshest step from ref
      sendTrackingEvent(stepRef.current, "exit");
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        handleExit();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handleExit);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handleExit);
      
      // Fire exit on unmount to catch Next.js client-side navigations
      // Note: If the user just completed onboarding, the backend will gracefully ignore this exit ping
      // because we prevent overwriting a "completed" status.
      handleExit();
    };
  }, [exitCooldownMs, sendTrackingEvent]);
}
