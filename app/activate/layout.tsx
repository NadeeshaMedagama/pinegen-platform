import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "Verify Your PineGen AI Email",
  description:
    "Verify your email to activate your PineGen AI account. Once activated, you can generate TradingView Pine Script strategies with real-time validated AI outputs.",
  openGraph: {
    title: "Verify Your PineGen AI Email",
    description:
      "Verify your email to activate your PineGen AI account. Once activated, you can generate TradingView Pine Script strategies with real-time validated AI outputs.",
    url: `${getConfig().MAIN_DOMAIN}/activate`,
    siteName: "PineGen AI",
    type: "website",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/activate`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/activate", fallbackMetadata);
}

export default function ActivateLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
