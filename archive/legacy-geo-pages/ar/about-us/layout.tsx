import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "نبذة عن PineGen AI | قصتنا ورسالتنا ورؤيتنا لتقنية PineScript AI",
  description:
    "اكتشف القصة وراء PineGen AI، ولماذا قمنا ببناء منصة Pine Script AI، ومهمتنا المتمثلة في تبسيط عملية إنشاء كود TradingView Pine Script للمتداولين في جميع أنحاء العالم.",
  openGraph: {
    title: "نبذة عن PineGen AI | قصتنا ورسالتنا ورؤيتنا لتقنية PineScript AI",
    description:
      "اكتشف القصة وراء PineGen AI، ولماذا قمنا ببناء منصة Pine Script AI، ومهمتنا المتمثلة في تبسيط عملية إنشاء كود TradingView Pine Script للمتداولين في جميع أنحاء العالم.",
    url: `${getConfig().MAIN_DOMAIN}/ar/about-us`,
    siteName: "PineGen AI",
    locale: "ar",
    type: "website",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/ar/about-us`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/ar/about-us", fallbackMetadata);
}

export default function ArAboutUsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
