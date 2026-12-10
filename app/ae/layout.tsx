import { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";
import { createRegionPageMetadataFallback } from "@/lib/seo";

const title = "PineGen AI | AI-Powered Pine Script Generator for TradingView in United Arab Emirates";
const description =
  "PineGen AI is the best Pine Script code generator for TradingView in United Arab Emirates. Instantly create, refine, and backtest AI-powered trading strategies. No coding required.";

const fallbackMetadata: Metadata = createRegionPageMetadataFallback({
  region: "ae",
  globalPath: "/",
  title,
  description,
  origin: getConfig().MAIN_DOMAIN,
});

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/ae", fallbackMetadata);
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
