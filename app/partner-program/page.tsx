import type { Metadata } from "next";
import AffiliatePageClient from "@/app/components/affiliates/PageClient";
import PageSchema from "@/app/components/seo/PageSchema";
import getConfig from "@/app/utils/config";
import {
  mergeRouteSeoOntoMetadata,
  resolveRouteSeoText,
} from "@/lib/cms/route-metadata";
import { getSchemaPlatform } from "@/lib/schema";

const domain = getConfig().MAIN_DOMAIN.replace(/\/+$/, "");

const PARTNER_FALLBACK_SEO = {
  title: "Partnership Program | PineGen AI",
  description:
    "Partner with PineGen AI and earn 30% recurring commissions promoting the #1 Pine Script AI generator for TradingView. Dedicated support, training, and custom sponsorship packages.",
};

const fallbackMetadata: Metadata = {
  title: PARTNER_FALLBACK_SEO.title,
  description: PARTNER_FALLBACK_SEO.description,
  openGraph: {
    title: PARTNER_FALLBACK_SEO.title,
    description:
      "Partner with PineGen AI and earn 30% recurring commissions promoting the #1 Pine Script AI generator for TradingView.",
    url: `${domain}/partner-program`,
    siteName: "PineGen AI",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: PARTNER_FALLBACK_SEO.title,
    description:
      "Earn 30% recurring commissions with the PineGen AI Influencer & Affiliate Partner Program.",
  },
  alternates: {
    canonical: `${domain}/partner-program`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/partner-program", fallbackMetadata);
}

export default async function PartnerProgramPublicPage() {
  const seo = await resolveRouteSeoText(
    "/partner-program",
    PARTNER_FALLBACK_SEO,
  );
  const canonicalUrl = getSchemaPlatform().services.canonicalUrl.build(
    "global",
    "/partner-program",
  );

  return (
    <>
      <PageSchema
        input={{
          template: "info",
          page: {
            canonicalUrl,
            title: seo.title,
            description: seo.description,
            region: "global",
          },
          breadcrumbLabel: "Partner Program",
        }}
      />
      <AffiliatePageClient />
    </>
  );
}
