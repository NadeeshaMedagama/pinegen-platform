/** @jest-environment node */
/**
 * Phase 8 verification tests for posts, guides, collections, authors, D16 (dates & sort order),
 * D15 (author indexing & sitemap), D8 (author fields), E3 (server-rendered collections), E4 (post og:image),
 * S6/S7/S8/S21/R3/N7/N29/P0-8/P8-1 (spec: Phase 8).
 */
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  buildHotPostsQueryParams,
  buildRegularPostsQueryParams,
  filterHotCollectionPosts,
  normalizeCollectionPost,
  sortFirstPageCollectionPosts,
  toCollectionPostSummaries,
} from "@/app/lib/resourceCollection";
import {
  getPostModifiedDate,
  getPostPublishDate,
  getPostPublishTimestamp,
} from "@/app/lib/resourceDates";
import {
  buildResourcePostMetadata,
  resolveResourceCoverImageUrl,
} from "@/app/lib/resourceMetadata";
import {
  getPopularResourcePosts,
  mergeAndSortResourcePosts,
  normalizeResourcePost,
} from "@/app/lib/resourcePosts";
import {
  AUTHOR_NOT_FOUND_METADATA,
  buildAuthorPageMetadata,
  extractPostAuthors,
  normalizeStrapiAuthor,
  resolveAuthorsForMeta,
} from "@/app/resources/authors/lib/authors";
import { getSchemaPlatform, type JsonLd, type JsonLdDocument } from "@/lib/schema";
import { ROUTE_TEMPLATE_ASSIGNMENTS } from "@/lib/schema/spec/routeTemplates";
import {
  DEFAULT_FAKE_STRAPI_URL,
  createFakeServices,
} from "@/lib/schema/testing/createFakeServices";

const REPO_ROOT = resolve(__dirname, "../../../..");

function findByType(doc: JsonLdDocument | null, type: string): JsonLd | undefined {
  return doc?.["@graph"].find((node) => node["@type"] === type);
}

describe("Phase 8: Posts, Guides, Collections, Authors, D16 and D15", () => {
  describe("D16 (revised): visible date === datePublished === createdAt-first & dateModified >= datePublished (never current time)", () => {
    it("getPostPublishDate prefers createdAt (stable across Strapi v5 re-publishes), falls back to publishedAt, and never invents now", () => {
      expect(
        getPostPublishDate({
          publishedAt: "2026-09-15T10:00:00Z",
          createdAt: "2026-08-01T08:00:00Z",
        }),
      ).toBe("2026-08-01T08:00:00Z");

      expect(
        getPostPublishDate({
          attributes: {
            publishedAt: "2026-09-15T10:00:00Z",
            createdAt: "",
          },
        }),
      ).toBe("2026-09-15T10:00:00Z");

      // dateModified picks the latest of updatedAt, publishedAt, createdAt (never earlier than datePublished)
      expect(
        getPostModifiedDate({
          createdAt: "2025-12-12T08:00:00.000Z",
          publishedAt: "2026-11-04T10:00:00.500Z",
          updatedAt: "2026-11-04T10:00:00.200Z",
        }),
      ).toBe("2026-11-04T10:00:00.500Z");

      expect(getPostPublishDate({ attributes: {} })).toBeUndefined();
      expect(getPostPublishDate(null)).toBeUndefined();
      expect(getPostModifiedDate({ attributes: {} })).toBeUndefined();
      expect(getPostPublishTimestamp({ attributes: {} })).toBe(0);
    });

    it("normalizers and sort order match createdAt (not re-publish publishedAt) and omit missing dates", async () => {
      const olderCreatedNewerPublished = normalizeResourcePost({
        id: 1,
        attributes: {
          slug: "older-created-republished",
          title: "Created Earlier, Re-Published Later",
          description: "Body A",
          createdAt: "2026-01-01T00:00:00Z",
          publishedAt: "2026-10-20T12:00:00Z",
          updatedAt: "2026-10-20T11:59:59Z",
          Types: ["PineGen AI Blogs"],
        },
      });
      const newerCreatedOlderPublished = normalizeResourcePost({
        id: 2,
        attributes: {
          slug: "newer-created",
          title: "Created Later",
          description: "Body B",
          createdAt: "2026-09-01T00:00:00Z",
          publishedAt: "2026-09-05T12:00:00Z",
          updatedAt: "2026-09-06T12:00:00Z",
          Types: ["PineGen AI Blogs"],
        },
      });
      const datelessPost = normalizeResourcePost({
        id: 3,
        attributes: {
          slug: "no-dates",
          title: "No Dates Post",
          description: "Body C",
          Types: ["PineGen AI Blogs"],
        },
      });

      expect(olderCreatedNewerPublished).not.toBeNull();
      expect(newerCreatedOlderPublished).not.toBeNull();
      expect(datelessPost).not.toBeNull();

      // Visible date helper agrees with createdAt (stable publish date)
      expect(getPostPublishDate(olderCreatedNewerPublished)).toBe("2026-01-01T00:00:00Z");
      expect(getPostPublishDate(newerCreatedOlderPublished)).toBe("2026-09-01T00:00:00Z");
      expect(getPostPublishDate(datelessPost)).toBeUndefined();
      expect(datelessPost?.attributes.publishedAt).toBe("");
      expect(datelessPost?.attributes.updatedAt).toBeUndefined();

      // Sort order matches createdAt descending
      const sorted = mergeAndSortResourcePosts([
        datelessPost!,
        olderCreatedNewerPublished!,
        newerCreatedOlderPublished!,
      ]);
      expect(sorted.map((p) => p.attributes.slug)).toEqual([
        "newer-created",
        "older-created-republished",
        "no-dates",
      ]);

      const popular = getPopularResourcePosts([
        olderCreatedNewerPublished!,
        newerCreatedOlderPublished!,
      ]);
      expect(popular.map((p) => p.attributes.slug)).toEqual([
        "newer-created",
        "older-created-republished",
      ]);

      // Schema datePublished equals createdAt, dateModified is max(updatedAt, publishedAt, createdAt)
      const services = createFakeServices();
      const postContent = await services.content.toBlogPostContent(olderCreatedNewerPublished!);
      expect(postContent?.datePublished).toBe("2026-01-01T00:00:00Z");
      expect(postContent?.datePublished).toBe(getPostPublishDate(olderCreatedNewerPublished));
      expect(postContent?.dateModified).toBe("2026-10-20T12:00:00Z");

      const datelessContent = await services.content.toBlogPostContent(datelessPost!);
      expect(datelessContent?.datePublished).toBeUndefined();
      expect(datelessContent?.dateModified).toBeUndefined();
    });

    it("Strapi collection queries sort by createdAt:desc and no scoped content file has publishedAt:desc or new Date().toISOString()", () => {
      expect(buildHotPostsQueryParams().get("sort")).toBe("createdAt:desc");
      expect(
        buildRegularPostsQueryParams({
          start: 0,
          limit: 9,
          activeCategory: "All",
        }).get("sort"),
      ).toBe("createdAt:desc");

      const scopedFiles = [
        "app/lib/resourcePosts.ts",
        "app/lib/resourceCollection.ts",
        "app/lib/resourceCollection.server.ts",
        "app/resources/ResourcesPageClient.tsx",
        "app/resources/[slug]/page.tsx",
        "app/resources/[slug]/[postSlug]/page.tsx",
        "app/resources/common/BlogPostClient.tsx",
        "app/resources/authors/lib/authors.ts",
        "app/resources/authors/components/AuthorPage.tsx",
        "app/components/BlogCard.tsx",
        "app/components/landing/FeaturedUserGuides.tsx",
        "app/learn-in-depth/[slug]/page.tsx",
        "app/learn-in-depth/components/LearnInDepthArticleClient.tsx",
        "app/learn-in-depth/lib/fetchLearnInDepthBySection.ts",
      ];

      for (const relPath of scopedFiles) {
        const src = readFileSync(resolve(REPO_ROOT, relPath), "utf8");
        expect(src).not.toMatch(/sort["']?\s*[:=]\s*["']?publishedAt:desc/);
        expect(src).not.toContain("new Date().toISOString()");
      }
    });
  });

  describe("Articles (blogPost & guide): headline === H1 (S7), plain-text description (N15), S8/E4 image, R3 isPartOf, no HowTo", () => {
    it("BlogPosting uses visible H1 title (not metatitle), plain-text description, R3 category isPartOf, absolute image, and Strapi FAQ", async () => {
      const services = createFakeServices({
        authors: [
          {
            slug: "alex-quant",
            name: "Alex Quant",
            bio: "Pine Script specialist.",
            type: "Person",
          },
        ],
      });
      const platform = getSchemaPlatform(services);

      const postRecord = {
        id: 42,
        attributes: {
          slug: "ema-crossover-alerts",
          title: "EMA Crossover Alerts in Pine Script v6",
          metatitle: "SEO Meta Title — Buy Pine Script Generator Today",
          metadescription: "  <p>Build <strong>EMA alerts</strong>\n\nwithout errors.</p>  ",
          description: "<p>Full article body HTML that must not leak into description.</p>",
          publishedAt: "2026-10-12T08:00:00Z",
          createdAt: "2026-09-01T08:00:00Z",
          updatedAt: "2026-10-15T09:30:00Z",
          desktopView: {
            data: { attributes: { url: "/uploads/ema-cover.png", width: 1140, height: 520 } },
          },
          Types: ["Pine Script Strategies"],
          metaauthors: [{ slug: "alex-quant", name: "Alex Quant" }],
          FAQ: [
            {
              Question: "Does EMA work on v6?",
              Answer: "<p>Yes, use <b>ta.ema</b> in Pine Script v6.</p>",
            },
          ],
        },
      };

      const content = await services.content.toBlogPostContent(postRecord as any, {
        categoryId: "pine-script-strategies",
      });
      expect(content).not.toBeNull();
      expect(content?.headline).toBe("EMA Crossover Alerts in Pine Script v6");
      expect(content?.description).toBe("Build EMA alerts without errors.");
      expect(content?.image).toBe(`${DEFAULT_FAKE_STRAPI_URL}/uploads/ema-cover.png`);
      expect(content?.imageWidth).toBe(1140);
      expect(content?.imageHeight).toBe(520);

      // Metadata og:image matches absolute cover URL and real Strapi dimensions (E4 / Bug 4)
      const coverUrl = resolveResourceCoverImageUrl(
        postRecord.attributes,
        DEFAULT_FAKE_STRAPI_URL,
      );
      const postMeta = buildResourcePostMetadata({
        baseUrl: "https://www.pinegen.ai",
        sectionId: "pine-script-strategies",
        fallbackSlug: "ema-crossover-alerts",
        imageUrl: coverUrl,
        imageWidth: content?.imageWidth,
        imageHeight: content?.imageHeight,
        attributes: postRecord.attributes,
      });
      expect(postMeta.openGraph?.images).toEqual([
        {
          url: `${DEFAULT_FAKE_STRAPI_URL}/uploads/ema-cover.png`,
          width: 1140,
          height: 520,
          alt: "SEO Meta Title — Buy Pine Script Generator Today",
        },
      ]);
      expect(postMeta.twitter?.images).toEqual([
        {
          url: `${DEFAULT_FAKE_STRAPI_URL}/uploads/ema-cover.png`,
          width: 1140,
          height: 520,
          alt: "SEO Meta Title — Buy Pine Script Generator Today",
        },
      ]);

      const canonicalUrl =
        "https://www.pinegen.ai/resources/pine-script-strategies/ema-crossover-alerts";
      const doc = await platform.buildPageGraph({
        template: "article",
        variant: "blogPost",
        page: {
          canonicalUrl,
          title: String(postMeta.title),
          description: String(postMeta.description),
          region: "global",
          dateModified: content!.dateModified,
          ogImage: coverUrl
            ? {
                url: coverUrl,
                ...(content?.imageWidth && content?.imageHeight
                  ? { width: content.imageWidth, height: content.imageHeight }
                  : {}),
              }
            : undefined,
        },
        headline: content!.headline,
        articleDescription: content!.description,
        image: content!.image,
        datePublished: content!.datePublished,
        dateModified: content!.dateModified,
        author: content!.author,
        categoryName: content!.articleSection,
        categoryUrl: content!.categoryPageUrl,
        articleSection: content!.articleSection,
        faq: {
          set: "post",
          items: content!.faqItems ?? [],
          servedLocale: "en",
          ownsFaq: true,
        },
      });

      const types = doc?.["@graph"].map((n) => n["@type"]);
      expect(types).toEqual(["WebPage", "BreadcrumbList", "BlogPosting", "FAQPage"]);
      expect(types).not.toContain("HowTo");

      const blogPosting = findByType(doc, "BlogPosting");
      expect(blogPosting?.headline).toBe("EMA Crossover Alerts in Pine Script v6");
      expect(blogPosting?.description).toBe("Build EMA alerts without errors.");
      expect(blogPosting?.image).toBe(`${DEFAULT_FAKE_STRAPI_URL}/uploads/ema-cover.png`);
      expect(blogPosting?.datePublished).toBe("2026-09-01T08:00:00Z");
      expect(blogPosting?.dateModified).toBe("2026-10-15T09:30:00Z");
      expect(blogPosting?.articleSection).toBe("Pine Script Strategies");
      expect(blogPosting?.isPartOf).toEqual({
        "@id": "https://www.pinegen.ai/resources/pine-script-strategies#webpage",
      });
      expect(blogPosting?.author).toEqual({
        "@type": "Person",
        "@id": "https://www.pinegen.ai/resources/authors/alex-quant#person",
        name: "Alex Quant",
        url: "https://www.pinegen.ai/resources/authors/alex-quant",
      });

      const breadcrumb = findByType(doc, "BreadcrumbList");
      expect((breadcrumb?.itemListElement as JsonLd[]).map((i) => i.name)).toEqual([
        "Home",
        "Resources",
        "Pine Script Strategies",
        "EMA Crossover Alerts in Pine Script v6",
      ]);
    });

    it("omits Article.image (never /og.png or /placeholder-image.jpg) when cover image is absent or invalid (S8)", async () => {
      const services = createFakeServices({ strapiBaseUrl: "" });
      const platform = getSchemaPlatform(services);

      expect(
        resolveResourceCoverImageUrl(
          { desktopView: { data: { attributes: { url: "/placeholder-image.jpg" } } } },
          "https://cms.pinegen.ai",
        ),
      ).toBeUndefined();

      const docNoImage = await platform.buildPageGraph({
        template: "article",
        variant: "blogPost",
        page: {
          canonicalUrl: "https://www.pinegen.ai/resources/pinegen-ai-blogs/no-cover",
          title: "No Cover Post",
          description: "A post with no cover image.",
          region: "global",
        },
        headline: "No Cover Post",
        datePublished: "2026-10-01",
        author: { kind: "none" },
        categoryName: "PineGen AI Blogs",
        categoryUrl: "https://www.pinegen.ai/resources/pinegen-ai-blogs",
      });

      const posting = findByType(docNoImage, "BlogPosting");
      expect(posting).toBeDefined();
      expect(posting?.image).toBeUndefined();
      // No author -> site #organization (never fallback PineGen AI Person)
      expect(posting?.author).toEqual({ "@id": "https://www.pinegen.ai/#organization" });

      const docBadImage = await platform.buildPageGraph({
        template: "article",
        variant: "blogPost",
        page: {
          canonicalUrl: "https://www.pinegen.ai/resources/pinegen-ai-blogs/bad-cover",
          title: "Bad Cover Post",
          description: "A post with placeholder image.",
          region: "global",
        },
        headline: "Bad Cover Post",
        image: "/placeholder-image.jpg",
        datePublished: "2026-10-01",
        author: { kind: "name", name: "Guest Trader" },
        categoryName: "PineGen AI Blogs",
        categoryUrl: "https://www.pinegen.ai/resources/pinegen-ai-blogs",
      });

      const badPosting = findByType(docBadImage, "BlogPosting");
      expect(badPosting).toBeDefined();
      expect(badPosting?.image).toBeUndefined();
      // Text-only byline -> Person with name only, no @id, no url (P0-8)
      expect(badPosting?.author).toEqual({ "@type": "Person", name: "Guest Trader" });
    });

    it("Guide emits Article (not BlogPosting), isPartOf -> #website (R3), 2-level breadcrumb, and no HowTo", async () => {
      const services = createFakeServices();
      const platform = getSchemaPlatform(services);
      const doc = await platform.buildPageGraph({
        template: "article",
        variant: "guide",
        page: {
          canonicalUrl: "https://www.pinegen.ai/learn-in-depth/pine-script-fundamentals",
          title: "SEO Guide Title | PineGen AI",
          description: "Comprehensive fundamentals guide.",
          region: "global",
        },
        headline: "Pine Script Fundamentals",
        datePublished: "2026-08-12T10:00:00Z",
        author: { kind: "none" },
      });

      const types = doc?.["@graph"].map((n) => n["@type"]);
      expect(types).toEqual(["WebPage", "BreadcrumbList", "Article"]);
      const article = findByType(doc, "Article");
      expect(article?.headline).toBe("Pine Script Fundamentals");
      expect(article?.isPartOf).toEqual({ "@id": "https://www.pinegen.ai/#website" });
      expect(article?.articleSection).toBeUndefined();
      expect(article?.image).toBeUndefined();
      const crumbs = findByType(doc, "BreadcrumbList")?.itemListElement as JsonLd[];
      expect(crumbs).toHaveLength(2);
      expect(crumbs[1]?.name).toBe("Pine Script Fundamentals");
    });
  });

  describe("Collections (E3 / S6): ItemList matches server-rendered first-page list and category canonicals", () => {
    it("server first-page ordering equals CollectionPage ItemList on /resources and /resources/{category}", async () => {
      const hotPost = normalizeCollectionPost({
        id: 1,
        attributes: {
          slug: "hot-post",
          title: "Hot Featured Strategy",
          description: "Hot desc",
          publishedAt: "2026-10-01T00:00:00Z",
          category: { name: "Pine Script Strategies" },
        },
      })!;
      const regularPostA = normalizeCollectionPost({
        id: 2,
        attributes: {
          slug: "regular-a",
          title: "Regular Strategy A",
          description: "Desc A",
          publishedAt: "2026-10-10T00:00:00Z",
          category: { name: "Pine Script Strategies" },
        },
      })!;
      const regularPostB = normalizeCollectionPost({
        id: 3,
        attributes: {
          slug: "regular-b",
          title: "Regular Indicator B",
          description: "Desc B",
          publishedAt: "2026-10-05T00:00:00Z",
          category: { name: "TradingView Indicators" },
        },
      })!;

      const services = createFakeServices();
      const platform = getSchemaPlatform(services);

      // Hub (/resources)
      const hubFirstPage = sortFirstPageCollectionPosts(
        filterHotCollectionPosts([hotPost], "All"),
        [regularPostA, regularPostB],
      );
      const hubSummaries = toCollectionPostSummaries(hubFirstPage, (p) =>
        services.ids.absolute(p),
      );
      const hubDoc = await platform.buildPageGraph({
        template: "collection",
        page: {
          canonicalUrl: "https://www.pinegen.ai/resources",
          title: "PineGen AI Resources",
          description: "All PineGen AI resources.",
          region: "global",
        },
        posts: hubSummaries,
        breadcrumbLabel: "Resources",
      });

      const hubItemList = findByType(hubDoc, "ItemList");
      expect(hubItemList?.numberOfItems).toBe(hubFirstPage.length);
      expect((hubItemList?.itemListElement as JsonLd[]).map((i) => i.name)).toEqual(
        hubFirstPage.map((p) => p.attributes.title),
      );

      // Category (/resources/pine-script-strategies) has its own canonical (S6)
      const catFirstPage = sortFirstPageCollectionPosts(
        filterHotCollectionPosts([hotPost], "Pine Script Strategies"),
        [regularPostA],
      );
      const catSummaries = toCollectionPostSummaries(catFirstPage, (p) =>
        services.ids.absolute(p),
      );
      const catDoc = await platform.buildPageGraph({
        template: "collection",
        page: {
          canonicalUrl: "https://www.pinegen.ai/resources/pine-script-strategies",
          title: "Pine Script Strategies | PineGen AI Resources",
          description: "Strategy examples.",
          region: "global",
        },
        categoryName: "Pine Script Strategies",
        posts: catSummaries,
      });

      const catPage = findByType(catDoc, "CollectionPage");
      expect(catPage?.url).toBe("https://www.pinegen.ai/resources/pine-script-strategies");
      expect(catPage?.["@id"]).toBe(
        "https://www.pinegen.ai/resources/pine-script-strategies#webpage",
      );
      const catItemList = findByType(catDoc, "ItemList");
      expect((catItemList?.itemListElement as JsonLd[]).map((i) => i.name)).toEqual(
        catFirstPage.map((p) => p.attributes.title),
      );
    });
  });

  describe("Authors (D15, D8, N29, P8-1): indexing, D8 fields, sitemap, and AuthorNames links", () => {
    it("indexes existing Strapi authors and keeps missing authors noindex (D15)", async () => {
      const existing = normalizeStrapiAuthor(
        {
          slug: "alex-quant",
          name: "Alex Quant",
          bio: "Quantitative developer.",
          image: { data: { attributes: { url: "/uploads/alex.png" } } },
          sameAs: ["https://x.com/alexquant", "not-a-url"],
          jobTitle: "Lead Quant Writer",
          type: "Person",
        },
        "https://cms.pinegen.ai",
      );

      expect(existing).toEqual({
        slug: "alex-quant",
        name: "Alex Quant",
        bio: "Quantitative developer.",
        hasStrapiRecord: true,
        image: "https://cms.pinegen.ai/uploads/alex.png",
        sameAs: ["https://x.com/alexquant"],
        jobTitle: "Lead Quant Writer",
        type: "Person",
      });

      const meta = buildAuthorPageMetadata({
        baseUrl: "https://www.pinegen.ai",
        slug: "alex-quant",
        author: existing,
      });
      expect(meta.robots).toEqual({ index: true, follow: true });

      const missingMeta = buildAuthorPageMetadata({
        baseUrl: "https://www.pinegen.ai",
        slug: "nobody",
        author: null,
      });
      expect(missingMeta).toBe(AUTHOR_NOT_FOUND_METADATA);
      expect(missingMeta.robots).toEqual({ index: false, follow: false });

      // SchemaPlatform author template preserves D8 fields
      const platform = getSchemaPlatform(createFakeServices());
      const doc = await platform.buildPageGraph({
        template: "author",
        page: {
          canonicalUrl: "https://www.pinegen.ai/resources/authors/alex-quant",
          title: "Alex Quant | PineGen AI Resources",
          description: "Quantitative developer.",
          region: "global",
        },
        author: {
          slug: existing!.slug,
          type: "Person",
          name: existing!.name,
          bio: existing!.bio,
          image: existing!.image,
          sameAs: existing!.sameAs,
          jobTitle: existing!.jobTitle,
          pageUrl: "https://www.pinegen.ai/resources/authors/alex-quant",
        },
      });
      const person = findByType(doc, "Person");
      expect(person).toMatchObject({
        image: "https://cms.pinegen.ai/uploads/alex.png",
        sameAs: ["https://x.com/alexquant"],
        jobTitle: "Lead Quant Writer",
      });
    });

    it("never guesses Organization from author name; emits Organization only when Strapi type is Organization (D8/N31)", async () => {
      const unnamedTypeCompany = normalizeStrapiAuthor({
        slug: "ranga-technologies",
        name: "Ranga Technologies",
        bio: "Engineering company.",
      });
      expect(unnamedTypeCompany?.type).toBeUndefined();

      const explicitOrg = normalizeStrapiAuthor({
        slug: "ranga-technologies",
        name: "Ranga Technologies",
        bio: "Engineering company.",
        type: "Organization",
      });
      expect(explicitOrg?.type).toBe("Organization");

      const platform = getSchemaPlatform(createFakeServices());
      const doc = await platform.buildPageGraph({
        template: "author",
        page: {
          canonicalUrl: "https://www.pinegen.ai/resources/authors/ranga-technologies",
          title: "Ranga Technologies | PineGen AI Resources",
          description: "Engineering company.",
          region: "global",
        },
        author: {
          slug: explicitOrg!.slug,
          type: explicitOrg!.type!,
          name: explicitOrg!.name,
          pageUrl: "https://www.pinegen.ai/resources/authors/ranga-technologies",
        },
      });

      expect(findByType(doc, "ProfilePage")?.mainEntity).toEqual({
        "@id": "https://www.pinegen.ai/resources/authors/ranga-technologies#organization",
      });
      expect(findByType(doc, "Organization")).toEqual({
        "@type": "Organization",
        "@id": "https://www.pinegen.ai/resources/authors/ranga-technologies#organization",
        name: "Ranga Technologies",
        url: "https://www.pinegen.ai/resources/authors/ranga-technologies",
      });
    });

    it("distinguishes Strapi relation authors (linked) from text-only metaauthor names (plain text) and removes fixed ranga-technologies link", () => {
      const strapiAuthors = resolveAuthorsForMeta({
        metaauthors: [{ name: "Alex Quant", slug: "alex-quant" }],
      });
      expect(strapiAuthors).toEqual([
        { name: "Alex Quant", slug: "alex-quant", hasStrapiRecord: true },
      ]);

      const textOnlyAuthors = resolveAuthorsForMeta({
        metaauthor: "Jane Guest, Bob Guest",
      });
      expect(textOnlyAuthors).toEqual([
        { name: "Jane Guest", slug: "jane-guest", hasStrapiRecord: false },
        { name: "Bob Guest", slug: "bob-guest", hasStrapiRecord: false },
      ]);

      const extracted = extractPostAuthors({
        attributes: { metaauthor: "Text Only Writer" },
      });
      expect(extracted[0]?.hasStrapiRecord).toBe(false);

      // AuthorNames.tsx links ONLY hasStrapiRecord === true and has no fixed ranga-technologies link (P8-1)
      const authorNamesSrc = readFileSync(
        resolve(REPO_ROOT, "app/resources/authors/components/AuthorNames.tsx"),
        "utf8",
      );
      expect(authorNamesSrc).toContain("author.hasStrapiRecord === true");
      expect(authorNamesSrc).not.toContain('getAuthorPagePath("ranga-technologies")');

      // authors.ts sitemap loader queries ONLY /api/authors (no fetchAllResourcePosts loop) & no null-author ranga filter
      const authorsLibSrc = readFileSync(
        resolve(REPO_ROOT, "app/resources/authors/lib/authors.ts"),
        "utf8",
      );
      expect(authorsLibSrc).not.toContain("fetchAllResourcePosts");
      expect(authorsLibSrc).not.toContain('options.authorSlug === "ranga-technologies"');
      expect(authorsLibSrc).not.toContain("DEFAULT_AUTHOR_NAME }");

      // Sitemap includes Strapi authors via fetchAllAuthorsForSiteMap (D15)
      const sitemapSrc = readFileSync(
        resolve(REPO_ROOT, "app/lib/sitemap/getSitemapEntries.ts"),
        "utf8",
      );
      expect(sitemapSrc).toContain("fetchAllAuthorsForSiteMap");
      expect(sitemapSrc).toContain("getAuthorPagePath");
    });
  });

  describe("Coverage Test 1 for Phase 8 routes, not-found pages, and docs", () => {
    const PHASE_8_TEMPLATES = new Set(["collection", "article", "author"]);
    const phase8Routes = ROUTE_TEMPLATE_ASSIGNMENTS.filter((entry) =>
      PHASE_8_TEMPLATES.has(entry.template),
    );

    it("covers all 5 Phase 8 route files (2 collection + 2 article + 1 author)", () => {
      expect(phase8Routes).toHaveLength(5);
      expect(phase8Routes.filter((r) => r.template === "collection")).toHaveLength(2);
      expect(phase8Routes.filter((r) => r.template === "article")).toHaveLength(2);
      expect(phase8Routes.filter((r) => r.template === "author")).toHaveLength(1);

      for (const route of phase8Routes) {
        const abs = resolve(REPO_ROOT, route.routeFile);
        expect(existsSync(abs)).toBe(true);
        const src = readFileSync(abs, "utf8");
        expect(src).not.toContain('"use client"');
        expect(src).toContain("<PageSchema");
        expect(src).not.toContain("extractHowToSteps");
        expect(src).not.toContain("buildArticleAeoGraph");
        expect(src).not.toContain("buildInlineFaqAeoGraph");
        expect(src).not.toContain("buildAuthorPageJsonLd");
        expect(src).not.toContain("generateCollectionSchema");

        if (route.routeFile === "app/resources/page.tsx") {
          expect(src).toContain('template: "collection"');
        } else if (route.routeFile === "app/resources/[slug]/page.tsx") {
          expect(src).toContain('template: "collection"');
          expect(src).toContain('template: "article"');
          expect(src).toContain('variant: "blogPost"');
        } else if (route.routeFile === "app/resources/[slug]/[postSlug]/page.tsx") {
          expect(src).toContain('template: "article"');
          expect(src).toContain('variant: "blogPost"');
        } else if (route.routeFile === "app/learn-in-depth/[slug]/page.tsx") {
          expect(src).toContain('template: "article"');
          expect(src).toContain('variant: "guide"');
          expect(src).toContain("robots: section.contentReady");
        } else if (route.routeFile === "app/resources/authors/[slug]/page.tsx") {
          expect(src).toContain('template: "author"');
        }
      }
    });

    it("removes layout CollectionPage (S6/N7), keeps not-found pages schema-free, and includes D8 Strapi fields doc", () => {
      const resourcesLayoutSrc = readFileSync(
        resolve(REPO_ROOT, "app/resources/layout.tsx"),
        "utf8",
      );
      expect(resourcesLayoutSrc).not.toContain("buildCollectionPageAeoGraph");
      expect(resourcesLayoutSrc).not.toContain("AeoJsonLd");
      expect(resourcesLayoutSrc).not.toContain("PageSchema");

      for (const notFoundPath of [
        "app/resources/[slug]/not-found.tsx",
        "app/resources/authors/[slug]/not-found.tsx",
      ]) {
        const src = readFileSync(resolve(REPO_ROOT, notFoundPath), "utf8");
        expect(src).not.toContain("application/ld+json");
        expect(src).not.toContain("PageSchema");
        expect(src).not.toContain("AeoJsonLd");
      }

      const strapiDocPath = resolve(
        REPO_ROOT,
        "docs/schema-platform/strapi-author-fields.md",
      );
      expect(existsSync(strapiDocPath)).toBe(true);
      const docContent = readFileSync(strapiDocPath, "utf8");
      expect(docContent).toContain("image");
      expect(docContent).toContain("sameAs");
      expect(docContent).toContain("jobTitle");
      expect(docContent).toContain("type");
      expect(docContent).toContain("Organization");
    });
  });
});
