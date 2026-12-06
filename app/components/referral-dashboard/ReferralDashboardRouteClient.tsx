"use client";

import React from "react";
import ReferralDashboardClient from "@/app/components/referral-dashboard/ReferralDashboardClient";
import { LocaleProvider } from "@/app/lib/LocaleProvider";

const ReferralDashboardRouteClient: React.FC = () => {
  return (
    <LocaleProvider>
      <ReferralDashboardClient />
    </LocaleProvider>
  );
};

export default ReferralDashboardRouteClient;
