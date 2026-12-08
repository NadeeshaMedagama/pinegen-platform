import { Metadata } from "next";
import { RefundPolicyContent } from "@/app/components/policy/RefundPolicyContent";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "PineGen AI Refund Policy | Subscription Eligibility and Billing Terms",
  description:
    "Review the PineGen AI refund policy to understand eligibility rules, billing terms, and how refunds are handled for subscriptions and payments.",
  keywords: [
    "PineGen AI refund policy",
    "PineGen AI refunds",
    "subscription refund policy",
  ],
  openGraph: {
    title: "PineGen AI Refund Policy | Subscription Eligibility and Billing Terms",
    description:
      "Review the PineGen AI refund policy to understand eligibility rules, billing terms, and how refunds are handled for subscriptions and payments.",
    url: `${getConfig().MAIN_DOMAIN}/refund`,
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "PineGen AI Refund Policy | Subscription Eligibility and Billing Terms",
    description:
      "Review the PineGen AI refund policy to understand eligibility rules, billing terms, and how refunds are handled for subscriptions and payments.",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/refund`,
  },
  robots: {
    index: false,
    follow: true,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/us/refund", fallbackMetadata);
}

export default function RefundPage() {
  return <RefundPolicyContent />;
}


