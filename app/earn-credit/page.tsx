import type { Metadata } from "next";
import PageSchema from "@/app/components/seo/PageSchema";
import ReferralsRouteClient from "@/app/components/referrals/ReferralsRouteClient";
import getConfig from "@/app/utils/config";
import {
  mergeRouteSeoOntoMetadata,
  resolveRouteSeoText,
} from "@/lib/cms/route-metadata";
import { getSchemaPlatform } from "@/lib/schema";

const domain = getConfig().MAIN_DOMAIN.replace(/\/+$/, "");

const EARN_CREDIT_FALLBACK_SEO = {
  title: "Earn Credit – Referral Program | PineGen AI",
  description:
    "Invite traders to PineGen AI and earn free credits. Share your referral link with friends, trading communities, or team members and get bonus credits automatically.",
};

const fallbackMetadata: Metadata = {
  title: EARN_CREDIT_FALLBACK_SEO.title,
  description: EARN_CREDIT_FALLBACK_SEO.description,
  openGraph: {
    title: EARN_CREDIT_FALLBACK_SEO.title,
    description: EARN_CREDIT_FALLBACK_SEO.description,
    url: `${domain}/earn-credit`,
    siteName: "PineGen AI",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: EARN_CREDIT_FALLBACK_SEO.title,
    description:
      "Invite traders to PineGen AI and earn free credits automatically.",
  },
  alternates: {
    canonical: `${domain}/earn-credit`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/earn-credit", fallbackMetadata);
}

export default async function EarnCreditPage() {
  const platform = getSchemaPlatform();
  const [seo, faq] = await Promise.all([
    resolveRouteSeoText("/earn-credit", EARN_CREDIT_FALLBACK_SEO),
    platform.services.faq.resolve({ set: "referral", region: "global" }),
  ]);
  const canonicalUrl = platform.services.canonicalUrl.build(
    "global",
    "/earn-credit",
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
          breadcrumbLabel: "Earn Credit",
          faq,
        }}
      />
      <ReferralsRouteClient />
    </>
  );
}
