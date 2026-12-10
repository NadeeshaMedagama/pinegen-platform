import type { Metadata } from "next";
import getConfig from "@/app/utils/config";

export const metadata: Metadata = {
  title: "PineGen AI App | Generate TradingView Pine Script Strategies with AI",
  description:
    "Use the PineGen AI app to generate TradingView Pine Script code with real-time validation, live preview, and faster iteration. Build, refine, and backtest in minutes. No coding required.",
  openGraph: {
    title:
      "PineGen AI App | Generate TradingView Pine Script Strategies with AI",
    description:
      "Use the PineGen AI app to generate TradingView Pine Script code with real-time validation, live preview, and faster iteration. Build, refine, and backtest in minutes. No coding required.",
    url: `${getConfig().MAIN_DOMAIN}/app`,
    siteName: "PineGen AI",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title:
      "PineGen AI App | Generate TradingView Pine Script Strategies with AI",
    description:
      "Use the PineGen AI app to generate TradingView Pine Script code with real-time validation, live preview, and faster iteration. Build, refine, and backtest in minutes. No coding required.",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/app`,
  },
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return children;
}
