import type { Metadata } from "next";
import {
  buildPricingMetadata,
  PricingPageWithCms,
} from "@/app/components/pricing/PricingWithCms";
import { withDefaultSocialImages } from "@/app/lib/ogImage";
import getConfig from "@/app/utils/config";

export async function generateMetadata(): Promise<Metadata> {
  const meta = await buildPricingMetadata("en", "/pricing");
  const canonicalUrl = `${getConfig().MAIN_DOMAIN.replace(/\/+$/, "")}/pricing`;
  const defaultTitle = "PineGen AI | Pine Script AI Generator Pricing Plans";
  const defaultDesc =
    "Explore PineGen AI pricing plans for Pine Script AI generation. Compare plans, features, and subscriptions to build and backtest Pine Script code.";

  // If the CMS route SEO mistakenly returns the homepage title, force the pricing title
  const titleStr = String(meta.title || "");
  const isHomepageTitle =
    titleStr.toLowerCase().includes("best pine script") &&
    !titleStr.toLowerCase().includes("pricing");
  const titleToUse = isHomepageTitle ? defaultTitle : meta.title || defaultTitle;
  const descriptionToUse = isHomepageTitle
    ? defaultDesc
    : meta.description || defaultDesc;

  return withDefaultSocialImages({
    ...meta,
    title: titleToUse,
    description: descriptionToUse,
    openGraph: {
      ...meta.openGraph,
      title: titleToUse,
      description: descriptionToUse,
      url: canonicalUrl,
    },
    alternates: {
      ...meta.alternates,
      canonical: canonicalUrl,
    },
  });
}

export default async function PricingPage() {
  return <PricingPageWithCms cmsLocale="en" />;
}
