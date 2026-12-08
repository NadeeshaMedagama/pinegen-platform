import type { Metadata } from "next";
import {
  buildPricingMetadata,
  PricingPageWithCms,
} from "@/app/components/pricing/PricingWithCms";

export async function generateMetadata(): Promise<Metadata> {
  return buildPricingMetadata("uk", "/uk/pricing");
}

export default async function UKPricingPage() {
  return <PricingPageWithCms cmsLocale="uk" />;
}
