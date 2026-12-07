import { Metadata } from "next";
import { TermsPolicyContent } from "@/app/components/policy/TermsPolicyContent";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "PineGen AI Terms of Service | Platform Use, Subscriptions and Account Rules",
  description:
    "Review PineGen AI Terms of Service covering subscriptions, acceptable use, account responsibilities, and policies for using our Pine Script AI Generator.",
  keywords: ["terms PineGen AI", "subscription terms", "PineGen AI"],
  openGraph: {
    title: "PineGen AI Terms of Service | Platform Use, Subscriptions and Account Rules",
    description:
      "Review PineGen AI Terms of Service covering subscriptions, acceptable use, account responsibilities, and policies for using our Pine Script AI Generator.",
    url: `${getConfig().MAIN_DOMAIN}/zh/terms-and-conditions`,
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "PineGen AI Terms of Service | Platform Use, Subscriptions and Account Rules",
    description:
      "Review PineGen AI Terms of Service covering subscriptions, acceptable use, account responsibilities, and policies for using our Pine Script AI Generator.",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/terms-and-conditions`,
  },
  robots: {
    index: false,
    follow: true,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/zh/terms-and-conditions", fallbackMetadata);
}

export default function TermsAndConditionsPage() {
  return <TermsPolicyContent />;
}



