import type { Metadata } from "next";
import getConfig from "@/app/utils/config";

export const dynamic = "force-dynamic";
import { buildLocaleContentPageAeoGraph } from "@/app/lib/schema/aeo";
import AeoJsonLd from "@/app/components/seo/AeoJsonLd";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "PineGen AI | Pine Script AI 生成器定價方案",
  description:
    "探索 PineGen AI 的 PineScript AI 生成定價方案。比較不同的方案、功能和訂閱選項，以建立和回測 PineScript 程式碼。",
  openGraph: {
    title: "PineGen AI | Pine Script AI 生成器定價方案",
    description:
      "探索 PineGen AI 的 PineScript AI 生成定價方案。比較不同的方案、功能和訂閱選項，以建立和回測 PineScript 程式碼。",
    url: `${getConfig().MAIN_DOMAIN}/zh/pricing`,
    siteName: "PineGen AI",
    locale: "zh",
    type: "website",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/zh/pricing`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/zh/pricing", fallbackMetadata);
}

export default function ZhPricingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <AeoJsonLd
        id="aeo-pricing-zh"
        data={buildLocaleContentPageAeoGraph({
          baseUrl: getConfig().MAIN_DOMAIN,
          localePath: "zh",
          localeCode: "zh",
          pagePath: "pricing",
          title: fallbackMetadata.title as string,
          description: fallbackMetadata.description as string,
        })}
      />
      {children}
    </>
  );
}
