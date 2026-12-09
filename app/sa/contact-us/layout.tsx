import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";
import { createRegionPageMetadataFallback } from "@/lib/seo";

const fallbackMetadata: Metadata = createRegionPageMetadataFallback({
  region: "sa",
  globalPath: "/help-center/contact-us",
  title: "Contact PineGen AI | Support in Saudi Arabia",
  description: "Need help with PineGen AI, TradingView Pine Script strategy generation, validation errors, or subscriptions in Saudi Arabia? Contact our support team.",
  origin: getConfig().MAIN_DOMAIN,
});

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/sa/contact-us", fallbackMetadata);
}

export default function ContactUsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
