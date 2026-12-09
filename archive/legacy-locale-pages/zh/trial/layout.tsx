import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { buildLocaleContentPageAeoGraph } from "@/app/lib/schema/aeo";
import AeoJsonLd from "@/app/components/seo/AeoJsonLd";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "使用 PineGen AI 產生 TradingView 策略 | Pine Script AI 生成器",
  description:
    "使用 PineGen AI 和 PineScript AI 產生 TradingView 策略。取得經過驗證、無錯誤的程式碼，透過聊天進行最佳化，在圖表上預覽，並取得回測總結。",
  openGraph: {
    title: "使用 PineGen AI 產生 TradingView 策略 | Pine Script AI 生成器",
    description:
      "使用 PineGen AI 和 PineScript AI 產生 TradingView 策略。取得經過驗證、無錯誤的程式碼，透過聊天進行最佳化，在圖表上預覽，並取得回測總結。",
    url: `${getConfig().MAIN_DOMAIN}/zh/trial`,
    siteName: "PineGen AI",
    locale: "zh",
    type: "website",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/zh/trial`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/zh/trial", fallbackMetadata);
}

export default function ZhTrialLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <AeoJsonLd
        id="aeo-trial-zh"
        data={buildLocaleContentPageAeoGraph({
          baseUrl: getConfig().MAIN_DOMAIN,
          localePath: "zh",
          localeCode: "zh",
          pagePath: "trial",
          title: fallbackMetadata.title as string,
          description: fallbackMetadata.description as string,
        })}
      />
      {children}
    </>
  );
}
