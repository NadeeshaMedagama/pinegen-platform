import type { Metadata } from "next";
import AffiliatePageClient from "@/app/components/affiliates/PageClient";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";
const domain = getConfig().MAIN_DOMAIN.replace(/\/+$/, "");
const fallbackMetadata: Metadata = {
    title: "Partner & Affiliate Program | PineGen AI",
    description:
        "Partner with PineGen AI and earn 30% recurring commissions promoting the #1 Pine Script AI generator for TradingView. Dedicated support, training, and custom sponsorship packages.",
    openGraph: {
        title: "Partner & Affiliate Program | PineGen AI",
        description:
            "Partner with PineGen AI and earn 30% recurring commissions promoting the #1 Pine Script AI generator for TradingView.",
        url: `${domain}/partner-program`,
        siteName: "PineGen AI",
        type: "website",
    },
    twitter: {
        card: "summary_large_image",
        title: "Partner & Affiliate Program | PineGen AI",
        description:
            "Earn 30% recurring commissions with the PineGen AI Influencer & Affiliate Partner Program.",
    },
    alternates: {
        canonical: `${domain}/partner-program`,
    },
};
export async function generateMetadata(): Promise<Metadata> {
    return mergeRouteSeoOntoMetadata("/affiliates", fallbackMetadata);
}
export default function AffiliatesPublicPage() {
    return <AffiliatePageClient />;
}
