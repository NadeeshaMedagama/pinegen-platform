import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { ogImagePath } from "@/app/lib/ogImage";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";
import { createRegionPageMetadataFallback } from "@/lib/seo";

const title = "Generate TradingView Strategies | Pine Script AI Generator";
const description =
  "Use PineGen AI to generate TradingView strategies with Pine Script AI. Get validated, error-free code, refine with chat, preview on charts, and get backtest summary.";

const baseMetadata = createRegionPageMetadataFallback({
  region: "global",
  globalPath: "/trial",
  title,
  description,
  origin: getConfig().MAIN_DOMAIN,
});

const fallbackMetadata: Metadata = {
  ...baseMetadata,
  keywords: [
    "pine script ai",
    "pine script generator",
    "free trial",
    "tradingview",
    "AI trading",
    "strategy generator",
    "pine script code generator",
  ],
  openGraph: {
    ...(typeof baseMetadata.openGraph === "object" ? baseMetadata.openGraph : {}),
    images: [
      {
        url: ogImagePath,
        width: 1200,
        height: 630,
        alt: "PineGen AI - Generate Pine Script strategies with AI",
      },
    ],
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    site: "@pinescriptsai",
    creator: "@pinescriptsai",
    images: [ogImagePath],
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/trial", fallbackMetadata);
}

export default function TrialLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
