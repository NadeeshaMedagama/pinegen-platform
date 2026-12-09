import type { Metadata } from "next";
import getConfig from "@/app/utils/config";

export const dynamic = "force-dynamic";
import { buildLocaleContentPageAeoGraph } from "@/app/lib/schema/aeo";
import AeoJsonLd from "@/app/components/seo/AeoJsonLd";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "خطط أسعار مولد الذكاء الاصطناعي من باين جين | باين سكريبت",
  description:
    "ابحث عن إجابات حول Pine Script AI لـ TradingView، بما في ذلك الإنشاء والتحقق في الوقت الفعلي والتسعير والاشتراكات ودعم استكشاف الأخطاء وإصلاحها.",
  openGraph: {
    title: "خطط أسعار مولد الذكاء الاصطناعي من باين جين | باين سكريبت",
    description:
      "ابحث عن إجابات حول Pine Script AI لـ TradingView، بما في ذلك الإنشاء والتحقق في الوقت الفعلي والتسعير والاشتراكات ودعم استكشاف الأخطاء وإصلاحها.",
    url: `${getConfig().MAIN_DOMAIN}/ar/pricing`,
    siteName: "PineGen AI",
    locale: "ar",
    type: "website",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/ar/pricing`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/ar/pricing", fallbackMetadata);
}

export default function ArPricingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <AeoJsonLd
        id="aeo-pricing-ar"
        data={buildLocaleContentPageAeoGraph({
          baseUrl: getConfig().MAIN_DOMAIN,
          localePath: "ar",
          localeCode: "ar",
          pagePath: "pricing",
          title: fallbackMetadata.title as string,
          description: fallbackMetadata.description as string,
        })}
      />
      {children}
    </>
  );
}
