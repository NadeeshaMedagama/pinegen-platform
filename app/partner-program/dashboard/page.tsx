import type { Metadata } from "next";
import DashboardClient from "@/app/components/affiliates/dashboard/DashboardClient";
import getConfig from "@/app/utils/config";

export const metadata: Metadata = {
  title: "Partner Dashboard | PineGen AI",
  description:
    "Manage your PineGen AI partner earnings, view referrals, track payouts, and copy your partnership affiliate link.",
  robots: { index: false, follow: false },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/partner-program/dashboard`,
  },
};

export default function PartnerDashboardPage() {
  return <DashboardClient />;
}
