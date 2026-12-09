import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "पाइनजेन AI के बारे में | पाइन स्क्रिप्ट AI के लिए कहानी, विज़न",
  description:
    "PineGen AI के पीछे की कहानी जानें, हमने Pine Script AI प्लेटफॉर्म क्यों बनाया और दुनिया भर के व्यापारियों के लिए TradingView Pine Script कोड जनरेशन को सरल बनाने के हमारे मिशन के बारे में जानें।",
  openGraph: {
    title: "पाइनजेन AI के बारे में | पाइन स्क्रिप्ट AI के लिए कहानी, विज़न",
    description:
      "PineGen AI के पीछे की कहानी जानें, हमने Pine Script AI प्लेटफॉर्म क्यों बनाया और दुनिया भर के व्यापारियों के लिए TradingView Pine Script कोड जनरेशन को सरल बनाने के हमारे मिशन के बारे में जानें।",
    url: `${getConfig().MAIN_DOMAIN}/hi/about-us`,
    siteName: "PineGen AI",
    locale: "hi",
    type: "website",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/hi/about-us`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/hi/about-us", fallbackMetadata);
}

export default function HiAboutUsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
