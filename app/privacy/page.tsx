import { Metadata } from "next";
import { PrivacyPolicyContent } from "../components/policy/PrivacyPolicyContent";
import PageSchema from "@/app/components/seo/PageSchema";
import getConfig from "@/app/utils/config";
import { getLegalPolicyCms } from "@/lib/cms/load-legal-policy";
import {
  mergeRouteSeoOntoMetadata,
  resolveRouteSeoText,
} from "@/lib/cms/route-metadata";
import { normalizeSchemaIsoDate } from "@/lib/cms/support-route-seo-defaults";
import { getSchemaPlatform } from "@/lib/schema";

const PRIVACY_FALLBACK_SEO = {
  title:
    "PineGen AI Privacy Policy | How We Collect, Use and Protect Your Data",
  description:
    "Read the PineGen AI privacy policy to understand how we collect, store, and protect data, including analytics, and user privacy rights.",
};

const fallbackMetadata: Metadata = {
  title: PRIVACY_FALLBACK_SEO.title,
  description: PRIVACY_FALLBACK_SEO.description,
  keywords: ["PineGen AI privacy policy", "privacy PineGen AI"],
  openGraph: {
    title: PRIVACY_FALLBACK_SEO.title,
    description: PRIVACY_FALLBACK_SEO.description,
    url: `${getConfig().MAIN_DOMAIN}/privacy`,
    type: "website",
  },
  twitter: {
    card: "summary",
    title: PRIVACY_FALLBACK_SEO.title,
    description: PRIVACY_FALLBACK_SEO.description,
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/privacy`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/privacy", fallbackMetadata);
}

export default async function PrivacyPolicyPage() {
  const [initialPolicy, seo] = await Promise.all([
    getLegalPolicyCms("privacy", "en"),
    resolveRouteSeoText("/privacy", PRIVACY_FALLBACK_SEO),
  ]);
  const canonicalUrl = getSchemaPlatform().services.canonicalUrl.build(
    "global",
    "/privacy",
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
          breadcrumbLabel: "Privacy Policy",
        }}
      />
      <PrivacyPolicyContent initialPolicy={initialPolicy} />
    </>
  );
}
