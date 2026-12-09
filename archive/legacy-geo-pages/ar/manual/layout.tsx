import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import Script from "next/script";
import { buildLocaleContentPageAeoGraph } from "@/app/lib/schema/aeo";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "وثائق وأدلة PineGen AI | PineScript AI",
  description:
    "استكشف وثائق PineGen AI لمعرفة كيفية كتابة مطالبات أفضل، واستخدام الميزات بفعالية، وبناء استراتيجيات TradingView تم التحقق من صحتها باستخدام Pine Script AI.",
  openGraph: {
    title: "وثائق وأدلة PineGen AI | PineScript AI",
    description:
      "استكشف وثائق PineGen AI لمعرفة كيفية كتابة مطالبات أفضل، واستخدام الميزات بفعالية، وبناء استراتيجيات TradingView تم التحقق من صحتها باستخدام Pine Script AI.",
    url: `${getConfig().MAIN_DOMAIN}/ar/manual`,
    siteName: "PineGen AI",
    locale: "ar",
    type: "website",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/ar/manual`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/ar/manual", fallbackMetadata);
}

export default function ArManualLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Script
        id="aeo-manual-ar"
        type="application/ld+json"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildLocaleContentPageAeoGraph({
              baseUrl: getConfig().MAIN_DOMAIN,
              localePath: "ar",
              localeCode: "ar",
              pagePath: "manual",
              title: "وثائق وأدلة PineGen AI | PineScript AI",
              description:
                "استكشف وثائق PineGen AI لمعرفة كيفية كتابة مطالبات أفضل، واستخدام الميزات بفعالية، وبناء استراتيجيات TradingView تم التحقق من صحتها باستخدام Pine Script AI.",
            }),
          ),
        }}
      />
      {children}
    </>
  );
}
