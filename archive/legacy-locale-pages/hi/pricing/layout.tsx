import type { Metadata } from "next";
import getConfig from "@/app/utils/config";

export const dynamic = "force-dynamic";
import { buildLocaleContentPageAeoGraph } from "@/app/lib/schema/aeo";
import AeoJsonLd from "@/app/components/seo/AeoJsonLd";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "पाइनजेन एआई | पाइन स्क्रिप्ट एआई जेनरेटर मूल्य निर्धारण योजनाएं",
  description:
    "पाइनस्क्रिप्ट एआई जनरेशन के लिए पाइनजेन एआई की मूल्य योजनाओं का अन्वेषण करें। पाइनस्क्रिप्ट कोड जनरेट करने और बैकटेस्ट करने के लिए योजनाओं, सुविधाओं और सब्सक्रिप्शन की तुलना करें।",
  openGraph: {
    title: "पाइनजेन एआई | पाइन स्क्रिप्ट एआई जेनरेटर मूल्य निर्धारण योजनाएं",
    description:
      "पाइनस्क्रिप्ट एआई जनरेशन के लिए पाइनजेन एआई की मूल्य योजनाओं का अन्वेषण करें। पाइनस्क्रिप्ट कोड जनरेट करने और बैकटेस्ट करने के लिए योजनाओं, सुविधाओं और सब्सक्रिप्शन की तुलना करें।",
    url: `${getConfig().MAIN_DOMAIN}/hi/pricing`,
    siteName: "PineGen AI",
    locale: "hi",
    type: "website",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/hi/pricing`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/hi/pricing", fallbackMetadata);
}

export default function HiPricingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <AeoJsonLd
        id="aeo-pricing-hi"
        data={buildLocaleContentPageAeoGraph({
          baseUrl: getConfig().MAIN_DOMAIN,
          localePath: "hi",
          localeCode: "hi",
          pagePath: "pricing",
          title: fallbackMetadata.title as string,
          description: fallbackMetadata.description as string,
        })}
      />
      {children}
    </>
  );
}
