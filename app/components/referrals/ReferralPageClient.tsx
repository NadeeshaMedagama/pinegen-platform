"use client";

import React from "react";
import ReferralHero from "./ReferralHero";
import ReferralHowItWorks from "./ReferralHowItWorks";
import ReferralFAQ from "./ReferralFAQ";
import StartBuilding from "@/app/components/landing/startBuilding";
import { useLocale } from "@/app/lib/useLocale";

const ReferralPageClient: React.FC = () => {
  const locale = useLocale();

  return (
    <div key={locale}>
      <ReferralHero />
      <ReferralHowItWorks />
      <ReferralFAQ />
      <StartBuilding quoteKey="referrals" className="" />
    </div>
  );
};

export default ReferralPageClient;
