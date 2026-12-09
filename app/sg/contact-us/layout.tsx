import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";
import { createRegionPageMetadataFallback } from "@/lib/seo";

const fallbackMetadata: Metadata = createRegionPageMetadataFallback({
  region: "sg",
  globalPath: "/help-center/contact-us",
  title: "Contact PineGen AI | TradingView Pine Script Support",
  description: "Contact PineGen AI for help with Pine Script on TradingView. Email us or book a 1:1 call - 24/7 chat support.",
  origin: getConfig().MAIN_DOMAIN,
});

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/sg/contact-us", fallbackMetadata);
}

export default function SGContactUsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
