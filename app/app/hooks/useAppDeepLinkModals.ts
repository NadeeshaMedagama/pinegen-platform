"use client";

import { useEffect, useRef } from "react";
import {
  shouldOpenPricingPlansModal,
  stripAppUpgradeModalParamsFromUrl,
} from "@/lib/appDeepLinks";

/**
 * Opens the Pricing Plans modal when landing on /app?modal=upgrade (or ?upgrade=true).
 */
export function useAppDeepLinkModals(
  authInitialized: boolean,
  isAuthenticated: boolean,
  setShowPricingModal: (show: boolean) => void,
) {
  const consumedRef = useRef(false);

  useEffect(() => {
    if (!authInitialized || !isAuthenticated) return;
    if (typeof window === "undefined") return;
    if (consumedRef.current) return;

    const params = new URLSearchParams(window.location.search);
    if (!shouldOpenPricingPlansModal(params)) return;

    consumedRef.current = true;
    setShowPricingModal(true);

    const url = new URL(window.location.href);
    stripAppUpgradeModalParamsFromUrl(url);
    const qs = url.searchParams.toString();
    window.history.replaceState(
      {},
      "",
      url.pathname + (qs ? `?${qs}` : "") + url.hash,
    );
  }, [authInitialized, isAuthenticated, setShowPricingModal]);
}
