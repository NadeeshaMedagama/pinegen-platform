import { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";
import { createRegionPageMetadataFallback } from "@/lib/seo";

const title = "PineGen AI | AI-Powered Pine Script Generator for TradingView in Thailand";
const description =
  "PineGen AI is the best Pine Script code generator for TradingView in Thailand. Instantly create, refine, and backtest AI-powered trading strategies. No coding required.";

const fallbackMetadata: Metadata = createRegionPageMetadataFallback({
  region: "th",
  globalPath: "/",
  title,
  description,
  origin: getConfig().MAIN_DOMAIN,
});

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/th", fallbackMetadata);
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
