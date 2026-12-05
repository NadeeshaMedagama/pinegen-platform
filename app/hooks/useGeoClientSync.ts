"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  adaptToNetworkRegionChange,
  fetchGeoHint,
  reconcileStickyGeoState,
  seedDetectedRegionFromQuery,
  subscribeGeoTabSync,
} from "@/app/lib/geoClientSync";

/**
 * Cross-tab geo sync, cookie/localStorage reconciliation, and passive network adaptation.
 */
export function useGeoClientSync(): void {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const syncingRef = useRef(false);

  useEffect(() => {
    return subscribeGeoTabSync(pathname, router);
  }, [pathname, router]);

  useEffect(() => {
    seedDetectedRegionFromQuery();

    let cancelled = false;

    async function runSync(forceHint = false) {
      if (syncingRef.current) return;
      syncingRef.current = true;
      try {
        const hint = await fetchGeoHint(forceHint);
        if (!hint || cancelled) return;
        await reconcileStickyGeoState(hint);
        if (cancelled) return;
        adaptToNetworkRegionChange(pathname, hint, router);
      } finally {
        syncingRef.current = false;
      }
    }

    const timer = setTimeout(() => {
      if (!cancelled) {
        void runSync(true);
      }
    }, 1000);

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void runSync(false);
      }
    };

    const onOnline = () => {
      void runSync(true);
    };

    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        void runSync(true);
      }
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("online", onOnline);
    window.addEventListener("pageshow", onPageShow);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [pathname, router]);
}
