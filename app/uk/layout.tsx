import { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";
import { createRegionPageMetadataFallback } from "@/lib/seo";

const title = "Generate Pine Script for TradingView with AI | PineGen AI";
const description =
  "Got a trading idea? PineGen AI writes it as Pine Script v6 for TradingView - generate, fix and test your strategy without writing code.";

const fallbackMetadata: Metadata = createRegionPageMetadataFallback({
  region: "uk",
  globalPath: "/",
  title,
  description,
  origin: getConfig().MAIN_DOMAIN,
});

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/uk", fallbackMetadata);
}

export default function UKRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {children}
    </>
  );
}
