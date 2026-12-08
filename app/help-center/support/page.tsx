import type { Metadata } from "next";
import PageSchema from "@/app/components/seo/PageSchema";
import SupportPageClient from "@/app/support/SupportPageClient";
import getConfig from "@/app/utils/config";
import {
  mergeRouteSeoOntoMetadata,
  resolveRouteSeoText,
} from "@/lib/cms/route-metadata";
import { getSchemaPlatform } from "@/lib/schema";

const domain = getConfig().MAIN_DOMAIN.replace(/\/+$/, "");

const SUPPORT_FALLBACK_SEO = {
  title: "Support Centre | PineGen AI",
  description:
    "Get help with PineGen AI. Ask questions, solve common issues, and get guided support.",
};

const fallbackMetadata: Metadata = {
  title: SUPPORT_FALLBACK_SEO.title,
  description: SUPPORT_FALLBACK_SEO.description,
  openGraph: {
    title: SUPPORT_FALLBACK_SEO.title,
    description: SUPPORT_FALLBACK_SEO.description,
    url: `${domain}/help-center/support`,
    siteName: "PineGen AI",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: SUPPORT_FALLBACK_SEO.title,
    description: SUPPORT_FALLBACK_SEO.description,
  },
  alternates: {
    canonical: `${domain}/help-center/support`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/help-center/support", fallbackMetadata);
}

export default async function SupportPage() {
  const seo = await resolveRouteSeoText(
    "/help-center/support",
    SUPPORT_FALLBACK_SEO,
  );
  const canonicalUrl = getSchemaPlatform().services.canonicalUrl.build(
    "global",
    "/help-center/support",
  );

  return (
    <div className="min-h-screen bg-[#191919]">
      <PageSchema
        input={{
          template: "info",
          page: {
            canonicalUrl,
            title: seo.title,
            description: seo.description,
            region: "global",
          },
          breadcrumbLabel: "Support",
        }}
      />
      <SupportPageClient />
    </div>
  );
}
