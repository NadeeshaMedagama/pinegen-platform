"use client";

import React from "react";
import { useSafeTranslation } from "@/app/lib/useSafeTranslation";
import ReferralStepsGrid from "@/app/components/referral-dashboard/ReferralStepsGrid";

const ReferralHowItWorks: React.FC = () => {
  const { getTranslation } = useSafeTranslation("Referrals.howItWorks");

  return (
    <section
      id="how-it-works"
      className="relative w-full flex flex-col items-center justify-center overflow-hidden bg-[#191919] py-12 sm:py-16 lg:py-20"
    >
      <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 md:px-8 lg:px-12">
        <h2
          className="text-center text-[#FCFAFA] mb-8 sm:mb-10 lg:mb-12 text-2xl md:text-3xl lg:text-[40px] font-extrabold leading-tight"
        >
          {getTranslation("title", "How It Works")}
        </h2>

        <ReferralStepsGrid />
      </div>
    </section>
  );
};

export default ReferralHowItWorks;
