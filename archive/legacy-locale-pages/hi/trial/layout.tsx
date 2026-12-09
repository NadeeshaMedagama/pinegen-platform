import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { buildLocaleContentPageAeoGraph } from "@/app/lib/schema/aeo";
import AeoJsonLd from "@/app/components/seo/AeoJsonLd";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "पाइन स्क्रिप्ट AI जनरेटर के साथ एक ट्रेडिंगव्यू स्ट्रैटेजी बनाएं",
  description:
    "PineGen AI का उपयोग करके Pine Script AI के साथ TradingView रणनीतियाँ बनाएँ। सत्यापित, त्रुटि-रहित कोड प्राप्त करें, चैट के माध्यम से सुधार करें, चार्ट पर पूर्वावलोकन करें और बैकटेस्ट सारांश प्राप्त करें।",
  openGraph: {
    title: "पाइन स्क्रिप्ट AI जनरेटर के साथ एक ट्रेडिंगव्यू स्ट्रैटेजी बनाएं",
    description:
      "PineGen AI का उपयोग करके Pine Script AI के साथ TradingView रणनीतियाँ बनाएँ। सत्यापित, त्रुटि-रहित कोड प्राप्त करें, चैट के माध्यम से सुधार करें, चार्ट पर पूर्वावलोकन करें और बैकटेस्ट सारांश प्राप्त करें।",
    url: `${getConfig().MAIN_DOMAIN}/hi/trial`,
    siteName: "PineGen AI",
    locale: "hi",
    type: "website",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/hi/trial`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/hi/trial", fallbackMetadata);
}

export default function HiTrialLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <AeoJsonLd
        id="aeo-trial-hi"
        data={buildLocaleContentPageAeoGraph({
          baseUrl: getConfig().MAIN_DOMAIN,
          localePath: "hi",
          localeCode: "hi",
          pagePath: "trial",
          title: fallbackMetadata.title as string,
          description: fallbackMetadata.description as string,
        })}
      />
      {children}
    </>
  );
}
