import type { Metadata } from "next";
import Script from "next/script";
import getConfig from "@/app/utils/config";
import { buildLocaleContentPageAeoGraph } from "@/app/lib/schema/aeo";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const title = "PineGen KI-Support | Schnelle Hilfe erhalten";
const description =
  "Holen Sie sich Hilfe zu PineGen AI. Stellen Sie Fragen, lösen Sie häufige Probleme und erhalten Sie gezielte Unterstützung.";

const fallbackMetadata: Metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    url: `${getConfig().MAIN_DOMAIN}/de/support`,
    siteName: "PineGen AI",
    locale: "de",
    type: "website",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/de/support`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/de/support", fallbackMetadata);
}

export default function DeSupportLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Script
        id="aeo-support-de"
        type="application/ld+json"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildLocaleContentPageAeoGraph({
              baseUrl: getConfig().MAIN_DOMAIN,
              localePath: "de",
              localeCode: "de",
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
