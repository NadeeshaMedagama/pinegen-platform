import type { Metadata } from "next";
import ReferralsRouteClient from "@/app/components/referrals/ReferralsRouteClient";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const domain = getConfig().MAIN_DOMAIN.replace(/\/+$/, "");

const fallbackMetadata: Metadata = {
  title: "Referral Program | PineGen AI",
  description:
    "Invite traders to PineGen AI and earn free credits. Share your referral link with friends, trading communities, or team members and get bonus credits automatically.",
  openGraph: {
    title: "Referral Program | PineGen AI",
    description:
      "Invite traders to PineGen AI and earn free credits. Share your referral link with friends, trading communities, or team members and get bonus credits automatically.",
    url: `${domain}/earn-credit`,
    siteName: "PineGen AI",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Referral Program | PineGen AI",
    description:
      "Invite traders to PineGen AI and earn free credits automatically.",
  },
  alternates: {
    canonical: `${domain}/earn-credit`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/referrals", fallbackMetadata);
}

export default function ReferralsPage() {
  return <ReferralsRouteClient />;
}
