import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import Script from "next/script";
import { buildLocaleContentPageAeoGraph } from "@/app/lib/schema/aeo";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "पाइनजेन एआई दस्तावेज़ीकरण और उपयोगकर्ता मार्गदर्शिका",
  description:
    "बेहतर प्रॉम्प्ट लिखने, सुविधाओं का प्रभावी ढंग से उपयोग करने और पाइन स्क्रिप्ट एआई के साथ मान्य ट्रेडिंगव्यू रणनीतियाँ बनाने के तरीके जानने के लिए पाइनजेन एआई दस्तावेज़ देखें।",
  openGraph: {
    title: "पाइनजेन एआई दस्तावेज़ीकरण और उपयोगकर्ता मार्गदर्शिका",
    description:
      "बेहतर प्रॉम्प्ट लिखने, सुविधाओं का प्रभावी ढंग से उपयोग करने और पाइन स्क्रिप्ट एआई के साथ मान्य ट्रेडिंगव्यू रणनीतियाँ बनाने के तरीके जानने के लिए पाइनजेन एआई दस्तावेज़ देखें।",
    url: `${getConfig().MAIN_DOMAIN}/hi/manual`,
    siteName: "PineGen AI",
    locale: "hi",
    type: "website",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/hi/manual`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/hi/manual", fallbackMetadata);
}

export default function HiManualLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Script
        id="aeo-manual-hi"
        type="application/ld+json"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildLocaleContentPageAeoGraph({
              baseUrl: getConfig().MAIN_DOMAIN,
              localePath: "hi",
              localeCode: "hi",
              pagePath: "manual",
              title: "पाइनजेन एआई दस्तावेज़ीकरण और उपयोगकर्ता मार्गदर्शिका",
              description:
                "बेहतर प्रॉम्प्ट लिखने, सुविधाओं का प्रभावी ढंग से उपयोग करने और पाइन स्क्रिप्ट एआई के साथ मान्य ट्रेडिंगव्यू रणनीतियाँ बनाने के तरीके जानने के लिए पाइनजेन एआई दस्तावेज़ देखें।",
            }),
          ),
        }}
      />
      {children}
    </>
  );
}
