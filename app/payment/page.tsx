"use client";

import { useEffect } from "react";

/**
 * Legacy compatibility route.
 * Custom payment UI was removed; users should start checkout from /pricing or in-app upgrade.
 */
export default function PaymentLegacyRedirectPage() {
  useEffect(() => {
    window.location.replace("/pricing");
  }, []);

  return (
    <div className="min-h-[100dvh] bg-[#191919] text-white flex items-center justify-center">
      <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#191919] px-5 py-4">
        <span className="inline-block h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
        <span className="text-sm text-white/80">Redirecting…</span>
      </div>
    </div>
  );
}

