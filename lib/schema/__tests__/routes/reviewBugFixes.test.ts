/** @jest-environment node */
/**
 * Regression tests for all 7 bugs and clean-up items found in the 610-URL live review:
 * - Bug 1: Regional features pages (/us, /uk, /au, /sg, etc.) emit url/@id/breadcrumb === canonical.
 * - Bug 2: URL-only redirects (e.g. /uk/about-us, /fr/privacy, /us/pine-scripts-ai-ar) give browsers
 *          and Googlebot the exact same 302 in both proxy-geo-redirect.ts and Cloudflare Worker,
 *          while crawlers still skip visitor-country/cookie geo-redirects.
 * - Bug 3 (D16 revised): createdAt is datePublished (stable across Strapi v5 re-publishes),
 *          dateModified = max(updatedAt, publishedAt, createdAt) >= datePublished, and sorting uses createdAt:desc.
 * - Bug 4: Strapi cover width/height (e.g. 1140x520) flow into og:image, twitter:image, and primaryImageOfPage;
 *          unknown dimensions on custom images are omitted (1200x630 default applies only to /og.png).
 * - Bug 5: FAQ and Contact breadcrumbs use localized resolveBreadcrumbLabels on /fr, /tr, and /sa.
 * - Bug 6: The 3 fixed blogRedirects categories and all 16 /de, /hi, /it, /zh paths (contact-us, manual,
 *          support, trial) + /de/register & /de/forgot-password resolve in a single 301 hop.
 * - Bug 7: Visible FAQ questions normalize Markdown backticks via toPlainQuestionText matching JSON-LD Question.name;
 *          a number the writer typed ("1. ") stays on both, as on the live site (DECISIONS PR-13).
 * - Clean-ups & /email-unsubscribe: PageSchema.tsx does not call getRouteSeo, /email-unsubscribe is noindex,
 *          and .gitignore ignores .idea/ & .DS_Store.
 * - Redirect budget: identical retired-locale rules are grouped as `/:locale(de|hi|it|zh)/…` (Next.js
 *          matches them natively; expandRedirectSource() restores the per-locale list for literal readers),
 *          the total stays below Next.js's 1,000 custom-route warning, and 2 legacy /blog slugs that relied
 *          on a Strapi category lookup in proxy.ts now have explicit 1-hop rules.
 */
jest.unmock("next/server");

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { NextRequest } from "next/server";
import {
  DEFAULT_OG_IMAGE_HEIGHT,
  DEFAULT_OG_IMAGE_WIDTH,
  withDefaultSocialImages,
} from "@/app/lib/ogImage";
import {
  getPostModifiedDate,
  getPostPublishDate,
} from "@/app/lib/resourceDates";
import {
  buildResourcePostMetadata,
  resolveResourceCoverImage,
} from "@/app/lib/resourceMetadata";
import {
  buildHotPostsQueryParams,
  buildRegularPostsQueryParams,
} from "@/app/lib/resourceCollection";
import { mergeAndSortResourcePosts, normalizeResourcePost } from "@/app/lib/resourcePosts";
import redirectsConfig from "@/config/redirects.json";
import { generateRedirects } from "@/config/redirects.js";
import { GEO_REGION_CODES, type RegionCode } from "@/config/regions";
import { toPlainQuestionText } from "@/lib/faq/buildFaqSchema";
import { tryGeoRegionRedirect } from "@/lib/geo/proxy-geo-redirect";
import { expandRedirectSource } from "@/lib/redirects/expand-redirect-source.js";
import {
  getSchemaPlatform,
  type JsonLd,
  type JsonLdDocument,
} from "@/lib/schema";
import {
  DEFAULT_FAKE_STRAPI_URL,
  createFakeServices,
} from "@/lib/schema/testing/createFakeServices";

const REPO_ROOT = resolve(__dirname, "../../../..");
const BROWSER_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const GOOGLEBOT_UA =
  "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";

function findByType(doc: JsonLdDocument | null, type: string): JsonLd | undefined {
  return doc?.["@graph"].find((n) => n["@type"] === type);
}

type RedirectRule = { source: string; destination: string; statusCode?: number; permanent?: boolean };
type PathKey = { name: string | number; modifier: string };

// Next.js's own compiled path-to-regexp: the matcher Next.js (and its routes-manifest) use for `redirects`.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const nextPathToRegexp = require("next/dist/compiled/path-to-regexp") as {
  pathToRegexp: (
    path: string,
    keys?: PathKey[],
    options?: { strict?: boolean; sensitive?: boolean; delimiter?: string },
  ) => RegExp;
  compile: (path: string, options?: { validate?: boolean }) => (params: Record<string, unknown>) => string;
};

/**
 * First-match redirect resolution the way Next.js does it: case-insensitive source regex
 * (strict, plus the optional trailing "/" the build adds), destination params filled in,
 * unused source params (e.g. `:locale`) not appended. Returns null when no rule matches.
 */
function nextJsFirstMatch(rules: readonly RedirectRule[], pathname: string): string | null {
  for (const rule of rules) {
    const keys: PathKey[] = [];
    const compiled = nextPathToRegexp.pathToRegexp(rule.source, keys, {
      strict: true,
      sensitive: false,
      delimiter: "/",
    });
    const match = new RegExp(compiled.source.replace(/\$$/, "(?:/)?$"), "i").exec(pathname);
    if (!match) continue;
    const params: Record<string, unknown> = {};
    keys.forEach((key, index) => {
      const value = match[index + 1];
      if (value === undefined) return;
      params[String(key.name)] =
        key.modifier === "*" || key.modifier === "+" ? value.split("/") : value;
    });
    return nextPathToRegexp.compile(rule.destination, { validate: false })(params) || "/";
  }
  return null;
}

describe("610-URL live review fixes (Bugs 1–7, clean-ups, and /email-unsubscribe)", () => {
  describe("Bug 1: Every features route emits url, @id, and final breadcrumb equal to its canonical", () => {
    const ALL_FEATURES_REGIONS: readonly RegionCode[] = [
      "global",
      ...GEO_REGION_CODES.filter((r) => r !== "ar"),
    ];

    it("FeaturesPageWithCms builds canonicalUrl from routePath instead of canonicalUrl.build(region, '/features')", () => {
      const src = readFileSync(
        resolve(REPO_ROOT, "app/components/features/FeaturesPageWithCms.tsx"),
        "utf8",
      );
      expect(src).toContain("platform.services.ids.absolute(routePath)");
      expect(src).not.toContain('canonicalUrl.build(region, "/features")');
    });

    it.each(ALL_FEATURES_REGIONS)(
      "features page for region '%s' has WebPage.url, @id, and last breadcrumb matching canonical",
      async (region) => {
        const services = createFakeServices();
        const platform = getSchemaPlatform(services);
        const routePath =
          region === "global" ? "/features" : `/${region}/features`;
        const canonicalUrl = services.ids.absolute(routePath);

        const doc = await platform.buildPageGraph({
          template: "features",
          page: {
            canonicalUrl,
            title: `PineGen AI Features (${region})`,
            description: "Pine Script v6 feature overview.",
            region,
            servedLocale: region === "fr" ? "fr" : region === "tr" ? "tr" : region === "sa" ? "sa" : "en",
          },
          heading: "PineGen AI Features",
          sections: [
            {
              id: "ai-generator",
              title: "AI Generator",
              description: "Generate Pine Script v6 from English prompts.",
            },
          ],
          featureList: ["AI Generator"],
        });

        expect(doc).not.toBeNull();
        const webPage = findByType(doc, "WebPage");
        expect(webPage?.url).toBe(canonicalUrl);
        expect(webPage?.["@id"]).toBe(`${canonicalUrl}#webpage`);

        const breadcrumb = findByType(doc, "BreadcrumbList");
        const items = (breadcrumb?.itemListElement as JsonLd[]) ?? [];
        expect(items.length).toBeGreaterThanOrEqual(2);
        expect(items[items.length - 1]?.item).toBe(canonicalUrl);

        const itemList = findByType(doc, "ItemList");
        expect(itemList?.["@id"]).toBe(`${canonicalUrl}#features-list`);
        const firstFeature = (itemList?.itemListElement as JsonLd[])?.[0];
        expect(firstFeature?.url).toBe(`${canonicalUrl}#ai-generator`);
      },
    );
  });

  describe("Bug 2: URL-only regional fallback redirects apply identically to browsers and Googlebot", () => {
    const UNKNOWN_REGIONAL_CASES = [
      { path: "/uk/about-us", expectedLocation: "https://www.pinegen.ai/uk" },
      { path: "/fr/privacy", expectedLocation: "https://www.pinegen.ai/fr" },
      {
        path: "/us/pine-scripts-ai-ar",
        expectedLocation: "https://www.pinegen.ai/us",
      },
    ] as const;

    it.each(UNKNOWN_REGIONAL_CASES)(
      "proxy-geo-redirect returns identical 302 for Browser and Googlebot on $path",
      ({ path, expectedLocation }) => {
        const browserRes = tryGeoRegionRedirect(
          new NextRequest(`https://www.pinegen.ai${path}`, {
            headers: { "user-agent": BROWSER_UA },
          }),
        );
        const botRes = tryGeoRegionRedirect(
          new NextRequest(`https://www.pinegen.ai${path}`, {
            headers: { "user-agent": GOOGLEBOT_UA },
          }),
        );

        expect(browserRes.response?.status).toBe(302);
        expect(browserRes.response?.headers.get("location")).toBe(expectedLocation);
        expect(botRes.response?.status).toBe(302);
        expect(botRes.response?.headers.get("location")).toBe(expectedLocation);
      },
    );

    it("Googlebot still skips visitor-country geo-redirect on / and /pricing while browsers receive 302", () => {
      for (const path of ["/", "/pricing"]) {
        const botRes = tryGeoRegionRedirect(
          new NextRequest(`https://www.pinegen.ai${path}`, {
            headers: {
              "user-agent": GOOGLEBOT_UA,
              "cf-ray": "test-ray",
              "cf-ipcountry": "GB",
            },
          }),
        );
        expect(botRes.response).toBeNull();

        const browserRes = tryGeoRegionRedirect(
          new NextRequest(`https://www.pinegen.ai${path}`, {
            headers: {
              "user-agent": BROWSER_UA,
              "cf-ray": "test-ray",
              "cf-ipcountry": "GB",
            },
          }),
        );
        expect(browserRes.response?.status).toBe(302);
        expect(browserRes.response?.headers.get("location")).toBe(
          path === "/"
            ? "https://www.pinegen.ai/uk"
            : "https://www.pinegen.ai/uk/pricing",
        );
      }
    });

    it("Cloudflare geo-router worker checks regionalUnavailableFallback BEFORE CRAWLER_USER_AGENT_RE", () => {
      const workerSrc = readFileSync(
        resolve(REPO_ROOT, "cloudflare-workers/geo-router/src/index.ts"),
        "utf8",
      );
      const fallbackIdx = workerSrc.indexOf("regionalUnavailableFallback(path)");
      const crawlerIdx = workerSrc.indexOf("CRAWLER_USER_AGENT_RE.test(userAgent)");
      expect(fallbackIdx).toBeGreaterThan(-1);
      expect(crawlerIdx).toBeGreaterThan(-1);
      expect(fallbackIdx).toBeLessThan(crawlerIdx);
    });
  });

  describe("Bug 3 (D16 revised): createdAt is datePublished and dateModified >= datePublished", () => {
    it("keeps stable createdAt when Strapi v5 re-publish advances publishedAt past createdAt and updatedAt", async () => {
      // Exact Strapi v5 re-publish shape seen on how-can-ai-help-debug-pine-script-faster
      const rawRecord = {
        id: 501,
        attributes: {
          slug: "how-can-ai-help-debug-pine-script-faster",
          title: "How Can AI Help Debug Pine Script Faster?",
          metadescription: "Debug Pine Script v6 faster with AI.",
          createdAt: "2025-12-12T08:00:00.000Z",
          publishedAt: "2026-11-04T10:00:00.500Z",
          updatedAt: "2026-11-04T10:00:00.200Z",
          Types: ["PineGen AI User Guides"],
        },
      };

      expect(getPostPublishDate(rawRecord)).toBe("2025-12-12T08:00:00.000Z");
      expect(getPostModifiedDate(rawRecord)).toBe("2026-11-04T10:00:00.500Z");
      expect(
        Date.parse(getPostModifiedDate(rawRecord)!) >=
          Date.parse(getPostPublishDate(rawRecord)!),
      ).toBe(true);

      const services = createFakeServices();
      const content = await services.content.toBlogPostContent(rawRecord as any, {
        categoryId: "pinegen-ai-user-guides",
      });
      expect(content?.datePublished).toBe("2025-12-12T08:00:00.000Z");
      expect(content?.dateModified).toBe("2026-11-04T10:00:00.500Z");

      const platform = getSchemaPlatform(services);
      const doc = await platform.buildPageGraph({
        template: "article",
        variant: "blogPost",
        page: {
          canonicalUrl:
            "https://www.pinegen.ai/resources/pinegen-ai-user-guides/how-can-ai-help-debug-pine-script-faster",
          title: "How Can AI Help Debug Pine Script Faster?",
          description: "Debug Pine Script v6 faster with AI.",
          region: "global",
          dateModified: content!.dateModified,
        },
        headline: content!.headline,
        articleDescription: content!.description,
        datePublished: content!.datePublished,
        dateModified: content!.dateModified,
        author: { kind: "none" },
        categoryName: "PineGen AI User Guides",
        categoryUrl: "https://www.pinegen.ai/resources/pinegen-ai-user-guides",
      });

      const posting = findByType(doc, "BlogPosting");
      expect(posting?.datePublished).toBe("2025-12-12T08:00:00.000Z");
      expect(posting?.dateModified).toBe("2026-11-04T10:00:00.500Z");

      // Post list sorting uses createdAt:desc so re-publishing does not reshuffle lists
      expect(buildHotPostsQueryParams().get("sort")).toBe("createdAt:desc");
      expect(
        buildRegularPostsQueryParams({
          start: 0,
          limit: 9,
          activeCategory: "All",
        }).get("sort"),
      ).toBe("createdAt:desc");

      const olderRepublished = normalizeResourcePost(rawRecord)!;
      const newerOriginal = normalizeResourcePost({
        id: 502,
        attributes: {
          slug: "newer-original-post",
          title: "Newer Original Post",
          description: "Body",
          createdAt: "2026-06-01T08:00:00.000Z",
          publishedAt: "2026-06-01T08:00:00.000Z",
          updatedAt: "2026-06-01T08:00:00.000Z",
          Types: ["PineGen AI User Guides"],
        },
      })!;
      expect(
        mergeAndSortResourcePosts([olderRepublished, newerOriginal]).map(
          (p) => p.attributes.slug,
        ),
      ).toEqual([
        "newer-original-post",
        "how-can-ai-help-debug-pine-script-faster",
      ]);
    });
  });

  describe("Bug 4: Real Strapi cover dimensions (e.g. 1140x520) and omission when unknown", () => {
    it("emits Strapi's real 1140x520 dimensions in og:image, twitter:image, and primaryImageOfPage", async () => {
      const attrs = {
        slug: "real-dimensions-post",
        title: "Real Dimensions Post",
        metadescription: "Testing real Strapi cover dimensions.",
        desktopView: {
          url: "/uploads/cover-1140x520.webp",
          width: 1140,
          height: 520,
        },
      };

      const cover = resolveResourceCoverImage(attrs, DEFAULT_FAKE_STRAPI_URL);
      expect(cover).toEqual({
        url: `${DEFAULT_FAKE_STRAPI_URL}/uploads/cover-1140x520.webp`,
        width: 1140,
        height: 520,
      });

      const meta = buildResourcePostMetadata({
        baseUrl: "https://www.pinegen.ai",
        sectionId: "pinegen-ai-blogs",
        fallbackSlug: "real-dimensions-post",
        imageUrl: cover?.url,
        imageWidth: cover?.width,
        imageHeight: cover?.height,
        attributes: attrs,
      });

      expect(meta.openGraph?.images).toEqual([
        {
          url: `${DEFAULT_FAKE_STRAPI_URL}/uploads/cover-1140x520.webp`,
          width: 1140,
          height: 520,
          alt: "Real Dimensions Post",
        },
      ]);
      expect(meta.twitter?.images).toEqual([
        {
          url: `${DEFAULT_FAKE_STRAPI_URL}/uploads/cover-1140x520.webp`,
          width: 1140,
          height: 520,
          alt: "Real Dimensions Post",
        },
      ]);

      const services = createFakeServices();
      const platform = getSchemaPlatform(services);
      const doc = await platform.buildPageGraph({
        template: "article",
        variant: "blogPost",
        page: {
          canonicalUrl:
            "https://www.pinegen.ai/resources/pinegen-ai-blogs/real-dimensions-post",
          title: "Real Dimensions Post",
          description: "Testing real Strapi cover dimensions.",
          region: "global",
          ogImage: cover,
        },
        headline: "Real Dimensions Post",
        image: cover?.url,
        datePublished: "2026-01-10T00:00:00Z",
        author: { kind: "none" },
        categoryName: "PineGen AI Blogs",
        categoryUrl: "https://www.pinegen.ai/resources/pinegen-ai-blogs",
      });

      const webPage = findByType(doc, "WebPage");
      expect(webPage?.primaryImageOfPage).toEqual({
        "@type": "ImageObject",
        url: `${DEFAULT_FAKE_STRAPI_URL}/uploads/cover-1140x520.webp`,
        width: 1140,
        height: 520,
      });
    });

    it("omits width and height when a custom cover has unknown dimensions, while default /og.png keeps 1200x630", async () => {
      const unknownDimMeta = withDefaultSocialImages(
        {
          title: "Unknown Size Cover",
          openGraph: {
            images: [{ url: "https://cms.example.test/uploads/no-size.webp" }],
          },
        },
        { alt: "Unknown Size Cover" },
      );
      expect(unknownDimMeta.openGraph?.images).toEqual([
        {
          url: "https://cms.example.test/uploads/no-size.webp",
          alt: "Unknown Size Cover",
        },
      ]);

      const defaultMeta = withDefaultSocialImages(
        { title: "Default Share Image" },
        { alt: "Default Share Image" },
      );
      expect(defaultMeta.openGraph?.images).toEqual([
        {
          url: "https://www.pinegen.ai/og.png?v=20250330",
          width: DEFAULT_OG_IMAGE_WIDTH,
          height: DEFAULT_OG_IMAGE_HEIGHT,
          alt: "Default Share Image",
        },
      ]);

      const services = createFakeServices();
      expect(
        services.image.ogImage({
          url: "https://cms.example.test/uploads/no-size.webp",
        }),
      ).toEqual({
        url: "https://cms.example.test/uploads/no-size.webp",
      });
    });
  });

  describe("Bug 5: Localized FAQ and Contact breadcrumbs on /fr, /tr, and /sa", () => {
    it("GeoFaqPage and GeoContactPage do not hardcode English breadcrumbLabel", () => {
      const faqSrc = readFileSync(
        resolve(REPO_ROOT, "app/components/faq/GeoFaqPage.tsx"),
        "utf8",
      );
      const contactSrc = readFileSync(
        resolve(REPO_ROOT, "app/components/contact-us/GeoContactPage.tsx"),
        "utf8",
      );
      expect(faqSrc).not.toMatch(/breadcrumbLabel:\s*["']FAQ["']/);
      expect(contactSrc).not.toMatch(/breadcrumbLabel:\s*["']Contact us["']/);
    });

    it.each([
      {
        region: "fr" as RegionCode,
        servedLocale: "fr",
        expectedContact: ["Accueil", "Nous Contacter"],
        expectedFaq: ["Accueil", "FAQ"],
      },
      {
        region: "tr" as RegionCode,
        servedLocale: "tr",
        expectedContact: ["Ana Sayfa", "İletişim"],
        expectedFaq: ["Ana Sayfa", "SSS"],
      },
      {
        region: "sa" as RegionCode,
        servedLocale: "sa",
        expectedContact: ["الرئيسية", "اتصل بنا"],
        expectedFaq: ["الرئيسية", "الأسئلة الشائعة"],
      },
    ])(
      "Contact and FAQ templates emit localized breadcrumbs for /$region",
      async ({ region, servedLocale, expectedContact, expectedFaq }) => {
        const services = createFakeServices();
        const platform = getSchemaPlatform(services);

        const contactDoc = await platform.buildPageGraph({
          template: "contact",
          page: {
            canonicalUrl: `https://www.pinegen.ai/${region}/contact-us`,
            title: "Contact",
            description: "Contact PineGen AI.",
            region,
            servedLocale,
          },
        });
        const contactCrumb = findByType(contactDoc, "BreadcrumbList");
        expect(
          (contactCrumb?.itemListElement as JsonLd[]).map((i) => i.name),
        ).toEqual(expectedContact);

        const faqDoc = await platform.buildPageGraph({
          template: "faqHub",
          page: {
            canonicalUrl: `https://www.pinegen.ai/${region}/frequently-asked-questions`,
            title: "FAQ",
            description: "Frequently asked questions.",
            region,
            servedLocale,
          },
          faq: {
            set: "hub",
            items: [{ question: "Q1?", answer: "A1." }],
            servedLocale,
            ownsFaq: true,
          },
        });
        const faqCrumb = findByType(faqDoc, "BreadcrumbList");
        expect(
          (faqCrumb?.itemListElement as JsonLd[]).map((i) => i.name),
        ).toEqual(expectedFaq);
      },
    );
  });

  describe("Bug 6: Single-hop redirects for the 3 fixed blogRedirects and retired /de, /hi, /it, /zh paths", () => {
    it("fixes the 3 blogRedirects categories and resolves retired-locale paths in 1 hop under Next.js redirect ordering", async () => {
      const blogRedirects = redirectsConfig.blogRedirects as Array<{
        oldSlug: string;
        newCategory?: string;
      }>;
      const byOldSlug = new Map(blogRedirects.map((e) => [e.oldSlug, e.newCategory]));

      expect(
        byOldSlug.get(
          "Build Session-Based-Trading-Strategies-Without-Writing-a-Single-Line-of-Code",
        ),
      ).toBe("pine-script-strategies");
      expect(byOldSlug.get("Tips-and-Tricks-fo-Effective-Prompting")).toBe(
        "pinegen-ai-user-guides",
      );
      expect(byOldSlug.get("Tips-and-Tricks-for-Effective-Prompting")).toBe(
        "pinegen-ai-user-guides",
      );

      const rawRules = (await generateRedirects({
        includeAutoDetected: false,
      })) as RedirectRule[];

      // Next.js warns (`max-custom-routes-reached`) once headers + redirects + rewrites exceed 1,000,
      // because every request is checked against them in order; next.config.js adds 1 header rule.
      // (Vercel's own limit is 2,048 routes per deployment.) Group repeated per-locale rules as
      // `/:locale(de|hi|it|zh)/…` in config/redirects.json to stay under it.
      expect(rawRules.length + 1).toBeLessThanOrEqual(1000);

      // The literal matcher below reads one locale per rule, so expand grouped sources first
      // (Next.js itself matches the grouped form natively; see the next test).
      const rules = rawRules.flatMap((rule) =>
        expandRedirectSource(rule.source).map((source) => ({ ...rule, source })),
      );

      const matchFirst = (pathname: string): string | null => {
        for (const r of rules) {
          if (r.source === pathname) return r.destination;
          if (r.source.endsWith("/:path*")) {
            const prefix = r.source.slice(0, -7);
            if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
              const suffix = pathname.slice(prefix.length);
              return r.destination.includes(":path*")
                ? `${r.destination.slice(0, -7)}${suffix}` || "/"
                : r.destination;
            }
          } else if (r.source.endsWith("/:path+")) {
            const prefix = r.source.slice(0, -7);
            if (pathname.startsWith(`${prefix}/`)) {
              const suffix = pathname.slice(prefix.length);
              return r.destination.includes(":path+")
                ? `${r.destination.slice(0, -7)}${suffix}` || "/"
                : r.destination;
            }
          }
        }
        if (pathname === "/trial" || pathname === "/trial/") return "/login";
        if (pathname === "/help-center" || pathname === "/help-center/") {
          return "/help-center/support";
        }
        return null;
      };

      const expectedSingleHops: Array<[string, string]> = [];
      for (const locale of ["de", "hi", "it", "zh"]) {
        expectedSingleHops.push(
          [`/${locale}/contact-us`, "/help-center/contact-us"],
          [`/${locale}/manual`, "/help-center/user-manual"],
          [`/${locale}/manual/getting-started`, "/help-center/user-manual"],
          [`/${locale}/support`, "/help-center/support"],
          [`/${locale}/trial`, "/login"],
          [`/${locale}/register`, "/"],
          [`/${locale}/forgot-password`, "/"],
        );
      }

      for (const [src, expectedDest] of expectedSingleHops) {
        const hop1 = matchFirst(src);
        expect(hop1).toBe(expectedDest);
        // Second hop must be null (no 2-hop chain)
        expect(matchFirst(hop1!)).toBeNull();
        // Next.js's own matcher on the real (grouped) rules agrees
        expect(nextJsFirstMatch(rawRules, src)).toBe(expectedDest);
        expect(nextJsFirstMatch(rawRules, hop1!)).toBeNull();
      }
    });

    it("groups repeated retired-locale rules as /:locale(de|hi|it|zh)/… without changing any redirect result", async () => {
      const rawRules = (await generateRedirects({ includeAutoDetected: false })) as RedirectRule[];
      const grouped = rawRules.filter((rule) => rule.source.startsWith("/:locale("));
      expect(grouped.length).toBeGreaterThanOrEqual(25);
      for (const rule of grouped) {
        expect(rule.source).toMatch(/^\/:locale\((?:de|hi|it|zh)(?:\|(?:de|hi|it|zh))+\)\//);
      }

      // The deferred catch-alls stay literal: config/redirects.js moves them after every explicit rule.
      for (const locale of ["de", "hi", "it", "zh"]) {
        expect(rawRules.some((rule) => rule.source === `/${locale}/:path*`)).toBe(true);
      }

      // Expanding every grouped rule in place gives the per-locale list that existed before grouping.
      // Next.js must resolve every concrete locale path identically against both lists.
      const expanded = rawRules.flatMap((rule) =>
        expandRedirectSource(rule.source).map((source) => ({ ...rule, source })),
      );
      expect(expanded.length).toBeGreaterThan(rawRules.length);
      let compared = 0;
      for (const rule of grouped) {
        for (const concrete of expandRedirectSource(rule.source)) {
          const base = concrete.replace(/\/:path[*+]$/, "");
          const paths = new Set([base, `${base}/`, base.toUpperCase()]);
          if (/:path[*+]$/.test(concrete)) {
            paths.add(`${base}/getting-started`);
            paths.add(`${base}/a/b`);
          }
          for (const pathname of paths) {
            compared += 1;
            const viaGrouped = nextJsFirstMatch(rawRules, pathname);
            expect(viaGrouped).not.toBeNull();
            expect(viaGrouped).toBe(nextJsFirstMatch(expanded, pathname));
          }
        }
      }
      expect(compared).toBeGreaterThan(300);

      // Literal readers (proxy.ts runtime maps, the HTML sitemap filter) still see one source per locale.
      expect(expandRedirectSource("/:locale(de|hi|it|zh)/contact-us")).toEqual([
        "/de/contact-us",
        "/hi/contact-us",
        "/it/contact-us",
        "/zh/contact-us",
      ]);
      expect(expandRedirectSource("/de/:path*")).toEqual(["/de/:path*"]);
      const proxySrc = readFileSync(resolve(REPO_ROOT, "proxy.ts"), "utf8");
      expect(proxySrc).toContain("expandRedirectSource(");
      const sitemapSrc = readFileSync(
        resolve(REPO_ROOT, "app/lib/sitemap/htmlSiteMapRedirectSources.ts"),
        "utf8",
      );
      expect(sitemapSrc).toContain("expandRedirectSource(");
    });

    it("sends 2 legacy /blog slugs to their final post in one hop with no Strapi category lookup", async () => {
      const rawRules = (await generateRedirects({ includeAutoDetected: false })) as RedirectRule[];
      const expected: Array<[string, string]> = [
        [
          "/blog/revolutionizing-trading-with-pine-script-ai",
          "/resources/pinegen-ai-blogs/revolutionizing-trading-with-pine-script-ai",
        ],
        [
          "/blog/revolutionizing-trading-with-pine-Script-ai",
          "/resources/pinegen-ai-blogs/revolutionizing-trading-with-pine-script-ai",
        ],
        [
          "/blog/why-identical-pine-script-strategies-behave-differently-across-assets",
          "/resources/pine-script-user-case-studies/why-identical-pine-script-strategies-behave-differently-across-assets",
        ],
      ];
      for (const [source, destination] of expected) {
        expect(nextJsFirstMatch(rawRules, source)).toBe(destination);
        expect(nextJsFirstMatch(rawRules, `${source}/`)).toBe(destination);
        // the destination is the final page: no second hop
        expect(nextJsFirstMatch(rawRules, destination)).toBeNull();
      }
    });
  });

  describe("Bug 7: Visible FAQ questions match schema Question.name (no raw Markdown backticks)", () => {
    it("strips Markdown backticks consistently via toPlainQuestionText in both UI components and FaqService", () => {
      const rawQuestion =
        "Why does `request.security()` repaint in `Pine Script v6`?";
      const numberedQuestion = "1. Is Pine Script AI reliable?";
      const services = createFakeServices();
      const normalized = services.faq.normalizeItems([
        { Question: rawQuestion, Answer: "<p>Use `lookahead_off`.</p>" },
        { Question: numberedQuestion, Answer: "Yes, when used correctly." },
      ]);

      expect(toPlainQuestionText(rawQuestion)).toBe(
        "Why does request.security() repaint in Pine Script v6?",
      );
      expect(normalized[0]?.question).toBe(toPlainQuestionText(rawQuestion));
      // PR-13: the writer's question number stays on the page and in Question.name, as on live.
      expect(toPlainQuestionText(numberedQuestion)).toBe(numberedQuestion);
      expect(normalized[1]?.question).toBe(numberedQuestion);

      const blogClientSrc = readFileSync(
        resolve(REPO_ROOT, "app/resources/common/BlogPostClient.tsx"),
        "utf8",
      );
      const guideClientSrc = readFileSync(
        resolve(
          REPO_ROOT,
          "app/learn-in-depth/components/LearnInDepthArticleClient.tsx",
        ),
        "utf8",
      );
      expect(blogClientSrc).toContain(
        "{toPlainQuestionText(item.Question || item.question || \"\")}",
      );
      expect(guideClientSrc).toContain("{toPlainQuestionText(item.Question)}");
    });
  });

  describe("Clean-ups & /email-unsubscribe noindex", () => {
    it("PageSchema.tsx has no wasted getRouteSeo CMS lookup, /email-unsubscribe is noindex, and .gitignore excludes .idea/ and .DS_Store", () => {
      const pageSchemaSrc = readFileSync(
        resolve(REPO_ROOT, "app/components/seo/PageSchema.tsx"),
        "utf8",
      );
      expect(pageSchemaSrc).not.toContain("getRouteSeo");
      expect(pageSchemaSrc).not.toContain("resolveInputWithCmsRouteSeo");

      const unsubscribeLayoutSrc = readFileSync(
        resolve(REPO_ROOT, "app/email-unsubscribe/layout.tsx"),
        "utf8",
      );
      expect(unsubscribeLayoutSrc).toMatch(
        /robots:\s*\{\s*index:\s*false,\s*follow:\s*false,?\s*\}/,
      );

      const gitignore = readFileSync(resolve(REPO_ROOT, ".gitignore"), "utf8");
      expect(gitignore).toMatch(/^\.idea\/?$/m);
      expect(gitignore).toMatch(/^\.DS_Store$/m);
    });
  });
});
