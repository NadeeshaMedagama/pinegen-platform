import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import Script from "next/script";
import { buildLocaleContentPageAeoGraph } from "@/app/lib/schema/aeo";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "PineGen AI 文档和指南 | AI Pine 脚本生成器",
  description:
    "瀏覽 PineGen AI 文檔，學習如何編寫更好的提示、有效使用功能以及使用 Pine Script AI 建立經過驗證的 TradingView 策略。",
  openGraph: {
    title: "PineGen AI 文档和指南 | AI Pine 脚本生成器",
    description:
      "瀏覽 PineGen AI 文檔，學習如何編寫更好的提示、有效使用功能以及使用 Pine Script AI 建立經過驗證的 TradingView 策略。",
    url: `${getConfig().MAIN_DOMAIN}/zh/manual`,
    siteName: "PineGen AI",
    locale: "zh",
    type: "website",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/zh/manual`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/zh/manual", fallbackMetadata);
}

export default function ZhManualLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Script
        id="aeo-manual-zh"
        type="application/ld+json"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildLocaleContentPageAeoGraph({
              baseUrl: getConfig().MAIN_DOMAIN,
              localePath: "zh",
              localeCode: "zh",
              pagePath: "manual",
              title: "PineGen AI 文档和指南 | AI Pine 脚本生成器",
              description:
                "瀏覽 PineGen AI 文檔，學習如何編寫更好的提示、有效使用功能以及使用 Pine Script AI 建立經過驗證的 TradingView 策略。",
            }),
          ),
        }}
      />
      {children}
    </>
  );
}
