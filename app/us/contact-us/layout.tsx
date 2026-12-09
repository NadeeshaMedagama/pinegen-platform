import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";
import { createRegionPageMetadataFallback } from "@/lib/seo";

const ROUTE_META = {
  title:
    "Contact PineGen AI | Help TradingView Pine Script Generation",
  description:
    "Need help with PineGen AI, Tradingview Pine Script strategy generation, validation errors, or subscriptions? Contact our support team for fast assistance and technical guidance.",
};

const fallbackMetadata: Metadata = createRegionPageMetadataFallback({
  region: "us",
  globalPath: "/help-center/contact-us",
  title: ROUTE_META.title,
  description: ROUTE_META.description,
  origin: getConfig().MAIN_DOMAIN,
});

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/us/contact-us", fallbackMetadata);
}

export default function UsContactUsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
