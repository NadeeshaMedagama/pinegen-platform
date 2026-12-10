"use client";

import { useEffect } from "react";
import { sendGTMEvent } from "@next/third-parties/google";
import dynamic from "next/dynamic";
import Hero from "@/app/components/Hero";
import { LocaleProvider } from "@/app/lib/LocaleProvider";
import type { PricingCurrencyContext } from "@/app/components/pricing/pricingCurrencyContext";
import type { LandingFaqDisplayItem } from "@/app/components/landing/FAQ";

// Defer chat widget - FloatingSupportChatBox.tsx is 44 KB of JS that's invisible on page load.
// Dynamic import keeps it off the critical parse path.
const FloatingSupportChat = dynamic(
  () => import("@/app/components/FloatingSupportChat"),
  { ssr: false },
);

type Mode = "en-root" | "locale";

export default function LandingHomePageClient({
  mode,
  pricingCurrencyContext,
  faqItems,
}: {
  mode: Mode;
  pricingCurrencyContext?: PricingCurrencyContext | null;
  faqItems?: readonly LandingFaqDisplayItem[];
}) {
  useEffect(() => {
    try {
      sendGTMEvent({
        event: "page_view_manual",
        page_name: "home_page",
      });
    } catch (error) {
      console.debug("GTM event error:", error);
    }
  }, []);

  useEffect(() => {
    const deferredTracking = () => {
      setTimeout(() => {
        const getDeviceType = () => {
          const ua = navigator.userAgent;
          if (
            /Mobi|Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
              ua,
            )
          ) {
            return "mobile";
          }
          return "desktop";
        };

        const deviceType = getDeviceType();
        void fetch("/api/track", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ deviceType }),
        });
        sessionStorage.setItem("deviceTracked", "true");
      }, 3000);
    };

    deferredTracking();
  }, []);

  const body = (
    <>
      <Hero
        showFeaturedResources={mode === "en-root"}
        pricingCurrencyContext={pricingCurrencyContext}
        faqItems={faqItems}
      />
      <FloatingSupportChat isOpen={false} onClose={() => {}} />
    </>
  );

  if (mode === "en-root") {
    return <LocaleProvider>{body}</LocaleProvider>;
  }

  return (
    <LocaleProvider>
      <main>{body}</main>
    </LocaleProvider>
  );
}
