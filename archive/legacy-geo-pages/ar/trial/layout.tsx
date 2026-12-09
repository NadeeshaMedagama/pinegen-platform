import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { buildLocaleContentPageAeoGraph } from "@/app/lib/schema/aeo";
import AeoJsonLd from "@/app/components/seo/AeoJsonLd";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "إنشاء استراتيجيات TradingView | مولد الذكاء الاصطناعي Pine Script",
  description:
    "استخدم PineGen AI لإنشاء استراتيجيات TradingView باستخدام Pine Script AI. احصل على كود برمجي خالٍ من الأخطاء ومُدقَّق، وقم بتحسينه عبر الدردشة، وشاهد معاينات على الرسوم البيانية، واحصل على ملخص لاختبارات الأداء السابقة.",
  openGraph: {
    title: "إنشاء استراتيجيات TradingView | مولد الذكاء الاصطناعي Pine Script",
    description:
      "استخدم PineGen AI لإنشاء استراتيجيات TradingView باستخدام Pine Script AI. احصل على كود برمجي خالٍ من الأخطاء ومُدقَّق، وقم بتحسينه عبر الدردشة، وشاهد معاينات على الرسوم البيانية، واحصل على ملخص لاختبارات الأداء السابقة.",
    url: `${getConfig().MAIN_DOMAIN}/ar/trial`,
    siteName: "PineGen AI",
    locale: "ar",
    type: "website",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/ar/trial`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/ar/trial", fallbackMetadata);
}

export default function ArTrialLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <AeoJsonLd
        id="aeo-trial-ar"
        data={buildLocaleContentPageAeoGraph({
          baseUrl: getConfig().MAIN_DOMAIN,
          localePath: "ar",
          localeCode: "ar",
          pagePath: "trial",
          title: fallbackMetadata.title as string,
          description: fallbackMetadata.description as string,
        })}
      />
      {children}
    </>
  );
}
