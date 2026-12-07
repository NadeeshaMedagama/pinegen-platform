/** @jest-environment node */
/**
 * Unit tests for Phase 10 Review Items Q1–Q6 (spec: v8 · Q1 · Q2 · Q4 · Q5 · Q6):
 * - Q1: Shared `withDefaultSocialImages` helper (`og:image` + `twitter:image` width/height/alt),
 *       `WebPage.primaryImageOfPage` parity across all route metadata builders, and automatic
 *       `liveCheckAnalyzer` check.
 * - Q2: Strapi-driven D8 author type + `ORGANIZATION_AUTHOR_SLUGS` config guard, 0-post author
 *       `noindex` and sitemap exclusion, and strict `fetchAuthorResourcePosts` relation filter.
 * - Q4: General `noindex` and non-self-canonical page-graph suppression in `SchemaPlatform`.
 * - Q5: Version 8 items 2–5 (`ProfilePage` `dateCreated`/`dateModified`, `TechArticle`
 *       `datePublished`/`image`, FAQ question `@id`s from CMS id with question-text hash fallback,
 *       and localized breadcrumb labels from `messages/{locale}.json` on `/tr`, `/sa`, `/fr`, `/ar`).
 * - Q6: Sitemap cleanup (`/privacy` and `/refund` included; `/trial`, `/help-center`, and the 12
 *       redirecting post URLs excluded).
 */
jest.unmock("next/server");

import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { NextRequest } from "next/server";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { LEARN_IN_DEPTH_SECTIONS } from "@/app/lib/LearnInDepth";
import {
  DEFAULT_OG_IMAGE_HEIGHT,
  DEFAULT_OG_IMAGE_WIDTH,
  ogImageAbsoluteUrl,
  withDefaultSocialImages,
} from "@/app/lib/ogImage";
import robots from "@/app/robots";
import {
  buildResourcePostMetadata,
  buildResourceSectionMetadata,
} from "@/app/lib/resourceMetadata";
import { isNextRedirectSourcePath } from "@/app/lib/sitemap/htmlSiteMapRedirectSources";
import { isPublicSitemapPath } from "@/app/lib/sitemap/sitemapIndexability";
import { AuthorLinks } from "@/app/resources/authors/components/AuthorNames";
import {
  buildAuthorPageMetadata,
  fetchAllAuthorsForSiteMap,
  normalizeStrapiAuthor,
  resolveAuthorsForMeta,
} from "@/app/resources/authors/lib/authors";
import redirectsConfig from "@/config/redirects.json";
import { buildPricingMetadata } from "@/lib/cms/build-pricing-metadata";
import { extractCmsPublishedAt } from "@/lib/cms/cms-loader-meta";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";
import {
  isCrawlerUserAgent,
  tryGeoRegionRedirect,
} from "@/lib/geo/proxy-geo-redirect";
import { buildLocaleGlobalRedirects } from "@/lib/redirects/locale-global-redirects.js";
import { expandRedirectSource } from "@/lib/redirects/expand-redirect-source.js";

jest.mock("@/lib/cms/load-pricing", () => ({
  getPricingCms: async () => null,
  getPricingCmsWithMeta: async () => ({
    payload: null,
    meta: { requestedLocale: "en", servedLocale: "en", isFallback: false },
  }),
}));
import { getSchemaPlatform, hashQuestionText, isConfiguredOrganizationAuthorSlug, isNoIndexRobots, isNonSelfCanonical, ORGANIZATION_AUTHOR_SLUGS, resolveBreadcrumbLabels, resolveQuestionIdKey, type JsonLd, type JsonLdDocument } from "@/lib/schema";
import { AuthorService } from "@/lib/schema/services/AuthorService";
import { createFakeServices } from "@/lib/schema/testing/createFakeServices";
import { proxy } from "@/proxy";
import { parseArgs, toTargetFetchUrl } from "@/scripts/schema/live-check";
import { analyzeLivePage } from "@/scripts/schema/liveCheckAnalyzer";

const SITE_ORIGIN = "https://www.pinegen.ai";
const DEFAULT_OG_URL = ogImageAbsoluteUrl(SITE_ORIGIN);

function findNodeByType(doc: JsonLdDocument | null, type: string): JsonLd | undefined {
  return doc?.["@graph"].find((node) => node["@type"] === type);
}

function firstOgImageObject(meta: { openGraph?: unknown }): {
  url?: string;
  width?: number;
  height?: number;
  alt?: string;
} {
  const og = meta.openGraph as { images?: unknown } | undefined;
  const images = og?.images;
  const first = Array.isArray(images) ? images[0] : images;
  if (!first || typeof first !== "object") return {};
  return first as { url?: string; width?: number; height?: number; alt?: string };
}

function firstTwitterImageObject(meta: { twitter?: unknown }): {
  url?: string;
  width?: number;
  height?: number;
  alt?: string;
} {
  const tw = meta.twitter as { images?: unknown } | undefined;
  const images = tw?.images;
  const first = Array.isArray(images) ? images[0] : images;
  if (!first || typeof first !== "object") return {};
  return first as { url?: string; width?: number; height?: number; alt?: string };
}

describe("Phase 10 Review Items (Q1–Q6)", () => {
  describe("Q1: Shared og:image & twitter:image helper and primaryImageOfPage parity", () => {
    it("merges openGraph.images and twitter.images with width, height, and alt into any Metadata object", async () => {
      const merged = withDefaultSocialImages(
        {
          title: "About PineGen AI",
          description: "Learn about PineGen AI.",
          openGraph: {
            title: "About PineGen AI",
            description: "Learn about PineGen AI.",
            url: `${SITE_ORIGIN}/about-us`,
          },
        },
        { origin: SITE_ORIGIN },
      );

      expect(firstOgImageObject(merged)).toEqual({
        url: DEFAULT_OG_URL,
        width: DEFAULT_OG_IMAGE_WIDTH,
        height: DEFAULT_OG_IMAGE_HEIGHT,
        alt: "About PineGen AI",
      });
      expect(firstTwitterImageObject(merged)).toEqual({
        url: DEFAULT_OG_URL,
        width: DEFAULT_OG_IMAGE_WIDTH,
        height: DEFAULT_OG_IMAGE_HEIGHT,
        alt: "About PineGen AI",
      });
    });

    it("guarantees og:image === WebPage.primaryImageOfPage.url across route metadata builders", async () => {
      const platform = getSchemaPlatform(createFakeServices());

      // 1. mergeRouteSeoOntoMetadata (enrichMetadataWithCanonical: /about-us, /privacy, /refund, /terms, /resources, etc.)
      const aboutMeta = await mergeRouteSeoOntoMetadata("/about-us", {
        title: "About PineGen AI",
        description: "Company background.",
      });
      const aboutDoc = await platform.buildPageGraph({
        template: "about",
        page: {
          canonicalUrl: `${SITE_ORIGIN}/about-us`,
          title: "About PineGen AI",
          description: "Company background.",
          region: "global",
        },
      });
      const aboutPrimary = (
        findNodeByType(aboutDoc, "AboutPage")?.primaryImageOfPage as {
          url?: string;
        }
      )?.url;
      expect(firstOgImageObject(aboutMeta).url).toBe(DEFAULT_OG_URL);
      expect(aboutPrimary).toBe(firstOgImageObject(aboutMeta).url);

      // 2. buildPricingMetadata (/pricing and regional pricing routes)
      const pricingMeta = await buildPricingMetadata("en", "/pricing");
      expect(firstOgImageObject(pricingMeta)).toMatchObject({
        url: DEFAULT_OG_URL,
        width: 1200,
        height: 630,
      });
      expect(firstTwitterImageObject(pricingMeta)).toMatchObject({
        url: DEFAULT_OG_URL,
        width: 1200,
        height: 630,
      });

      // 3. buildResourceSectionMetadata (/resources/{category})
      const sectionMeta = buildResourceSectionMetadata({
        baseUrl: SITE_ORIGIN,
        sectionId: "pine-script-guides",
        sectionTitle: "Pine Script Guides",
        sectionDescription: "Step-by-step Pine Script guides.",
      });
      expect(firstOgImageObject(sectionMeta)).toEqual({
        url: DEFAULT_OG_URL,
        width: 1200,
        height: 630,
        alt: "Pine Script Guides | PineGen AI Resources",
      });

      // 4. buildResourcePostMetadata (with Strapi image vs default fallback)
      const postWithCover = buildResourcePostMetadata({
        baseUrl: SITE_ORIGIN,
        sectionId: "pine-script-guides",
        fallbackSlug: "rsi-guide",
        imageUrl: "https://cms.pinegen.ai/uploads/rsi.png",
        attributes: { title: "RSI Strategy Guide" },
      });
      expect(firstOgImageObject(postWithCover).url).toBe(
        "https://cms.pinegen.ai/uploads/rsi.png",
      );
      const postNoCover = buildResourcePostMetadata({
        baseUrl: SITE_ORIGIN,
        sectionId: "pine-script-guides",
        fallbackSlug: "rsi-guide",
        imageUrl: null,
        attributes: { title: "RSI Strategy Guide" },
      });
      expect(firstOgImageObject(postNoCover).url).toBe(DEFAULT_OG_URL);

      // 5. buildAuthorPageMetadata (author photo vs default fallback)
      const authorWithPhoto = buildAuthorPageMetadata({
        baseUrl: SITE_ORIGIN,
        slug: "alex-boardon",
        author: {
          slug: "alex-boardon",
          name: "Alex Boardon",
          bio: "Quant author.",
          image: "https://cms.pinegen.ai/uploads/alex.png",
        },
      });
      const authorDocWithPhoto = await platform.buildPageGraph({
        template: "author",
        page: {
          canonicalUrl: `${SITE_ORIGIN}/resources/authors/alex-boardon`,
          title: "Alex Boardon | PineGen AI Resources",
          description: "Quant author.",
          region: "global",
          ogImage: {
            url: "https://cms.pinegen.ai/uploads/alex.png",
            width: 1200,
            height: 630,
          },
        },
        author: {
          slug: "alex-boardon",
          type: "Person",
          name: "Alex Boardon",
          pageUrl: `${SITE_ORIGIN}/resources/authors/alex-boardon`,
          image: "https://cms.pinegen.ai/uploads/alex.png",
        },
      });
      expect(firstOgImageObject(authorWithPhoto).url).toBe(
        "https://cms.pinegen.ai/uploads/alex.png",
      );
      expect(
        (
          findNodeByType(authorDocWithPhoto, "ProfilePage")
            ?.primaryImageOfPage as { url?: string }
        )?.url,
      ).toBe(firstOgImageObject(authorWithPhoto).url);

      const authorNoPhoto = buildAuthorPageMetadata({
        baseUrl: SITE_ORIGIN,
        slug: "alex-boardon",
        author: {
          slug: "alex-boardon",
          name: "Alex Boardon",
          bio: "Quant author.",
        },
      });
      expect(firstOgImageObject(authorNoPhoto).url).toBe(DEFAULT_OG_URL);

      // 6. /help-center/contact-us generateMetadata uses withDefaultSocialImages
      const contactSrc = readFileSync(
        resolve(
          __dirname,
          "../../../../app/help-center/contact-us/page.tsx",
        ),
        "utf8",
      );
      expect(contactSrc).toContain("withDefaultSocialImages");
      const contactMeta = withDefaultSocialImages(
        {
          title: "Contact Us | PineGen AI Support",
          description:
            "Get in touch with the PineGen AI team for support, inquiries, or feedback.",
          openGraph: {
            title: "Contact Us | PineGen AI Support",
            description:
              "Get in touch with the PineGen AI team for support, inquiries, or feedback.",
            url: `${SITE_ORIGIN}/help-center/contact-us`,
            siteName: "PineGen AI",
            type: "website",
          },
          alternates: {
            canonical: `${SITE_ORIGIN}/help-center/contact-us`,
          },
        },
        { origin: SITE_ORIGIN, alt: "Contact Us | PineGen AI Support" },
      );
      expect(firstOgImageObject(contactMeta)).toMatchObject({
        url: DEFAULT_OG_URL,
        width: 1200,
        height: 630,
      });
    });

    it("liveCheckAnalyzer automatically flags missing og:image or mismatch against primaryImageOfPage", () => {
      const rootJsonLd = JSON.stringify({
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Organization",
            "@id": `${SITE_ORIGIN}/#organization`,
            name: "PineGen AI",
            url: `${SITE_ORIGIN}/`,
          },
          {
            "@type": "WebSite",
            "@id": `${SITE_ORIGIN}/#website`,
            name: "PineGen AI",
            url: `${SITE_ORIGIN}/`,
            publisher: { "@id": `${SITE_ORIGIN}/#organization` },
          },
        ],
      });
      const pageJsonLd = JSON.stringify({
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "AboutPage",
            "@id": `${SITE_ORIGIN}/about-us#webpage`,
            url: `${SITE_ORIGIN}/about-us`,
            name: "About Us",
            description: "About PineGen AI",
            inLanguage: "en",
            isPartOf: { "@id": `${SITE_ORIGIN}/#website` },
            about: { "@id": `${SITE_ORIGIN}/#organization` },
            mainEntity: { "@id": `${SITE_ORIGIN}/#organization` },
            primaryImageOfPage: {
              "@type": "ImageObject",
              url: DEFAULT_OG_URL,
              width: 1200,
              height: 630,
            },
          },
        ],
      });

      const missingOgHtml = `<!DOCTYPE html><html lang="en"><head>
        <title>About Us</title>
        <link rel="canonical" href="${SITE_ORIGIN}/about-us" />
        <script id="organization-ldjson" type="application/ld+json">${rootJsonLd}</script>
      </head><body><script id="schema-page" type="application/ld+json">${pageJsonLd}</script><h1>About Us</h1></body></html>`;

      const missingRes = analyzeLivePage({
        url: `${SITE_ORIGIN}/about-us`,
        status: 200,
        html: missingOgHtml,
        siteOrigin: SITE_ORIGIN,
      });
      expect(missingRes.issues.some((i) => i.check === "og-image")).toBe(true);

      const mismatchOgHtml = `<!DOCTYPE html><html lang="en"><head>
        <title>About Us</title>
        <link rel="canonical" href="${SITE_ORIGIN}/about-us" />
        <meta property="og:image" content="https://www.pinegen.ai/wrong-og.png" />
        <script id="organization-ldjson" type="application/ld+json">${rootJsonLd}</script>
      </head><body><script id="schema-page" type="application/ld+json">${pageJsonLd}</script><h1>About Us</h1></body></html>`;

      const mismatchRes = analyzeLivePage({
        url: `${SITE_ORIGIN}/about-us`,
        status: 200,
        html: mismatchOgHtml,
        siteOrigin: SITE_ORIGIN,
      });
      expect(
        mismatchRes.issues.some(
          (i) => i.check === "og-image" && i.message.includes("does not match"),
        ),
      ).toBe(true);
    });
  });

  describe("Q2: ranga-technologies ORGANIZATION_AUTHOR_SLUGS guard and 0-post author noindex", () => {
    it("keeps normalizeStrapiAuthor strictly Strapi-driven while AuthorService applies ORGANIZATION_AUTHOR_SLUGS guard", async () => {
      // normalizeStrapiAuthor does not guess or hard-code slug -> type
      const rawRangaWithoutType = {
        slug: "ranga-technologies",
        name: "Ranga Technologies",
        bio: "Parent company.",
        createdAt: "2026-03-10T08:00:00.000Z",
        updatedAt: "2026-11-15T12:00:00.000Z",
      };
      const normalized = normalizeStrapiAuthor(rawRangaWithoutType);
      expect(normalized?.type).toBeUndefined();
      expect(normalized?.createdAt).toBe("2026-03-10T08:00:00.000Z");
      expect(normalized?.updatedAt).toBe("2026-11-15T12:00:00.000Z");

      // Config list contains ranga-technologies
      expect(ORGANIZATION_AUTHOR_SLUGS).toContain("ranga-technologies");
      expect(isConfiguredOrganizationAuthorSlug("ranga-technologies")).toBe(
        true,
      );
      expect(isConfiguredOrganizationAuthorSlug("alex-boardon")).toBe(false);

      // AuthorService resolves ranga-technologies as Organization via ORGANIZATION_AUTHOR_SLUGS when Strapi type is unset
      const service = new AuthorService({
        fetchAuthorBySlugFn: async (_url, slug) =>
          slug === "ranga-technologies" ? rawRangaWithoutType : null,
      });
      const rangaContent = service.normalizeRecord(rawRangaWithoutType);
      expect(rangaContent?.type).toBe("Organization");
      expect(rangaContent?.dateCreated).toBe("2026-03-10T08:00:00.000Z");
      expect(rangaContent?.dateModified).toBe("2026-11-15T12:00:00.000Z");
    });

    it("gives a post with no Strapi author (default metaauthor 'Ranga Technologies') the PineGen AI organization, never a Person named 'Ranga Technologies'", async () => {
      const attrs = {
        metaauthors: [],
        metaauthor: "Ranga Technologies",
      };
      expect(resolveAuthorsForMeta(attrs)).toEqual([]);

      const service = new AuthorService({
        fetchAuthorBySlugFn: async () => null,
      });
      const resolvedAuthor = await service.resolveForPost(attrs);
      expect(resolvedAuthor).toEqual({ kind: "none" });

      const platform = getSchemaPlatform(createFakeServices());
      const doc = await platform.buildPageGraph({
        template: "article",
        variant: "blogPost",
        page: {
          canonicalUrl: `${SITE_ORIGIN}/resources/pinegen-ai-blogs/ema-vs-sma-which-works-best`,
          title: "EMA vs SMA",
          description: "Comparison of EMA and SMA.",
          region: "global",
        },
        headline: "EMA vs SMA",
        author: resolvedAuthor,
        categoryName: "PineGen AI Blogs",
        categoryUrl: `${SITE_ORIGIN}/resources/pinegen-ai-blogs`,
        articleSection: "PineGen AI Blogs",
      });

      const blogPosting = findNodeByType(doc, "BlogPosting");
      expect(blogPosting?.author).toEqual({ "@id": `${SITE_ORIGIN}/#organization` });
      expect(JSON.stringify(doc)).not.toContain("Ranga Technologies");
    });

    it("lets the Strapi metaauthors relation link win over the legacy metaauthor text field", async () => {
      const leapAiAttrs = {
        metaauthors: [
          { slug: "madhini-jayasekera", name: "Madhini Jayasekera" },
        ],
        metaauthor: "Paramee Samarathunga",
      };
      expect(resolveAuthorsForMeta(leapAiAttrs)).toEqual([
        {
          slug: "madhini-jayasekera",
          name: "Madhini Jayasekera",
          hasStrapiRecord: true,
        },
      ]);

      const service = new AuthorService({
        fetchAuthorBySlugFn: async (_url, slug) =>
          slug === "madhini-jayasekera"
            ? {
                slug: "madhini-jayasekera",
                name: "Madhini Jayasekera",
                bio: "Pine Script technical writer.",
              }
            : null,
      });
      const resolvedAuthor = await service.resolveForPost(leapAiAttrs);
      expect(resolvedAuthor).toEqual({
        kind: "person",
        pageUrl: `${SITE_ORIGIN}/resources/authors/madhini-jayasekera`,
        name: "Madhini Jayasekera",
      });

      const platform = getSchemaPlatform(createFakeServices());
      const doc = await platform.buildPageGraph({
        template: "article",
        variant: "blogPost",
        page: {
          canonicalUrl: `${SITE_ORIGIN}/resources/pinegen-ai-blogs/tradingview-leap-ai-futures-pine-script-strategy`,
          title: "TradingView Leap: AI Futures Strategy in Pine Script",
          description: "Futures strategy guide.",
          region: "global",
        },
        headline: "TradingView Leap: AI Futures Strategy in Pine Script",
        author: resolvedAuthor,
        categoryName: "PineGen AI Blogs",
        categoryUrl: `${SITE_ORIGIN}/resources/pinegen-ai-blogs`,
        articleSection: "PineGen AI Blogs",
      });

      const blogPosting = findNodeByType(doc, "BlogPosting");
      expect(blogPosting?.author).toEqual({
        "@type": "Person",
        "@id": `${SITE_ORIGIN}/resources/authors/madhini-jayasekera#person`,
        name: "Madhini Jayasekera",
        url: `${SITE_ORIGIN}/resources/authors/madhini-jayasekera`,
      });
    });

    it("liveCheckAnalyzer enforces strict author-byline matching for Person authors", () => {
      const rootJsonLd = JSON.stringify({
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Organization",
            "@id": `${SITE_ORIGIN}/#organization`,
            name: "PineGen AI",
            url: `${SITE_ORIGIN}/`,
          },
          {
            "@type": "WebSite",
            "@id": `${SITE_ORIGIN}/#website`,
            name: "PineGen AI",
            url: `${SITE_ORIGIN}/`,
            publisher: { "@id": `${SITE_ORIGIN}/#organization` },
          },
        ],
      });
      const postUrl = `${SITE_ORIGIN}/resources/pinegen-ai-blogs/sample-post`;
      const makePostJsonLd = (author: unknown) =>
        JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "WebPage",
              "@id": `${postUrl}#webpage`,
              url: postUrl,
              name: "Sample Post",
              description: "Sample post description.",
              inLanguage: "en",
              isPartOf: { "@id": `${SITE_ORIGIN}/#website` },
              primaryImageOfPage: {
                "@type": "ImageObject",
                url: DEFAULT_OG_URL,
                width: 1200,
                height: 630,
              },
              mainEntity: { "@id": `${postUrl}#article` },
            },
            {
              "@type": "BlogPosting",
              "@id": `${postUrl}#article`,
              url: postUrl,
              headline: "Sample Post",
              description: "Sample post description.",
              inLanguage: "en",
              author,
              publisher: { "@id": `${SITE_ORIGIN}/#organization` },
              mainEntityOfPage: { "@id": `${postUrl}#webpage` },
              isPartOf: {
                "@id": `${SITE_ORIGIN}/resources/pinegen-ai-blogs#webpage`,
              },
            },
          ],
        });

      const matchingHtml = `<!DOCTYPE html><html lang="en"><head>
        <title>Sample Post</title>
        <link rel="canonical" href="${postUrl}" />
        <meta property="og:image" content="${DEFAULT_OG_URL}" />
        <script id="organization-ldjson" type="application/ld+json">${rootJsonLd}</script>
      </head><body>
        <script id="schema-page" type="application/ld+json">${makePostJsonLd({
          "@type": "Person",
          "@id": `${SITE_ORIGIN}/resources/authors/madhini-jayasekera#person`,
          name: "Madhini Jayasekera",
          url: `${SITE_ORIGIN}/resources/authors/madhini-jayasekera`,
        })}</script>
        <h1>Sample Post</h1>
        <div><span class="font-semibold">Author :</span><span><a href="/resources/authors/madhini-jayasekera">Madhini Jayasekera</a></span></div>
      </body></html>`;

      const matchingRes = analyzeLivePage({
        url: postUrl,
        status: 200,
        html: matchingHtml,
        siteOrigin: SITE_ORIGIN,
      });
      expect(matchingRes.issues.filter((i) => i.check === "author-byline")).toEqual(
        [],
      );

      const mismatchHtml = matchingHtml.replace(
        ">Madhini Jayasekera</a>",
        ">Paramee Samarathunga</a>",
      );
      const mismatchRes = analyzeLivePage({
        url: postUrl,
        status: 200,
        html: mismatchHtml,
        siteOrigin: SITE_ORIGIN,
      });
      expect(
        mismatchRes.issues.some((i) => i.check === "author-byline"),
      ).toBe(true);
    });

    it("liveCheckAnalyzer requires visible byline to be 'PineGen AI' or missing when BlogPosting.author is #organization", () => {
      const rootJsonLd = JSON.stringify({
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Organization",
            "@id": `${SITE_ORIGIN}/#organization`,
            name: "PineGen AI",
            url: `${SITE_ORIGIN}/`,
          },
          {
            "@type": "WebSite",
            "@id": `${SITE_ORIGIN}/#website`,
            name: "PineGen AI",
            url: `${SITE_ORIGIN}/`,
            publisher: { "@id": `${SITE_ORIGIN}/#organization` },
          },
        ],
      });
      const postUrl = `${SITE_ORIGIN}/resources/pinegen-ai-blogs/authorless-post`;
      const orgAuthorJsonLd = JSON.stringify({
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "WebPage",
            "@id": `${postUrl}#webpage`,
            url: postUrl,
            name: "Authorless Post",
            description: "Desc.",
            inLanguage: "en",
            isPartOf: { "@id": `${SITE_ORIGIN}/#website` },
            primaryImageOfPage: {
              "@type": "ImageObject",
              url: DEFAULT_OG_URL,
              width: 1200,
              height: 630,
            },
            mainEntity: { "@id": `${postUrl}#article` },
          },
          {
            "@type": "BlogPosting",
            "@id": `${postUrl}#article`,
            url: postUrl,
            headline: "Authorless Post",
            description: "Desc.",
            inLanguage: "en",
            author: { "@id": `${SITE_ORIGIN}/#organization` },
            publisher: { "@id": `${SITE_ORIGIN}/#organization` },
            mainEntityOfPage: { "@id": `${postUrl}#webpage` },
            isPartOf: {
              "@id": `${SITE_ORIGIN}/resources/pinegen-ai-blogs#webpage`,
            },
          },
        ],
      });
      const wrapHtml = (bylineHtml: string) =>
        `<!DOCTYPE html><html lang="en"><head>
          <title>Authorless Post</title>
          <link rel="canonical" href="${postUrl}" />
          <meta property="og:image" content="${DEFAULT_OG_URL}" />
          <script id="organization-ldjson" type="application/ld+json">${rootJsonLd}</script>
        </head><body>
          <script id="schema-page" type="application/ld+json">${orgAuthorJsonLd}</script>
          <h1>Authorless Post</h1>
          ${bylineHtml}
        </body></html>`;

      // Allowed: missing byline
      const missingBylineRes = analyzeLivePage({
        url: postUrl,
        status: 200,
        html: wrapHtml(""),
        siteOrigin: SITE_ORIGIN,
      });
      expect(
        missingBylineRes.issues.filter((i) => i.check === "author-byline"),
      ).toEqual([]);

      // Allowed: byline is strictly "PineGen AI"
      const pineGenBylineRes = analyzeLivePage({
        url: postUrl,
        status: 200,
        html: wrapHtml("<p>By PineGen AI</p>"),
        siteOrigin: SITE_ORIGIN,
      });
      expect(
        pineGenBylineRes.issues.filter((i) => i.check === "author-byline"),
      ).toEqual([]);

      // Disallowed: "Ranga Technologies"
      const rangaBylineRes = analyzeLivePage({
        url: postUrl,
        status: 200,
        html: wrapHtml(
          '<div><span class="font-semibold">Author :</span><span>Ranga Technologies</span></div>',
        ),
        siteOrigin: SITE_ORIGIN,
      });
      expect(
        rangaBylineRes.issues.some((i) => i.check === "author-byline"),
      ).toBe(true);

      // Disallowed: named person or mixed byline ("PineGen AI and Alex Boardon")
      const mixedBylineRes = analyzeLivePage({
        url: postUrl,
        status: 200,
        html: wrapHtml(
          '<div><span class="font-semibold">Author :</span><span>PineGen AI and Alex Boardon</span></div>',
        ),
        siteOrigin: SITE_ORIGIN,
      });
      expect(
        mixedBylineRes.issues.some((i) => i.check === "author-byline"),
      ).toBe(true);
    });

    it("marks 0-post author pages as noindex and excludes 0-post authors from fetchAllAuthorsForSiteMap", async () => {
      const zeroPostMeta = buildAuthorPageMetadata({
        baseUrl: SITE_ORIGIN,
        slug: "ranga-technologies",
        author: {
          slug: "ranga-technologies",
          name: "Ranga Technologies",
          bio: "",
        },
        hasPosts: false,
      });
      expect(zeroPostMeta.robots).toEqual({ index: false, follow: true });

      const activeAuthorMeta = buildAuthorPageMetadata({
        baseUrl: SITE_ORIGIN,
        slug: "alex-boardon",
        author: {
          slug: "alex-boardon",
          name: "Alex Boardon",
          bio: "Trading writer.",
        },
        hasPosts: true,
      });
      expect(activeAuthorMeta.robots).toEqual({ index: true, follow: true });

      // Mock fetch for /api/authors + post count checks
      const originalFetch = global.fetch;
      global.fetch = jest.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/api/authors")) {
          return {
            ok: true,
            json: async () => ({
              data: [
                { slug: "alex-boardon", name: "Alex Boardon", bio: "Writer" },
                {
                  slug: "ranga-technologies",
                  name: "Ranga Technologies",
                  bio: "",
                },
              ],
              meta: { pagination: { pageCount: 1 } },
            }),
          } as Response;
        }
        if (url.includes("alex-boardon")) {
          return {
            ok: true,
            json: async () => ({
              data: [{ id: 1 }],
              meta: { pagination: { total: 13 } },
            }),
          } as Response;
        }
        return {
          ok: true,
          json: async () => ({
            data: [],
            meta: { pagination: { total: 0 } },
          }),
        } as Response;
      });

      try {
        const sitemapAuthors = await fetchAllAuthorsForSiteMap(
          "https://cms.pinegen.ai",
        );
        expect(sitemapAuthors.map((a) => a.slug)).toEqual(["alex-boardon"]);
      } finally {
        global.fetch = originalFetch;
      }
    });
  });

  describe("Q4: General noindex and non-self-canonical page-graph suppression in SchemaPlatform", () => {
    it("detects noindex across all robots representations and non-self-canonical URLs", () => {
      expect(isNoIndexRobots(undefined)).toBe(false);
      expect(isNoIndexRobots({ index: true, follow: true })).toBe(false);
      expect(isNoIndexRobots("index, follow")).toBe(false);

      expect(isNoIndexRobots(false)).toBe(true);
      expect(isNoIndexRobots("noindex, follow")).toBe(true);
      expect(isNoIndexRobots({ index: false, follow: true })).toBe(true);
      expect(isNoIndexRobots({ noindex: true })).toBe(true);
      expect(isNoIndexRobots({ googleBot: { index: false } })).toBe(true);

      expect(
        isNonSelfCanonical(
          "https://www.pinegen.ai/pricing",
          "https://www.pinegen.ai/pricing",
          SITE_ORIGIN,
        ),
      ).toBe(false);
      expect(
        isNonSelfCanonical(
          "https://www.pinegen.ai/pricing",
          "/pricing/",
          SITE_ORIGIN,
        ),
      ).toBe(false);
      expect(
        isNonSelfCanonical(
          "https://www.pinegen.ai/pricing",
          "https://www.pinegen.ai/uk/pricing",
          SITE_ORIGIN,
        ),
      ).toBe(true);
    });

    it("suppresses the page graph whenever robots is noindex or canonicalUrl points to another URL", async () => {
      const platform = getSchemaPlatform(createFakeServices());

      // Unready guide (robots: { index: false, follow: true })
      const unreadyGuideGraph = await platform.buildPageGraph({
        template: "article",
        variant: "guide",
        page: {
          canonicalUrl: `${SITE_ORIGIN}/learn-in-depth/ai-powered-strategies`,
          title: "AI-Powered Strategies",
          description: "Unready guide.",
          region: "global",
          robots: { index: false, follow: true },
        },
        headline: "AI-Powered Strategies",
        author: { kind: "none" },
      });
      expect(unreadyGuideGraph).toBeNull();

      // 0-post author profile (robots: { index: false, follow: true })
      const emptyAuthorGraph = await platform.buildPageGraph({
        template: "author",
        page: {
          canonicalUrl: `${SITE_ORIGIN}/resources/authors/ranga-technologies`,
          title: "Ranga Technologies",
          description: "Empty author profile.",
          region: "global",
          robots: { index: false, follow: true },
        },
        author: {
          slug: "ranga-technologies",
          type: "Organization",
          name: "Ranga Technologies",
        },
      });
      expect(emptyAuthorGraph).toBeNull();

      // Non-self-canonical page
      const nonSelfCanonicalGraph = await platform.buildPageGraph({
        template: "info",
        page: {
          canonicalUrl: `${SITE_ORIGIN}/help-center/support`,
          pageUrl: `${SITE_ORIGIN}/support`,
          title: "Support",
          description: "Support alias.",
          region: "global",
        },
        breadcrumbLabel: "Support",
      });
      expect(nonSelfCanonicalGraph).toBeNull();
    });
  });

  describe("Q5: Version 8 items 2–5 (ProfilePage dates, TechArticle datePublished/image, FAQ question @ids, localized breadcrumbs)", () => {
    it("emits dateCreated and dateModified on ProfilePage from the Strapi author record", async () => {
      const platform = getSchemaPlatform(createFakeServices());
      const doc = await platform.buildPageGraph({
        template: "author",
        page: {
          canonicalUrl: `${SITE_ORIGIN}/resources/authors/alex-boardon`,
          title: "Alex Boardon | PineGen AI Resources",
          description: "Articles by Alex Boardon.",
          region: "global",
          dateCreated: "2026-04-01T10:00:00.000Z",
          dateModified: "2026-11-18T15:30:00.000Z",
        },
        author: {
          slug: "alex-boardon",
          type: "Person",
          name: "Alex Boardon",
          pageUrl: `${SITE_ORIGIN}/resources/authors/alex-boardon`,
          dateCreated: "2026-04-01T10:00:00.000Z",
          dateModified: "2026-11-18T15:30:00.000Z",
        },
      });

      const profilePage = findNodeByType(doc, "ProfilePage");
      expect(profilePage).toMatchObject({
        "@type": "ProfilePage",
        dateCreated: "2026-04-01T10:00:00.000Z",
        dateModified: "2026-11-18T15:30:00.000Z",
      });
    });

    it("emits datePublished (publishedAt ?? createdAt, D16) and image on TechArticle", async () => {
      expect(
        extractCmsPublishedAt({
          publishedAt: "2026-05-10T00:00:00.000Z",
          createdAt: "2026-01-01T00:00:00.000Z",
        }),
      ).toBe("2026-05-10T00:00:00.000Z");
      expect(
        extractCmsPublishedAt({
          createdAt: "2026-01-01T00:00:00.000Z",
        }),
      ).toBe("2026-01-01T00:00:00.000Z");

      const platform = getSchemaPlatform(createFakeServices());
      const doc = await platform.buildPageGraph({
        template: "userManual",
        page: {
          canonicalUrl: `${SITE_ORIGIN}/help-center/user-manual`,
          title: "User Manual | PineGen AI",
          description: "Complete PineGen AI documentation.",
          region: "global",
          dateModified: "2026-11-10T09:00:00.000Z",
        },
        headline: "User Manual",
        datePublished: "2026-05-10T00:00:00.000Z",
      });

      const techArticle = findNodeByType(doc, "TechArticle");
      expect(techArticle).toMatchObject({
        "@type": "TechArticle",
        headline: "User Manual",
        image: DEFAULT_OG_URL,
        datePublished: "2026-05-10T00:00:00.000Z",
        dateModified: "2026-11-10T09:00:00.000Z",
      });
    });

    it("builds FAQ Question @ids from the CMS question id with a deterministic question-text hash fallback", async () => {
      expect(
        resolveQuestionIdKey({ id: 42, question: "What is PineGen AI?" }),
      ).toBe("42");
      expect(
        resolveQuestionIdKey({
          id: "billing_q1",
          question: "How does billing work?",
        }),
      ).toBe("billing_q1");

      const expectedHash = hashQuestionText("What is PineGen AI?");
      expect(expectedHash).toMatch(/^[0-9a-f]{8}$/);
      expect(resolveQuestionIdKey({ question: "What is PineGen AI?" })).toBe(
        expectedHash,
      );

      const platform = getSchemaPlatform(createFakeServices());
      const doc = await platform.buildPageGraph({
        template: "faqHub",
        page: {
          canonicalUrl: `${SITE_ORIGIN}/help-center/frequently-asked-questions`,
          title: "FAQ | PineGen AI",
          description: "Frequently asked questions.",
          region: "global",
        },
        faq: {
          set: "hub",
          servedLocale: "en",
          ownsFaq: true,
          items: [
            {
              id: "cms-99",
              question: "Question with CMS ID?",
              answer: "Answer 1.",
            },
            {
              question: "What is PineGen AI?",
              answer: "Answer 2.",
            },
          ],
        },
      });

      const faqPage = findNodeByType(doc, "FAQPage");
      const mainEntity = (faqPage?.mainEntity ?? []) as Array<{ "@id"?: string }>;
      expect(mainEntity.map((q) => q["@id"])).toEqual([
        `${SITE_ORIGIN}/help-center/frequently-asked-questions#faq-question-cms-99`,
        `${SITE_ORIGIN}/help-center/frequently-asked-questions#faq-question-${expectedHash}`,
      ]);
    });

    it("resolves localized breadcrumb labels from messages/{locale}.json on /fr, /ar, /sa, and /tr", async () => {
      expect(resolveBreadcrumbLabels("fr", "fr-FR")).toEqual({
        home: "Accueil",
        pricing: "Tarification",
        features: "Fonctionnalités clés",
        faq: "FAQ",
        contactUs: "Nous Contacter",
        userManual: "Manuel",
      });

      expect(resolveBreadcrumbLabels("ar", "ar")).toEqual({
        home: "الرئيسية",
        pricing: "الأسعار",
        features: "الميزات الرئيسية",
        faq: "الأسئلة الشائعة",
        contactUs: "اتصل بنا",
        userManual: "دليل",
      });

      expect(resolveBreadcrumbLabels("sa", "ar-SA")).toEqual({
        home: "الرئيسية",
        pricing: "الأسعار",
        features: "الميزات الرئيسية",
        faq: "الأسئلة الشائعة",
        contactUs: "اتصل بنا",
        userManual: "دليل",
      });

      expect(resolveBreadcrumbLabels("tr", "tr-TR")).toEqual({
        home: "Ana Sayfa",
        pricing: "Fiyatlandırma",
        features: "Özellikler",
        faq: "SSS",
        contactUs: "İletişim",
        userManual: "Kullanım Kılavuzu",
      });

      // When /sa/user-manual or /tr/user-manual renders in English (inLanguage: "en"), breadcrumb labels fall back to messages/en.json
      expect(resolveBreadcrumbLabels("sa", "en").home).toBe("Home");
      expect(resolveBreadcrumbLabels("tr", "en").home).toBe("Home");

      const platform = getSchemaPlatform(createFakeServices());
      const trPricingDoc = await platform.buildPageGraph({
        template: "pricing",
        page: {
          canonicalUrl: `${SITE_ORIGIN}/tr/pricing`,
          title: "Fiyatlandırma",
          description: "PineGen AI planları.",
          region: "tr",
          servedLocale: "tr",
        },
        currencyContext: null,
      });
      const trBreadcrumb = findNodeByType(trPricingDoc, "BreadcrumbList");
      expect(trBreadcrumb?.itemListElement).toEqual([
        {
          "@type": "ListItem",
          position: 1,
          name: "Ana Sayfa",
          item: `${SITE_ORIGIN}/tr`,
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "Fiyatlandırma",
          item: `${SITE_ORIGIN}/tr/pricing`,
        },
      ]);
      const arPricingDoc = await platform.buildPageGraph({
        template: "pricing",
        page: {
          canonicalUrl: `${SITE_ORIGIN}/ar/pricing`,
          title: "الأسعار",
          description: "خطط PineGen AI.",
          region: "ar",
          servedLocale: "ar",
        },
        currencyContext: null,
      });
      const arBreadcrumb = findNodeByType(arPricingDoc, "BreadcrumbList");
      expect(arBreadcrumb?.itemListElement).toEqual([
        {
          "@type": "ListItem",
          position: 1,
          name: "الرئيسية",
          item: `${SITE_ORIGIN}/ar`,
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "الأسعار",
          item: `${SITE_ORIGIN}/ar/pricing`,
        },
      ]);
    });

    it("uses Turkish breadcrumb labels across /tr templates without adding a partial messages/tr.json file", async () => {
      // Guard: no partial messages/tr.json file should exist that could break next-intl / CMS loaders
      expect(
        existsSync(resolve(__dirname, "../../../../messages/tr.json")),
      ).toBe(false);

      const platform = getSchemaPlatform(createFakeServices());

      const [trFeatures, trFaq, trContact, trManual] = await Promise.all([
        platform.buildPageGraph({
          template: "features",
          page: {
            canonicalUrl: `${SITE_ORIGIN}/tr/features`,
            title: "Özellikler",
            description: "PineGen AI özellikleri.",
            region: "tr",
            servedLocale: "tr",
          },
          sections: [{ id: "sec-1", title: "Özellik 1" }],
        }),
        platform.buildPageGraph({
          template: "faqHub",
          page: {
            canonicalUrl: `${SITE_ORIGIN}/tr/frequently-asked-questions`,
            title: "SSS",
            description: "Sık sorulan sorular.",
            region: "tr",
            servedLocale: "tr",
          },
          faq: {
            set: "hub",
            servedLocale: "tr",
            ownsFaq: true,
            items: [{ question: "PineGen AI nedir?", answer: "Pine Script aracı." }],
          },
        }),
        platform.buildPageGraph({
          template: "contact",
          page: {
            canonicalUrl: `${SITE_ORIGIN}/tr/contact-us`,
            title: "İletişim",
            description: "Bize ulaşın.",
            region: "tr",
            servedLocale: "tr",
          },
        }),
        // /tr/user-manual renders English content (inLanguage: "en"), so breadcrumbs stay English
        platform.buildPageGraph({
          template: "userManual",
          page: {
            canonicalUrl: `${SITE_ORIGIN}/tr/user-manual`,
            title: "User Manual",
            description: "English manual.",
            region: "tr",
            servedLocale: "en",
          },
          headline: "User Manual",
        }),
      ]);

      expect(findNodeByType(trFeatures, "BreadcrumbList")?.itemListElement).toEqual([
        { "@type": "ListItem", position: 1, name: "Ana Sayfa", item: `${SITE_ORIGIN}/tr` },
        { "@type": "ListItem", position: 2, name: "Özellikler", item: `${SITE_ORIGIN}/tr/features` },
      ]);
      expect(findNodeByType(trFaq, "BreadcrumbList")?.itemListElement).toEqual([
        { "@type": "ListItem", position: 1, name: "Ana Sayfa", item: `${SITE_ORIGIN}/tr` },
        { "@type": "ListItem", position: 2, name: "SSS", item: `${SITE_ORIGIN}/tr/frequently-asked-questions` },
      ]);
      expect(findNodeByType(trContact, "BreadcrumbList")?.itemListElement).toEqual([
        { "@type": "ListItem", position: 1, name: "Ana Sayfa", item: `${SITE_ORIGIN}/tr` },
        { "@type": "ListItem", position: 2, name: "İletişim", item: `${SITE_ORIGIN}/tr/contact-us` },
      ]);
      expect(findNodeByType(trManual, "BreadcrumbList")?.itemListElement).toEqual([
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_ORIGIN}/tr` },
        { "@type": "ListItem", position: 2, name: "User Manual", item: `${SITE_ORIGIN}/tr/user-manual` },
      ]);
    });
  });

  describe("Q6: Sitemap cleanup (/privacy & /refund included; /trial, /help-center & 12 redirecting posts excluded)", () => {
    it("includes /privacy and /refund and excludes /trial, /help-center, and the 12 redirecting post URLs", () => {
      expect(isPublicSitemapPath("/privacy")).toBe(true);
      expect(isPublicSitemapPath("/refund")).toBe(true);
      expect(isPublicSitemapPath("/terms-and-conditions")).toBe(true);

      expect(isPublicSitemapPath("/terms")).toBe(false);
      expect(isPublicSitemapPath("/trial")).toBe(false);
      expect(isPublicSitemapPath("/help-center")).toBe(false);

      const redirectingPostPaths = [
        "/resources/pinegen-ai-blogs/ai-pine-script-tools-in-mid-2026-what-changed-since-our-last-look",
        "/resources/pine-script-user-case-studies/best-pine-script-ai-tools-in-2026",
        "/resources/pine-script-user-case-studies/best-pine-script-generators-in-2025-a-real-users-review",
        "/resources/pinegen-ai-blogs/prompt-based-pine-script-generation-is-revolutionizing-trading",
        "/resources/pinegen-ai-blogs/manual-to-ai-assisted-development",
        "/resources/pine-script-strategies/building-multi-timeframe-strategies-in-pine-script-with-ai",
        "/resources/pine-script-strategies/multi-timeframe-strategies-in-pine-script-version-6-using-request-security",
        "/resources/pine-script-user-case-studies/building-multi-timeframe-trading-strategies-in-pinegen-ai",
        "/resources/pine-script-user-case-studies/building-multi-timeframe-strategies-with-pine-script-v6",
        "/resources/pinegen-ai-blogs/how-ai-is-transforming-risk-management-in-trading-strategy-design",
        "/resources/pinegen-ai-blogs/automating-strategy-deployment-with-pinegen-ai",
        "/resources/pinegen-ai-blogs/unlocking-trading-strategy-creation-with-just-a-prompt",
      ];
      for (const path of redirectingPostPaths) {
        expect(isNextRedirectSourcePath(path)).toBe(true);
      }
    });
  });

  describe("Final Follow-Up Checklist (Header Byline & Items 1–6)", () => {
    it("renders 'Author : PineGen AI' as plain text (unlinked) in AuthorLinks when a post has no author", () => {
      const html = renderToStaticMarkup(
        React.createElement(AuthorLinks, {
          authors: [],
          label: "Author :",
        }),
      );
      expect(html).toContain("Author :");
      expect(html).toContain("PineGen AI");
      expect(html).not.toContain("<a ");
      expect(html).not.toContain("ranga-technologies");

      // Strapi author still renders as a link; text-only author stays plain text
      const mixedHtml = renderToStaticMarkup(
        React.createElement(AuthorLinks, {
          authors: [
            {
              slug: "madhini-jayasekera",
              name: "Madhini Jayasekera",
              hasStrapiRecord: true,
            },
            {
              slug: "guest-writer",
              name: "Guest Writer",
              hasStrapiRecord: false,
            },
          ],
          label: "Author :",
        }),
      );
      expect(mixedHtml).toContain('href="/resources/authors/madhini-jayasekera"');
      expect(mixedHtml).toContain("Madhini Jayasekera");
      expect(mixedHtml).toContain("Guest Writer");
      expect(mixedHtml).not.toContain('href="/resources/authors/guest-writer"');
    });

    it("Item 1: config/redirects.json includes the 301 redirect from id 927's old URL to id 1188", () => {
      const oldPath =
        "/resources/pinegen-ai-blogs/pine-script-compared-pineify-luxalgo-tradesage-and-more";
      const newPath =
        "/resources/pinegen-ai-blogs/pine-script-ai-tools-compared-pineify-luxalgo-tradesage-horizonai-roboquant";
      const match = redirectsConfig.otherRedirects.find(
        (entry) => entry.source === oldPath,
      );
      expect(match).toEqual({
        source: oldPath,
        destination: newPath,
        statusCode: 301,
      });
      expect(isNextRedirectSourcePath(oldPath)).toBe(true);
    });

    it("Item 2: [postSlug]/page.tsx rejects uncategorized posts; proxy.ts does network-free mixed-case 301 (preserving percent-encoding) with zero Strapi lookup", async () => {
      const routeSrc = readFileSync(
        resolve(
          __dirname,
          "../../../../app/resources/[slug]/[postSlug]/page.tsx",
        ),
        "utf8",
      );
      expect(routeSrc).toContain("function decodeSegmentPreservingCase");
      expect(routeSrc).toContain("if (!canonicalCategoryNormalized) notFound();");
      expect(routeSrc).toContain("canonicalSlug !== requestedSlugRaw");
      expect(routeSrc).not.toContain("(canonicalCategoryNormalized || categorySlug)");

      // Confirm proxy.ts does NOT call resolveCategoryIdForSlug inside the 2-segment resourcePathMatch block
      const proxySrc = readFileSync(
        resolve(__dirname, "../../../../proxy.ts"),
        "utf8",
      );
      const twoSegmentBlock = proxySrc.slice(
        proxySrc.indexOf("const resourcePathMatch"),
        proxySrc.indexOf("if (LEGACY_HOME_REDIRECT_PATHS.includes"),
      );
      expect(twoSegmentBlock).not.toContain("resolveCategoryIdForSlug");
      expect(twoSegmentBlock).toContain(
        "lowercaseSegmentPreservingPercentEncoding",
      );

      // 1. Mixed-case slug -> real HTTP 301 from proxy (network-free)
      const mixedSlugRes = await proxy(
        new NextRequest(
          "https://www.pinegen.ai/resources/pinegen-ai-blogs/EMA-vs-SMA-Which-Works-Best",
        ),
      );
      expect(mixedSlugRes.status).toBe(301);
      expect(mixedSlugRes.headers.get("location")).toBe(
        "https://www.pinegen.ai/resources/pinegen-ai-blogs/ema-vs-sma-which-works-best",
      );

      // 2. Mixed-case section + slug -> real HTTP 301
      const mixedBothRes = await proxy(
        new NextRequest(
          "https://www.pinegen.ai/resources/PineGen-AI-Blogs/EMA-vs-SMA-Which-Works-Best",
        ),
      );
      expect(mixedBothRes.status).toBe(301);
      expect(mixedBothRes.headers.get("location")).toBe(
        "https://www.pinegen.ai/resources/pinegen-ai-blogs/ema-vs-sma-which-works-best",
      );

      // 3. Mixed-case with percent-encoding -> lowercases letters while leaving %XX untouched
      const encodedRes = await proxy(
        new NextRequest(
          "https://www.pinegen.ai/resources/pinegen-ai-blogs/Foo%20Bar%C3%A9",
        ),
      );
      expect(encodedRes.status).toBe(301);
      expect(encodedRes.headers.get("location")).toBe(
        "https://www.pinegen.ai/resources/pinegen-ai-blogs/foo%20bar%C3%A9",
      );

      // 4. Lowercase canonical URL -> passes through (no redirect, no Strapi call)
      const canonicalRes = await proxy(
        new NextRequest(
          "https://www.pinegen.ai/resources/pinegen-ai-blogs/ema-vs-sma-which-works-best",
        ),
      );
      expect(canonicalRes.status).toBe(200);
      expect(canonicalRes.headers.get("location")).toBeNull();

      // 5. Lowercase wrong-section URL -> passes through proxy (handled page-level until D12)
      const wrongSectionRes = await proxy(
        new NextRequest(
          "https://www.pinegen.ai/resources/pine-script-strategies/ema-vs-sma-which-works-best",
        ),
      );
      expect(wrongSectionRes.status).toBe(200);
      expect(wrongSectionRes.headers.get("location")).toBeNull();

      // 6. id 927 URL -> real HTTP 301 from config/redirects.json
      const id927Res = await proxy(
        new NextRequest(
          "https://www.pinegen.ai/resources/pinegen-ai-blogs/pine-script-compared-pineify-luxalgo-tradesage-and-more",
        ),
      );
      expect(id927Res.status).toBe(301);
      expect(id927Res.headers.get("location")).toBe(
        "https://www.pinegen.ai/resources/pinegen-ai-blogs/pine-script-ai-tools-compared-pineify-luxalgo-tradesage-horizonai-roboquant",
      );
    });

    it("Item 5: liveCheckAnalyzer enforces two-way exact-set equality between visible byline and schema authors", () => {
      const rootJsonLd = JSON.stringify({
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Organization",
            "@id": `${SITE_ORIGIN}/#organization`,
            name: "PineGen AI",
            url: `${SITE_ORIGIN}/`,
          },
          {
            "@type": "WebSite",
            "@id": `${SITE_ORIGIN}/#website`,
            name: "PineGen AI",
            url: `${SITE_ORIGIN}/`,
            publisher: { "@id": `${SITE_ORIGIN}/#organization` },
          },
        ],
      });
      const postUrl = `${SITE_ORIGIN}/resources/pinegen-ai-blogs/two-way-byline-test`;
      const makeHtml = (authorField: unknown, bylineHtml: string) => {
        const article: Record<string, unknown> = {
          "@type": "BlogPosting",
          "@id": `${postUrl}#article`,
          url: postUrl,
          headline: "Two-Way Byline Test",
          description: "Desc.",
          inLanguage: "en",
          publisher: { "@id": `${SITE_ORIGIN}/#organization` },
          mainEntityOfPage: { "@id": `${postUrl}#webpage` },
          isPartOf: {
            "@id": `${SITE_ORIGIN}/resources/pinegen-ai-blogs#webpage`,
          },
        };
        if (authorField !== undefined) {
          article.author = authorField;
        }
        const pageJsonLd = JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "WebPage",
              "@id": `${postUrl}#webpage`,
              url: postUrl,
              name: "Two-Way Byline Test",
              description: "Desc.",
              inLanguage: "en",
              isPartOf: { "@id": `${SITE_ORIGIN}/#website` },
              primaryImageOfPage: {
                "@type": "ImageObject",
                url: DEFAULT_OG_URL,
                width: 1200,
                height: 630,
              },
              mainEntity: { "@id": `${postUrl}#article` },
            },
            article,
          ],
        });
        return `<!DOCTYPE html><html lang="en"><head>
          <title>Two-Way Byline Test</title>
          <link rel="canonical" href="${postUrl}" />
          <meta property="og:image" content="${DEFAULT_OG_URL}" />
          <script id="organization-ldjson" type="application/ld+json">${rootJsonLd}</script>
        </head><body>
          <script id="schema-page" type="application/ld+json">${pageJsonLd}</script>
          <h1>Two-Way Byline Test</h1>
          ${bylineHtml}
        </body></html>`;
      };

      const madhini = {
        "@type": "Person",
        "@id": `${SITE_ORIGIN}/resources/authors/madhini-jayasekera#person`,
        name: "Madhini Jayasekera",
        url: `${SITE_ORIGIN}/resources/authors/madhini-jayasekera`,
      };
      const alex = {
        "@type": "Person",
        "@id": `${SITE_ORIGIN}/resources/authors/alex-boardon#person`,
        name: "Alex Boardon",
        url: `${SITE_ORIGIN}/resources/authors/alex-boardon`,
      };

      // 1. Extra name in visible byline that is NOT in schema -> FAIL
      const extraInByline = analyzeLivePage({
        url: postUrl,
        status: 200,
        html: makeHtml(
          madhini,
          '<div><span class="font-semibold">Author :</span><span>Madhini Jayasekera and Alex Boardon</span></div>',
        ),
        siteOrigin: SITE_ORIGIN,
      });
      expect(
        extraInByline.issues.some(
          (i) =>
            i.check === "author-byline" &&
            i.message.includes("in byline but not schema"),
        ),
      ).toBe(true);

      // 2. Extra name in schema array that is NOT in visible byline -> FAIL
      const extraInSchema = analyzeLivePage({
        url: postUrl,
        status: 200,
        html: makeHtml(
          [madhini, alex],
          '<div><span class="font-semibold">Author :</span><span>Madhini Jayasekera</span></div>',
        ),
        siteOrigin: SITE_ORIGIN,
      });
      expect(
        extraInSchema.issues.some(
          (i) =>
            i.check === "author-byline" &&
            i.message.includes("in schema but not byline"),
        ),
      ).toBe(true);

      // 3. Matching multi-author set (regardless of order) -> PASS
      const matchingMulti = analyzeLivePage({
        url: postUrl,
        status: 200,
        html: makeHtml(
          [madhini, alex],
          '<div><span class="font-semibold">Author :</span><span>Alex Boardon and Madhini Jayasekera</span></div>',
        ),
        siteOrigin: SITE_ORIGIN,
      });
      expect(
        matchingMulti.issues.filter((i) => i.check === "author-byline"),
      ).toEqual([]);

      // 4. Named author in schema with NO visible byline -> FAIL
      const missingByline = analyzeLivePage({
        url: postUrl,
        status: 200,
        html: makeHtml(madhini, "<p>Madhini Jayasekera wrote this body mention.</p>"),
        siteOrigin: SITE_ORIGIN,
      });
      expect(
        missingByline.issues.some((i) => i.check === "author-byline"),
      ).toBe(true);

      // 5. Visible byline present when schema author is omitted -> FAIL
      const missingSchemaAuthor = analyzeLivePage({
        url: postUrl,
        status: 200,
        html: makeHtml(
          undefined,
          '<div><span class="font-semibold">Author :</span><span>Madhini Jayasekera</span></div>',
        ),
        siteOrigin: SITE_ORIGIN,
      });
      expect(
        missingSchemaAuthor.issues.some((i) => i.check === "author-byline"),
      ).toBe(true);

      // 6. Header "Author : PineGen AI" with #organization author -> PASS
      const orgHeaderByline = analyzeLivePage({
        url: postUrl,
        status: 200,
        html: makeHtml(
          { "@id": `${SITE_ORIGIN}/#organization` },
          '<div><span class="font-semibold">Author :</span><span>PineGen AI</span></div>',
        ),
        siteOrigin: SITE_ORIGIN,
      });
      expect(
        orgHeaderByline.issues.filter((i) => i.check === "author-byline"),
      ).toEqual([]);
    });

    it("Item 6: rates.server.ts contains no supabase or snapshot text and ExchangeRateSnapshotRepository is removed", () => {
      const rootDir = resolve(__dirname, "../../../..");
      const ratesServerSrc = readFileSync(
        resolve(rootDir, "lib/currency/rates.server.ts"),
        "utf8",
      );
      expect(ratesServerSrc).not.toMatch(/supabase|snapshot/i);
      expect(
        existsSync(
          resolve(rootDir, "lib/currency/ExchangeRateSnapshotRepository.ts"),
        ),
      ).toBe(false);
      expect(
        existsSync(
          resolve(
            rootDir,
            "docs/schema-platform/sql/exchange_rate_snapshots.sql",
          ),
        ),
      ).toBe(false);
    });

    it("Pre-preview Check 4: live-check auto-sets X-Forwarded-Host and rewrites URLs on previews, strips preview guard while still flagging real noindex, and enforces 1 robots tag on production", () => {
      // 1. CLI parsing & URL rewriting for preview vs production
      const previewArgs = parseArgs(["https://preview-123.vercel.app/sitemap.xml"]);
      expect(previewArgs.forwardedHost).toBe("www.pinegen.ai");
      expect(previewArgs.siteOrigin).toBe("https://www.pinegen.ai");
      expect(
        toTargetFetchUrl(
          "https://www.pinegen.ai/resources/authors/alex-boardon",
          "https://preview-123.vercel.app",
          "https://www.pinegen.ai",
        ),
      ).toBe("https://preview-123.vercel.app/resources/authors/alex-boardon");

      const prodArgs = parseArgs(["https://www.pinegen.ai/sitemap.xml"]);
      expect(prodArgs.forwardedHost).toBeNull();

      const disabledHeaderArgs = parseArgs([
        "https://preview-123.vercel.app/sitemap.xml",
        "--forwarded-host",
        "none",
      ]);
      expect(disabledHeaderArgs.forwardedHost).toBeNull();

      // 2. Analyzer preview guard stripping vs real page-level noindex & production single-robots check
      const rootJsonLd = JSON.stringify({
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Organization",
            "@id": `${SITE_ORIGIN}/#organization`,
            name: "PineGen AI",
            url: `${SITE_ORIGIN}/`,
          },
          {
            "@type": "WebSite",
            "@id": `${SITE_ORIGIN}/#website`,
            name: "PineGen AI",
            url: `${SITE_ORIGIN}/`,
            publisher: { "@id": `${SITE_ORIGIN}/#organization` },
          },
        ],
      });
      const authorUrl = `${SITE_ORIGIN}/resources/authors/alex-boardon`;
      const authorPageJsonLd = JSON.stringify({
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "ProfilePage",
            "@id": `${authorUrl}#webpage`,
            url: authorUrl,
            name: "Alex Boardon",
            description: "Author profile.",
            inLanguage: "en",
            isPartOf: { "@id": `${SITE_ORIGIN}/#website` },
            primaryImageOfPage: {
              "@type": "ImageObject",
              url: DEFAULT_OG_URL,
              width: 1200,
              height: 630,
            },
            mainEntity: { "@id": `${authorUrl}#person` },
          },
          {
            "@type": "Person",
            "@id": `${authorUrl}#person`,
            name: "Alex Boardon",
            url: authorUrl,
          },
        ],
      });
      const wrapRobots = (robotsTagsHtml: string) =>
        `<!DOCTYPE html><html lang="en"><head>
          <title>Alex Boardon</title>
          <link rel="canonical" href="${authorUrl}" />
          <meta property="og:image" content="${DEFAULT_OG_URL}" />
          ${robotsTagsHtml}
          <script id="organization-ldjson" type="application/ld+json">${rootJsonLd}</script>
        </head><body>
          <script id="schema-page" type="application/ld+json">${authorPageJsonLd}</script>
          <h1>Alex Boardon</h1>
        </body></html>`;

      // Preview indexable page (host guard + index, follow) -> 0 errors AND 0 warnings when ignorePreviewNoindexGuard: true
      const previewIndexable = analyzeLivePage({
        url: authorUrl,
        status: 200,
        html: wrapRobots(
          '<meta name="robots" content="noindex, nofollow" /><meta name="robots" content="index, follow" />',
        ),
        siteOrigin: SITE_ORIGIN,
        ignorePreviewNoindexGuard: true,
      });
      expect(previewIndexable.issues).toEqual([]);

      // Preview genuinely noindex page (host guard + noindex, follow) -> STILL fails noindex-schema & author-indexable!
      const previewRealNoindex = analyzeLivePage({
        url: authorUrl,
        status: 200,
        html: wrapRobots(
          '<meta name="robots" content="noindex, nofollow" /><meta name="robots" content="noindex, follow" />',
        ),
        siteOrigin: SITE_ORIGIN,
        ignorePreviewNoindexGuard: true,
      });
      expect(
        previewRealNoindex.issues.some((i) => i.check === "noindex-schema"),
      ).toBe(true);
      expect(
        previewRealNoindex.issues.some((i) => i.check === "author-indexable"),
      ).toBe(true);

      // Production strictSingleRobots: 1 tag passes, 2 tags fail robots-count
      const prodSingle = analyzeLivePage({
        url: authorUrl,
        status: 200,
        html: wrapRobots('<meta name="robots" content="index, follow" />'),
        siteOrigin: SITE_ORIGIN,
        strictSingleRobots: true,
      });
      expect(prodSingle.issues).toEqual([]);

      const prodDuplicate = analyzeLivePage({
        url: authorUrl,
        status: 200,
        html: wrapRobots(
          '<meta name="robots" content="noindex, nofollow" /><meta name="robots" content="index, follow" />',
        ),
        siteOrigin: SITE_ORIGIN,
        strictSingleRobots: true,
      });
      expect(
        prodDuplicate.issues.some((i) => i.check === "robots-count"),
      ).toBe(true);
    });

    it("D12 & empty guides: removes segment-level app/resources/loading.tsx, keeps no app/loading.tsx, and removes the 2 empty guides", () => {
      const rootDir = resolve(__dirname, "../../../..");
      // D12: No loading.tsx wrapping /resources/** or root app/
      expect(existsSync(resolve(rootDir, "app/resources/loading.tsx"))).toBe(
        false,
      );
      expect(existsSync(resolve(rootDir, "app/loading.tsx"))).toBe(false);
      expect(
        existsSync(resolve(rootDir, "app/resources/ResourcesLoadingSkeleton.tsx")),
      ).toBe(true);

      const resourcesPageSrc = readFileSync(
        resolve(rootDir, "app/resources/page.tsx"),
        "utf8",
      );
      expect(resourcesPageSrc).toContain("<Suspense fallback={<ResourcesLoadingSkeleton />}>");

      // Empty guide routes removed from LEARN_IN_DEPTH_SECTIONS and missing entries call notFound()
      const guideIds = LEARN_IN_DEPTH_SECTIONS.map((s) => s.id);
      expect(guideIds).not.toContain("pine-script-automation");
      expect(guideIds).not.toContain("advanced-pine-script-techniques");
      expect(guideIds).toContain("pine-script-ai-fundamentals");

      const guidePageSrc = readFileSync(
        resolve(rootDir, "app/learn-in-depth/[slug]/page.tsx"),
        "utf8",
      );
      expect(guidePageSrc).not.toContain("LearnInDepthContentUnavailable");
      expect(guidePageSrc).toContain("if (!entry) {\n    notFound();\n  }");
    });

    it("Zero redirect chains: all redirects.json, locale-global-redirects, /blog/*, and 12 old post URLs resolve in a single hop", async () => {
      const normalize = (p: string) =>
        p.length > 1 && p.endsWith("/") ? p.slice(0, -1) : p;

      const exactMap = new Map<string, string>();
      const prefixes: Array<{ srcPrefix: string; dstPrefix: string; subpathOnly?: boolean }> = [];
      for (const r of [
        // grouped `/:locale(de|hi|it|zh)/…` rules count once per locale, as Next.js matches them
        ...(redirectsConfig.otherRedirects as Array<{ source?: string; destination?: string }>).flatMap(
          (rule) => expandRedirectSource(rule.source ?? "").map((source) => ({ ...rule, source })),
        ),
        ...(buildLocaleGlobalRedirects() as Array<{ source?: string; destination?: string }>),
      ]) {
        if (!r.source || !r.destination) continue;
        if (r.source.endsWith("/:path+")) {
          prefixes.push({ srcPrefix: r.source.slice(0, -7), dstPrefix: r.destination.slice(0, -7), subpathOnly: true });
          continue;
        }
        if (r.source.endsWith("/:path*")) {
          prefixes.push({ srcPrefix: r.source.slice(0, -7), dstPrefix: r.destination.slice(0, -7) });
          continue;
        }
        const s = normalize(r.source);
        const d = normalize(r.destination);
        if (s !== d) exactMap.set(s, d);
      }

      const nextHop = (p: string): string | null => {
        const n = normalize(p);
        if (exactMap.has(n)) return exactMap.get(n)!;
        for (const rule of prefixes) {
          const match = rule.subpathOnly
            ? n.startsWith(`${rule.srcPrefix}/`)
            : n === rule.srcPrefix || n.startsWith(`${rule.srcPrefix}/`);
          if (match) return `${rule.dstPrefix}${n.slice(rule.srcPrefix.length)}`;
        }
        if (n === "/trial") return "/login";
        if (n === "/help-center") return "/help-center/support";
        return null;
      };

      const chains: Array<{ src: string; hop1: string; hop2: string }> = [];
      for (const [src, dest] of exactMap.entries()) {
        const hop2 = nextHop(dest);
        if (hop2 && normalize(hop2) !== normalize(dest)) {
          chains.push({ src, hop1: dest, hop2 });
        }
      }
      expect(chains).toEqual([]);

      // Every blogRedirect entry has an explicit newCategory
      for (const entry of redirectsConfig.blogRedirects as Array<{ newCategory?: string }>) {
        expect(Boolean(entry.newCategory?.trim())).toBe(true);
      }

      // /blog/{old-redirecting-slug} jumps straight to the final canonical 200 URL in ONE 301 hop (no intermediate hop)
      const blogOldPostRes = await proxy(
        new NextRequest(
          "https://www.pinegen.ai/blog/ai-pine-script-tools-in-mid-2026-what-changed-since-our-last-look",
        ),
      );
      expect(blogOldPostRes.status).toBe(301);
      expect(blogOldPostRes.headers.get("location")).toBe(
        "https://www.pinegen.ai/resources/pinegen-ai-blogs/pine-script-ai-tools-compared-pineify-luxalgo-tradesage-horizonai-roboquant",
      );

      const blogId927Res = await proxy(
        new NextRequest(
          "https://www.pinegen.ai/blog/pine-script-compared-pineify-luxalgo-tradesage-and-more",
        ),
      );
      expect(blogId927Res.status).toBe(301);
      expect(blogId927Res.headers.get("location")).toBe(
        "https://www.pinegen.ai/resources/pinegen-ai-blogs/pine-script-ai-tools-compared-pineify-luxalgo-tradesage-horizonai-roboquant",
      );

      // Prefix redirect /de/contact-us collapses directly to /help-center/contact-us in 1 hop
      const deContactUsRes = await proxy(
        new NextRequest("https://www.pinegen.ai/de/contact-us"),
      );
      expect(deContactUsRes.status).toBe(301);
      expect(deContactUsRes.headers.get("location")).toBe(
        "https://www.pinegen.ai/help-center/contact-us",
      );
    });

    it("FOLLOW-UPS code cleanup: N27 contact-us CMS SEO, N28 dead files removed, E9 robots favicon, E10 llms.txt v6/canonical links, N13 crawler geo-redirect bypass", () => {
      const rootDir = resolve(__dirname, "../../../..");

      // N27: /help-center/contact-us merges CMS route SEO
      const contactSrc = readFileSync(
        resolve(rootDir, "app/help-center/contact-us/page.tsx"),
        "utf8",
      );
      expect(contactSrc).toContain("mergeRouteSeoOntoMetadata");

      // N28: Dead head.tsx, mainPageHeadMetadata, contact-us/layout, getAllBlogs/getBlogBySlug, and legacy author schema helpers removed
      for (const rel of [
        "app/about-us/head.tsx",
        "app/contact-us/head.tsx",
        "app/contact-us/layout.tsx",
        "app/pricing/head.tsx",
        "app/resources/head.tsx",
        "app/trial/head.tsx",
        "app/lib/mainPageHeadMetadata.ts",
      ]) {
        expect(existsSync(resolve(rootDir, rel))).toBe(false);
      }
      const strapiSrc = readFileSync(resolve(rootDir, "app/lib/strapi.ts"), "utf8");
      expect(strapiSrc).not.toMatch(/export\s+(?:async\s+)?function\s+getAllBlogs\b/);
      expect(strapiSrc).not.toMatch(/export\s+(?:async\s+)?function\s+getBlogBySlug\b/);
      expect(strapiSrc).toContain("export function getImageUrl");
      expect(strapiSrc).toContain("export function normalizeImageUrl");

      const authorsSrc = readFileSync(
        resolve(rootDir, "app/resources/authors/lib/authors.ts"),
        "utf8",
      );
      expect(authorsSrc).not.toContain("buildAuthorPageJsonLd");
      expect(authorsSrc).not.toContain("buildSchemaOrgAuthors");

      // E9: robots.txt does not block /favicon.ico
      const robotsCfg = robots();
      const rules = Array.isArray(robotsCfg.rules) ? robotsCfg.rules : [robotsCfg.rules];
      const disallowList = rules.flatMap((r) =>
        Array.isArray(r.disallow) ? r.disallow : r.disallow ? [r.disallow] : [],
      );
      expect(disallowList).not.toContain("/favicon.ico");

      // E10: llms.txt reflects Pine Script v6 and avoids redirecting URLs
      const llmsTxt = readFileSync(resolve(rootDir, "public/llms.txt"), "utf8");
      expect(llmsTxt).toContain("Pine Script v6");
      expect(llmsTxt).not.toContain("https://www.pinegen.ai/faq)");
      expect(llmsTxt).not.toContain("https://www.pinegen.ai/contact-us)");
      expect(llmsTxt).not.toContain("https://www.pinegen.ai/manual)");
      expect(llmsTxt).not.toContain("https://www.pinegen.ai/support)");
      expect(llmsTxt).not.toContain("https://www.pinegen.ai/trial)");
      expect(llmsTxt).not.toContain("- `/gcc`");

      // N13: Search & AI crawlers bypass geo-redirects
      expect(
        isCrawlerUserAgent(
          "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
        ),
      ).toBe(true);
      expect(isCrawlerUserAgent("PineGen-Schema-Check")).toBe(true);
      expect(
        isCrawlerUserAgent(
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
        ),
      ).toBe(false);

      const botReq = new NextRequest("https://www.pinegen.ai/pricing", {
        headers: {
          "user-agent":
            "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
          "cf-ray": "test-ray",
          "cf-ipcountry": "GB",
        },
      });
      expect(tryGeoRegionRedirect(botReq)).toEqual({
        response: null,
        cookieSync: null,
      });
    });
  });
});
