"use client";

import { useEffect } from "react";
import { sendGTMEvent } from "@next/third-parties/google";
import PricingSection from "@/app/components/pricing/PricingSection";
import { LocaleProvider } from "@/app/lib/LocaleProvider";
import type { PricingCurrencyContext } from "./PricingWithCms";
import type { PricingFaqDisplayItem } from "./PricingFAQ";

interface PricingRouteClientProps {
  currencyContext?: PricingCurrencyContext | null;
  faqItems?: readonly PricingFaqDisplayItem[];
}

export default function PricingRouteClient({
  currencyContext,
  faqItems,
}: PricingRouteClientProps = {}) {
  useEffect(() => {
    try {
      sendGTMEvent({
        event: "page_view_manual",
        page_name: "pricing",
      });
    } catch (error) {
      console.debug("GTM event error:", error);
    }
  }, []);

  return (
    <LocaleProvider>
      <PricingSection
        fullPage={true}
        currencyContext={currencyContext}
        faqItems={faqItems}
      />
    </LocaleProvider>
  );
}
