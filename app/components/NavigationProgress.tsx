"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { usePathname } from "next/navigation";

export default function NavigationProgress() {
  const pathname = usePathname();
  const prevPathnameRef = useRef(pathname);

  const [progress, setProgress] = useState(0);
  const [opacity, setOpacity] = useState(0);

  const fakeTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const completeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const safetyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isAnimatingRef = useRef(false);

  const MAX_NAVIGATION_MS = 8000;

  const clearAllTimers = useCallback(() => {
    fakeTimers.current.forEach(clearTimeout);
    fakeTimers.current = [];
    if (completeTimer.current) {
      clearTimeout(completeTimer.current);
      completeTimer.current = null;
    }
  }, []);

  const completeProgress = useCallback(() => {
    clearAllTimers();
    isAnimatingRef.current = false;
    setProgress(100);
    // Fade out after the 200ms snap-to-100 transition
    completeTimer.current = setTimeout(() => {
      setOpacity(0);
      completeTimer.current = setTimeout(() => {
        setProgress(0);
      }, 300);
    }, 200);
  }, [clearAllTimers]);

  const startProgress = useCallback(() => {
    if (isAnimatingRef.current) return;
    isAnimatingRef.current = true;

    clearAllTimers();
    if (safetyTimer.current) {
      clearTimeout(safetyTimer.current);
      safetyTimer.current = null;
    }
    setProgress(0);
    setOpacity(1);

    // Staggered fake-progress: fast at first, then slower as we approach 85%
    const t1 = setTimeout(() => setProgress(20), 50);
    const t2 = setTimeout(() => setProgress(45), 300);
    const t3 = setTimeout(() => setProgress(65), 700);
    const t4 = setTimeout(() => setProgress(80), 1200);
    const t5 = setTimeout(() => setProgress(85), 2000);
    fakeTimers.current = [t1, t2, t3, t4, t5];

    // Safety valve: if the route never changes (hard nav, aborted load, etc.)
    // force-complete the bar so isAnimatingRef doesn't stay true permanently,
    // which would silently block all future progress-bar starts.
    safetyTimer.current = setTimeout(() => {
      if (isAnimatingRef.current) {
        completeProgress();
      }
    }, MAX_NAVIGATION_MS);
  }, [clearAllTimers, completeProgress]);

  // Detect navigation completion via pathname change
  useEffect(() => {
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname;
      if (isAnimatingRef.current) {
        completeProgress();
      }
    }
  }, [pathname, completeProgress]);

  // Intercept anchor clicks to start the progress bar immediately
  useEffect(() => {
    function handleAnchorClick(e: MouseEvent) {
      const target = (e.target as Element).closest("a");
      if (!target) return;

      const href = target.getAttribute("href");
      if (!href) return;

      // Skip external links, hash-only links, and non-http(s) protocols
      if (
        href.startsWith("http") ||
        href.startsWith("//") ||
        href.startsWith("#") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:") ||
        target.getAttribute("target") === "_blank"
      ) {
        return;
      }

      // Skip if it's the same page (no navigation will happen)
      try {
        const url = new URL(href, window.location.origin);
        if (url.pathname === window.location.pathname && !url.search) return;
      } catch {
        return;
      }

      startProgress();
    }

    // Also intercept router.push / router.replace calls via the
    // popstate event (browser back/forward)
    function handlePopState() {
      startProgress();
    }

    document.addEventListener("click", handleAnchorClick, { capture: true });
    window.addEventListener("popstate", handlePopState);

    return () => {
      document.removeEventListener("click", handleAnchorClick, {
        capture: true,
      });
      window.removeEventListener("popstate", handlePopState);
    };
  }, [startProgress]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearAllTimers();
      if (safetyTimer.current) {
        clearTimeout(safetyTimer.current);
        safetyTimer.current = null;
      }
      // Reset animation flag so a remounted NavigationProgress (e.g. after
      // a React hot-reload or error boundary reset) starts from a clean state.
      isAnimatingRef.current = false;
    };
  }, [clearAllTimers]);

  return (
    <div
      aria-hidden="true"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        height: "2px",
        zIndex: 999999,
        pointerEvents: "none",
        opacity,
        transition: "opacity 300ms ease",
      }}
    >
      <div
        style={{
          height: "100%",
          width: `${progress}%`,
          background:
            "linear-gradient(90deg, #3541ED 0%, #6672F5 55%, #a5acff 100%)",
          transition:
            progress === 100
              ? "width 200ms ease-in"
              : "width 600ms cubic-bezier(0.25, 0.46, 0.45, 0.94)",
          boxShadow:
            "0 0 10px rgba(53, 65, 237, 0.7), 0 0 4px rgba(53, 65, 237, 0.4)",
          borderRadius: "0 2px 2px 0",
          willChange: "width",
        }}
      />
    </div>
  );
}
