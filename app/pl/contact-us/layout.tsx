import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";
import { createRegionPageMetadataFallback } from "@/lib/seo";

const fallbackMetadata: Metadata = createRegionPageMetadataFallback({
  region: "pl",
  globalPath: "/help-center/contact-us",
  title: "Contact PineGen AI | Support in Poland",
  description: "Need help with PineGen AI, TradingView Pine Script strategy generation, validation errors, or subscriptions in Poland? Contact our support team.",
  origin: getConfig().MAIN_DOMAIN,
});

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/pl/contact-us", fallbackMetadata);
}

export default function ContactUsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
