import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import Script from "next/script";
import { buildLocaleAeoGraph } from "@/app/lib/schema/aeo";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const title = "TradingView 的 Pine Script AI 產生器 | PineGen AI";
const description =
  "使用 PineGen 的 PineScript AI 程式碼產生器，建構、優化和回測 TradingView 策略。即時驗證、即時預覽圖表，迭代速度更快。無需編寫程式碼。";

const fallbackMetadata: Metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    url: `${getConfig().MAIN_DOMAIN}/zh`,
    siteName: "PineGen AI",
    locale: "zh",
    type: "website",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/zh`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/zh", fallbackMetadata);
}

export default function ZhLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Script
        id="aeo-webpage-zh"
        type="application/ld+json"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildLocaleAeoGraph({
              baseUrl: getConfig().MAIN_DOMAIN,
              localePath: "zh",
              localeCode: "zh",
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
