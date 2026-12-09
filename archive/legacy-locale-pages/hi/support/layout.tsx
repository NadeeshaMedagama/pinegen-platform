import type { Metadata } from "next";
import Script from "next/script";
import getConfig from "@/app/utils/config";
import { buildLocaleContentPageAeoGraph } from "@/app/lib/schema/aeo";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const title = "PineGen AI सहायता | तुरंत सहायता प्राप्त करें";
const description =
  "PineGen AI से मदद प्राप्त करें। प्रश्न पूछें, सामान्य समस्याओं का समाधान करें और मार्गदर्शन प्राप्त करें।";

const fallbackMetadata: Metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    url: `${getConfig().MAIN_DOMAIN}/hi/support`,
    siteName: "PineGen AI",
    locale: "hi",
    type: "website",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/hi/support`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/hi/support", fallbackMetadata);
}

export default function HiSupportLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Script
        id="aeo-support-hi"
        type="application/ld+json"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildLocaleContentPageAeoGraph({
              baseUrl: getConfig().MAIN_DOMAIN,
              localePath: "hi",
              localeCode: "hi",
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
