import { Metadata } from "next";
import { RefundPolicyContent } from "../components/policy/RefundPolicyContent";
import PageSchema from "@/app/components/seo/PageSchema";
import getConfig from "@/app/utils/config";
import { getLegalPolicyCms } from "@/lib/cms/load-legal-policy";
import {
  mergeRouteSeoOntoMetadata,
  resolveRouteSeoText,
} from "@/lib/cms/route-metadata";
import { normalizeSchemaIsoDate } from "@/lib/cms/support-route-seo-defaults";
import { getSchemaPlatform } from "@/lib/schema";

const REFUND_FALLBACK_SEO = {
  title: "PineGen AI Refund Policy | Subscription Eligibility and Billing Terms",
  description:
    "Review the PineGen AI refund policy to understand eligibility rules, billing terms, and how refunds are handled for subscriptions and payments.",
};

const fallbackMetadata: Metadata = {
  title: REFUND_FALLBACK_SEO.title,
  description: REFUND_FALLBACK_SEO.description,
  keywords: [
    "PineGen AI refund policy",
    "PineGen AI refunds",
    "subscription refund policy",
  ],
  openGraph: {
    title: REFUND_FALLBACK_SEO.title,
    description: REFUND_FALLBACK_SEO.description,
    url: `${getConfig().MAIN_DOMAIN}/refund`,
    type: "website",
  },
  twitter: {
    card: "summary",
    title: REFUND_FALLBACK_SEO.title,
    description: REFUND_FALLBACK_SEO.description,
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/refund`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/refund", fallbackMetadata);
}

export default async function RefundPolicyPage() {
  const [initialPolicy, seo] = await Promise.all([
    getLegalPolicyCms("refund", "en"),
    resolveRouteSeoText("/refund", REFUND_FALLBACK_SEO),
  ]);
  const canonicalUrl = getSchemaPlatform().services.canonicalUrl.build(
    "global",
    "/refund",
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
            dateModified: normalizeSchemaIsoDate(initialPolicy?.lastUpdated),
          },
          breadcrumbLabel: "Refund Policy",
        }}
      />
      <RefundPolicyContent initialPolicy={initialPolicy} />
    </>
  );
}
