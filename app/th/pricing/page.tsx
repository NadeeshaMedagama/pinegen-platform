import type { Metadata } from "next";
import {
  buildPricingMetadata,
  PricingPageWithCms,
} from "@/app/components/pricing/PricingWithCms";

export async function generateMetadata(): Promise<Metadata> {
  return buildPricingMetadata("th", "/th/pricing");
}

export default async function PricingPage() {
  return <PricingPageWithCms cmsLocale="th" />;
}
