import { Metadata } from "next";
import { TermsPolicyContent } from "../components/policy/TermsPolicyContent";
import PageSchema from "@/app/components/seo/PageSchema";
import getConfig from "@/app/utils/config";
import { getLegalPolicyCms } from "@/lib/cms/load-legal-policy";
import {
  mergeRouteSeoOntoMetadata,
  resolveRouteSeoText,
} from "@/lib/cms/route-metadata";
import { normalizeSchemaIsoDate } from "@/lib/cms/support-route-seo-defaults";
import { getSchemaPlatform } from "@/lib/schema";

const TERMS_FALLBACK_SEO = {
  title:
    "PineGen AI Terms of Service | Platform Use, Subscriptions and Account Rules",
  description:
    "Review PineGen AI Terms of Service covering subscriptions, acceptable use, account responsibilities, and policies for using our Pine Script AI Generator.",
};

const fallbackMetadata: Metadata = {
  title: TERMS_FALLBACK_SEO.title,
  description: TERMS_FALLBACK_SEO.description,
  keywords: ["terms PineGen AI", "subscription terms", "PineGen AI"],
  openGraph: {
    title: TERMS_FALLBACK_SEO.title,
    description: TERMS_FALLBACK_SEO.description,
    url: `${getConfig().MAIN_DOMAIN}/terms-and-conditions`,
    type: "website",
  },
  twitter: {
    card: "summary",
    title: TERMS_FALLBACK_SEO.title,
    description: TERMS_FALLBACK_SEO.description,
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/terms-and-conditions`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/terms-and-conditions", fallbackMetadata);
}

export default async function TermsAndConditionsPage() {
  const [initialPolicy, seo] = await Promise.all([
    getLegalPolicyCms("terms", "en"),
    resolveRouteSeoText("/terms-and-conditions", TERMS_FALLBACK_SEO),
  ]);
  const canonicalUrl = getSchemaPlatform().services.canonicalUrl.build(
    "global",
    "/terms-and-conditions",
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
          breadcrumbLabel: "Terms and Conditions",
        }}
      />
      <TermsPolicyContent initialPolicy={initialPolicy} />
    </>
  );
}
