import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "Sign Up Free | PineGen AI | Pine Script Generator for TradingView",
  description:
    "Sign up for PineGen AI and start building TradingView Pine Script strategies using AI. Get validated, error-free code with live preview and backtesting summary.",
  openGraph: {
    title: "Sign Up Free | PineGen AI | Pine Script Generator for TradingView",
    description:
      "Sign up for PineGen AI and start building TradingView Pine Script strategies using AI. Get validated, error-free code with live preview and backtesting summary.",
    url: `${getConfig().MAIN_DOMAIN}/signup`,
    siteName: "PineGen AI",
    type: "website",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/signup`,
  },
  robots: { index: false, follow: false },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/signup", fallbackMetadata);
}

export default function SignupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
