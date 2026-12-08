import type { Metadata } from "next";
import ReferralDashboardRouteClient from "@/app/components/referral-dashboard/ReferralDashboardRouteClient";
import getConfig from "@/app/utils/config";

export const metadata: Metadata = {
  title: "Referral Dashboard | PineGen AI",
  description:
    "Share your PineGen AI referral link, invite friends, and earn free credits.",
  robots: { index: false, follow: false },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/earn-credit/dashboard`,
  },
};

export default function EarnCreditDashboardPage() {
  return <ReferralDashboardRouteClient />;
}
