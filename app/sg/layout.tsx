import { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";
import { createRegionPageMetadataFallback } from "@/lib/seo";

const title = "Pine Script AI Generator for TradingView Singapore | PineGen AI";
const description =
  "Generate, fix and backtest TradingView Pine Script with AI. PineGen AI helps Singapore traders turn ideas into validated v6 strategies - no coding needed.";

const fallbackMetadata: Metadata = createRegionPageMetadataFallback({
  region: "sg",
  globalPath: "/",
  title,
  description,
  origin: getConfig().MAIN_DOMAIN,
});

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/sg", fallbackMetadata);
}

export default function SGRootLayout({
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
