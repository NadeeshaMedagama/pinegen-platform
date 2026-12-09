import type { Metadata } from "next";
import Script from "next/script";
import getConfig from "@/app/utils/config";
import { buildLocaleContentPageAeoGraph } from "@/app/lib/schema/aeo";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const title = "PineGen AI 支持 | 获取快速帮助";
const description =
  "从 PineGen AI 获取帮助。提出问题，解决常见问题，并获得指导和支持。";

const fallbackMetadata: Metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    url: `${getConfig().MAIN_DOMAIN}/zh/support`,
    siteName: "PineGen AI",
    locale: "zh",
    type: "website",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/zh/support`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/zh/support", fallbackMetadata);
}

export default function ZhSupportLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Script
        id="aeo-support-zh"
        type="application/ld+json"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildLocaleContentPageAeoGraph({
              baseUrl: getConfig().MAIN_DOMAIN,
              localePath: "zh",
              localeCode: "zh",
              pagePath: "support",
              title,
              description,
            }),
          ),
        }}
      />
      {children}
    </>
  );
}
