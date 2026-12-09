import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import Script from "next/script";
import { buildLocaleAeoGraph } from "@/app/lib/schema/aeo";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const title = "ट्रेडिंगव्यू के लिए पाइन स्क्रिप्ट एआई जनरेटर | पाइनजेन एआई";
const description =
  "PineGen के Pine Script AI कोड जनरेटर के साथ TradingView रणनीतियाँ बनाएँ, उनमें सुधार करें और उनका बैकटेस्ट करें। रीयल-टाइम सत्यापन, लाइव प्रीव्यू चार्ट और तेज़ पुनरावृत्ति। कोडिंग की कोई आवश्यकता नहीं।";

const fallbackMetadata: Metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    url: `${getConfig().MAIN_DOMAIN}/hi`,
    siteName: "PineGen AI",
    locale: "hi",
    type: "website",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/hi`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/hi", fallbackMetadata);
}

export default function HiLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Script
        id="aeo-webpage-hi"
        type="application/ld+json"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildLocaleAeoGraph({
              baseUrl: getConfig().MAIN_DOMAIN,
              localePath: "hi",
              localeCode: "hi",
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
