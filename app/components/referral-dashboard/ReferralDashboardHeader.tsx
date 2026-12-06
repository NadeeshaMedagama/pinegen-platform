"use client";

import React from "react";
import { useSafeTranslation } from "@/app/lib/useSafeTranslation";

const ReferralDashboardHeader: React.FC = () => {
  const { getTranslation } = useSafeTranslation("Referrals.dashboard.header");

  return (
    <header className="mb-10 sm:mb-12 lg:mb-14 text-center">
      <h1 className="text-[#FCFAFA] font-extrabold text-5xl md:text-[40px] lg:text-5xl leading-[1.15]">
        {getTranslation("dashboard", "Dashboard")}
      </h1>
    </header>
  );
};

export default ReferralDashboardHeader;