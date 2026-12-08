import ManualCategoryRoute from "@/app/components/manual/ManualCategoryRoute";
import { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { ogImagePath } from "@/app/lib/ogImage";

export function generateMetadata(): Metadata {
  const url = `${getConfig().MAIN_DOMAIN}/us/user-manual`;
  const title = "User Manual | PineGen AI (US)";
  const description = "Learn how to use PineGen AI with our comprehensive user manual for US users.";

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url,
      siteName: "PineGen AI",
      type: "website",
      images: [
        {
          url: ogImagePath,
          width: 1200,
          height: 630,
          alt: "PineGen AI - Generate Pine Script strategies with AI",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImagePath],
    },
    alternates: {
      canonical: url,
    },
  };
}

export default function UsUserManualPage() {
  return <ManualCategoryRoute cmsLocale="us" />;
}
