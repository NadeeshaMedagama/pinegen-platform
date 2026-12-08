import type { Metadata } from "next";
import {
  buildPricingMetadata,
  PricingPageWithCms,
} from "@/app/components/pricing/PricingWithCms";

export async function generateMetadata(): Promise<Metadata> {
  return buildPricingMetadata("au", "/au/pricing");
}

export default async function AUPricingPage() {
  return <PricingPageWithCms cmsLocale="au" />;
}
