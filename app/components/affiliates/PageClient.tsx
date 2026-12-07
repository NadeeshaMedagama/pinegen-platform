"use client";

import React, { useCallback } from "react";
import Link from "next/link";
import { FiArrowRight } from "react-icons/fi";
import AffiliateHero from "./Hero";
import AffiliateWhy from "./Why";
import AffiliateAction from "./Action";
import AffiliateHowItWorks from "./HowItWorks";
import AffiliateApply from "./Apply";
import { LocaleProvider } from "@/app/lib/LocaleProvider";

export default function AffiliatePageClient() {
  const scrollToApply = useCallback(() => {
    const el = document.getElementById("partner-apply");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  const scrollToHowItWorks = useCallback(() => {
    const el = document.getElementById("how-it-works");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  return (
    <LocaleProvider>
      <div className="min-h-screen bg-[#0D0C0E] text-white" >
        <div className="bg-[#18181D] border-b border-white/10 px-4 py-2 text-center text-xs text-[#9CA3AF]">
          <span>Already an approved PineGen AI partner?</span>{" "}
          <Link
            href="/partner-program/dashboard"
            className="text-[#767EF6] hover:text-[#A5ACFF] font-semibold underline ml-1 inline-flex items-center gap-1 transition-colors"
          >
            Access Your Partner Dashboard <FiArrowRight className="w-3 h-3" />
          </Link>
        </div>

        <AffiliateHero
          onApplyClick={scrollToApply}
          onHowItWorksClick={scrollToHowItWorks}
        />

        <AffiliateWhy />

        <AffiliateAction />

        <AffiliateHowItWorks />

        <AffiliateApply />

      </div>
    </LocaleProvider>
  );
}
