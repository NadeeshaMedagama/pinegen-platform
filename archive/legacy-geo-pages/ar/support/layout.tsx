import type { Metadata } from "next";
import Script from "next/script";
import getConfig from "@/app/utils/config";
import { buildLocaleContentPageAeoGraph } from "@/app/lib/schema/aeo";
import { mergeRouteSeoOntoMetadata } from "../../../../lib/cms/route-metadata";

const title = "دعم PineGen AI | احصل على المساعدة بسرعة";
const description =
  "احصل على المساعدة في استخدام PineGen AI. اطرح أسئلتك، وحل المشكلات الشائعة، واحصل على التوجيه.";

const fallbackMetadata: Metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    url: `${getConfig().MAIN_DOMAIN}/ar/support`,
    siteName: "PineGen AI",
    locale: "ar",
    type: "website",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/ar/support`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/ar/support", fallbackMetadata);
}

export default function ArSupportLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Script
        id="aeo-support-ar"
        type="application/ld+json"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildLocaleContentPageAeoGraph({
              baseUrl: getConfig().MAIN_DOMAIN,
              localePath: "ar",
              localeCode: "ar",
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
