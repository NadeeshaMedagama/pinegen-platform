"use client";

import React from "react";
import ReferralPageClient from "@/app/components/referrals/ReferralPageClient";
import { LocaleProvider } from "@/app/lib/LocaleProvider";

const ReferralsRouteClient: React.FC = () => {
  return (
    <LocaleProvider>
      <ReferralPageClient />
    </LocaleProvider>
  );
};

export default ReferralsRouteClient;
