import type { Metadata } from "next";
import {
  buildPricingMetadata,
  PricingPageWithCms,
} from "@/app/components/pricing/PricingWithCms";

export async function generateMetadata(): Promise<Metadata> {
  return buildPricingMetadata("sg", "/sg/pricing");
}

export default async function SGPricingPage() {
  return <PricingPageWithCms cmsLocale="sg" />;
}
