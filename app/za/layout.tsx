import { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";
import { createRegionPageMetadataFallback } from "@/lib/seo";

const title = "PineGen AI | AI-Powered Pine Script Generator for TradingView in South Africa";
const description =
  "PineGen AI is the best Pine Script code generator for TradingView in South Africa. Instantly create, refine, and backtest AI-powered trading strategies. No coding required.";

const fallbackMetadata: Metadata = createRegionPageMetadataFallback({
  region: "za",
  globalPath: "/",
  title,
  description,
  origin: getConfig().MAIN_DOMAIN,
});

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/za", fallbackMetadata);
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
