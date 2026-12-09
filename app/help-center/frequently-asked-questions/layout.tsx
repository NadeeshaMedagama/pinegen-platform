import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";
import { createRegionPageMetadataFallback } from "@/lib/seo";

export const dynamic = "force-dynamic";

const title = "PineGen AI FAQ | Pine Script AI for TradingView";
const description =
  "Find answers about Pine Script AI for TradingView, including generation, real-time validation, pricing, subscriptions, and troubleshooting support.";

const fallbackMetadata: Metadata = {
  ...createRegionPageMetadataFallback({
    region: "global",
    globalPath: "/help-center/frequently-asked-questions",
    title,
    description,
    origin: getConfig().MAIN_DOMAIN,
  }),
  keywords: [
    "PineGen AI FAQ",
    "pine script generator FAQ",
    "tradingview pine script ai",
    "Pine Script AI for TradingView",
  ],
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/help-center/frequently-asked-questions", fallbackMetadata);
}

export default function FaqLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
