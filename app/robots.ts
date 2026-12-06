import { MetadataRoute } from "next";
import getConfig from "@/app/utils/config";
import { isProductionMarketingHost } from "@/lib/cms/environment";

export default function robots(): MetadataRoute.Robots {
  const mainDomain = getConfig().MAIN_DOMAIN;

  // Derive the host from the build-time MAIN_DOMAIN config so this route
  // remains statically renderable and CDN-cacheable. The same allowlist
  // check applies: only pinegen.ai / www.pinegen.ai get the full rule-set;
  // staging, QA and preview deployments are completely blocked from indexing.
  const isQaOrNonProdEnv =
    process.env.APP_ENV === "qa" ||
    process.env.NEXT_PUBLIC_APP_ENV === "qa" ||
    process.env.VERCEL_ENV === "preview";

  if (isQaOrNonProdEnv || !isProductionMarketingHost(mainDomain)) {
    return {
      rules: {
        userAgent: "*",
        disallow: "/",
      },
    };
  }

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/cms-editor-space",
        "/admin/",
        "/private/",
        "/cgi-bin/",
        "/temp/",
        "/?_escaped_fragment_=",
        "/uploads/",
        "/blog/null",
        "/*/blog/null",
        "/cdn-cgi/",
      ],
    },
    sitemap: `${mainDomain}/sitemap.xml`,
    host: mainDomain,
  };
}
