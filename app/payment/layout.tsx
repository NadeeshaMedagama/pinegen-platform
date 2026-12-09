import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "Secure Checkout | PineGen AI Pricing & Subscription for Pine Script AI",
  description:
    "Complete your PineGen AI subscription securely and unlock Pine Script AI generation with real-time validated code, strategy refinement, and faster TradingView backtesting.",
  openGraph: {
    title: "Secure Checkout | PineGen AI Pricing & Subscription for Pine Script AI",
    description:
      "Complete your PineGen AI subscription securely and unlock Pine Script AI generation with real-time validated code, strategy refinement, and faster TradingView backtesting.",
    url: `${getConfig().MAIN_DOMAIN}/payment`,
    siteName: "PineGen AI",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Secure Checkout | PineGen AI Pricing & Subscription for Pine Script AI",
    description:
      "Complete your PineGen AI subscription securely and unlock Pine Script AI generation with real-time validated code, strategy refinement, and faster TradingView backtesting.",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/payment`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/payment", fallbackMetadata);
}

export default function PaymentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
