import type { Metadata } from "next";
import Script from "next/script";
import SupportPageClient from "@/app/support/SupportPageClient";
import getConfig from "@/app/utils/config";
import { buildLocaleContentPageAeoGraph } from "@/app/lib/schema/aeo";
import { mergeRouteSeoOntoMetadata } from "../../../../lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "Support Centre | PineGen AI",
  description:
    "Get help with PineGen AI. Ask questions, solve common issues, and get guided support.",
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/sg/support`,
  },
  robots: {
    index: false,
    follow: true,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/sg/support", fallbackMetadata);
}

export default function SupportPage() {
  return (
    <div className="min-h-screen bg-[#191919]">
      <Script
        id="aeo-support-sg"
        type="application/ld+json"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildLocaleContentPageAeoGraph({
              baseUrl: getConfig().MAIN_DOMAIN,
              localePath: "sg",
              localeCode: "en-SG",
              pagePath: "support",
              title: "Support Centre | PineGen AI",
              description:
                "Get help with PineGen AI. Ask questions, solve common issues, and get guided support.",
            }),
          ),
        }}
      />
      <SupportPageClient />
    </div>
  );
}

