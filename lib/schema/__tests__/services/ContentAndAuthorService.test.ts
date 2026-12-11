/** @jest-environment node */
/**
 * Unit tests for AuthorService, ContentService, createSchemaServices(), and createFakeServices()
 * (spec: A6.5 · D8 · D15 · S7 · S8 · S21 · R3 · N15 · N29 · P0-8).
 */
import type { ResourceBlogPost } from "@/app/lib/resourcePosts";
import { LEARN_IN_DEPTH_SECTIONS } from "@/app/lib/LearnInDepth";
import { createInMemoryLogger } from "@/lib/schema/core/logger";
import { AuthorService } from "@/lib/schema/services/AuthorService";
import { ContentService } from "@/lib/schema/services/ContentService";
import { createSchemaServices } from "@/lib/schema/services/createSchemaServices";
import { createFakeServices } from "@/lib/schema/testing/createFakeServices";

describe("AuthorService (D8 · S21 · N29 · P0-8)", () => {
  it("keeps Strapi D8 fields only when present and never guesses Organization vs Person from the name", async () => {
    const logger = createInMemoryLogger();
    const service = new AuthorService({
      logger,
      strapiBaseUrl: "https://cms.pinegen.ai",
      fetchAuthorBySlugFn: async (_base, slug) => {
        if (slug === "ranga-tech") {
          return {
            slug: "ranga-tech",
            name: "Ranga Technologies",
            type: "Organization",
            bio: "<p>Engineering **team**.</p>",
          };
        }
        if (slug === "pinegen-ai") {
          // Even if a record is named like a company, type defaults to Person unless explicitly set to Organization (D8)
          return {
            slug: "pinegen-ai",
            name: "PineGen Research Lab",
            bio: "Quantitative research.",
            image: { url: "/uploads/researcher.png" },
            sameAs: ["https://x.com/pinegenai", "not-a-valid-url"],
            jobTitle: "Quant Lead",
          };
        }
        return null;
      },
      fetchAllAuthorsForSiteMapFn: async () => [
        { slug: "ranga-tech", name: "Ranga Technologies", type: "Organization" },
        { slug: "pinegen-ai", name: "PineGen Research Lab", jobTitle: "Quant Lead" },
      ],
    });

    const orgAuthor = await service.getBySlug("ranga-tech");
    expect(orgAuthor).toEqual({
      slug: "ranga-tech",
      name: "Ranga Technologies",
      pageUrl: "https://www.pinegen.ai/resources/authors/ranga-tech",
      bio: "Engineering team.",
      type: "Organization",
    });

    const personAuthor = await service.getBySlug("pinegen-ai");
    expect(personAuthor).toEqual({
      slug: "pinegen-ai",
      name: "PineGen Research Lab",
      pageUrl: "https://www.pinegen.ai/resources/authors/pinegen-ai",
      bio: "Quantitative research.",
      type: "Person",
      image: "https://cms.pinegen.ai/uploads/researcher.png",
      sameAs: ["https://x.com/pinegenai"],
      jobTitle: "Quant Lead",
    });

    // Relations map to "person" / "organization", text-only metaauthor maps to "name", missing maps to "none"
    expect(
      await service.resolveForPost({ metaauthors: [{ slug: "ranga-tech", name: "Ranga Technologies" }] }),
    ).toEqual({
      kind: "organization",
      pageUrl: "https://www.pinegen.ai/resources/authors/ranga-tech",
      name: "Ranga Technologies",
    });

    expect(
      await service.resolveForPost({ authors: { data: [{ attributes: { slug: "pinegen-ai", name: "PineGen Research Lab" } }] } }),
    ).toEqual({
      kind: "person",
      pageUrl: "https://www.pinegen.ai/resources/authors/pinegen-ai",
      name: "PineGen Research Lab",
    });

    expect(await service.resolveForPost({ metaauthor: "Jane Doe" })).toEqual({
      kind: "name",
      name: "Jane Doe",
    });

    expect(
      await service.resolveForPost({
        metaauthors: [
          { slug: "ranga-tech", name: "Ranga Technologies" },
          { slug: "pinegen-ai", name: "PineGen Research Lab" },
        ],
      }),
    ).toEqual([
      {
        kind: "organization",
        pageUrl: "https://www.pinegen.ai/resources/authors/ranga-tech",
        name: "Ranga Technologies",
      },
      {
        kind: "person",
        pageUrl: "https://www.pinegen.ai/resources/authors/pinegen-ai",
        name: "PineGen Research Lab",
      },
    ]);

    expect(await service.resolveForPost({})).toEqual({ kind: "none" });

    const slugs = await service.resolveExistingRecordSlugs();
    expect(slugs.has("ranga-tech")).toBe(true);
    expect(slugs.has("pinegen-ai")).toBe(true);
  });
});

describe("ContentService (S7 · S8 · R3 · N15 · E3)", () => {
  it("maps blog posts, guides, and collections without touching live Strapi", async () => {
    const samplePost: ResourceBlogPost = {
      id: 101,
      attributes: {
        title: "<b>How to Backtest EMA Crossovers</b>",
        slug: "how-to-backtest-ema",
        description: "Body fallback description.",
        publishedAt: "2026-10-01T10:00:00.000Z",
        updatedAt: "2026-10-05T12:00:00.000Z",
        category: "Pine Script Strategies",
        desktopView: { data: { attributes: { url: "/uploads/ema-cover.webp" } } },
        metaauthor: "Alex Trader",
        metadescription: "<p>Learn **EMA crossover** testing in Pine Script v6.</p>",
        FAQ: [{ Question: "Which timeframe?", Answer: "Works on *all* timeframes." }],
      } as ResourceBlogPost["attributes"] & Record<string, unknown>,
    };

    const services = createFakeServices({
      posts: [samplePost],
      guidesBySection: {
        [LEARN_IN_DEPTH_SECTIONS[0].id]: {
          id: 1,
          attributes: {
            title: "Pine Script v6 Fundamentals",
            metadescription: "Complete **guide** to Pine Script basics.",
            desktopView: { data: { attributes: { url: "/uploads/fundamentals.webp" } } },
            publishedAt: "2026-09-01T00:00:00.000Z",
            updatedAt: "2026-09-15T00:00:00.000Z",
          },
        },
      },
    });

    const posts = await services.content.listPosts();
    expect(posts).toHaveLength(1);

    const collectionItems = services.content.filterCollectionPosts({
      posts,
      categoryIdOrTitle: "pine-script-strategies",
      limit: 5,
    });
    expect(collectionItems).toEqual([
      {
        title: "How to Backtest EMA Crossovers",
        url: "https://www.pinegen.ai/resources/pine-script-strategies/how-to-backtest-ema",
      },
    ]);

    const blogArticle = await services.content.toBlogPostContent(samplePost);
    expect(blogArticle).toEqual({
      variant: "blogPost",
      headline: "How to Backtest EMA Crossovers",
      description: "Learn EMA crossover testing in Pine Script v6.",
      image: "https://cms.example.test/uploads/ema-cover.webp",
      datePublished: "2026-10-01T10:00:00.000Z",
      dateModified: "2026-10-05T12:00:00.000Z",
      author: { kind: "name", name: "Alex Trader" },
      categoryId: "pine-script-strategies",
      categoryPageUrl: "https://www.pinegen.ai/resources/pine-script-strategies",
      articleSection: "Pine Script Strategies",
      faqItems: [
        {
          question: "Which timeframe?",
          answer: "Works on all timeframes.",
          rawAnswer: "Works on *all* timeframes.",
        },
      ],
    });

    const guide = await services.content.getGuideBySection(LEARN_IN_DEPTH_SECTIONS[0].id);
    expect(guide.article).toEqual({
      variant: "guide",
      headline: "Pine Script v6 Fundamentals",
      description: "Complete guide to Pine Script basics.",
      image: "https://cms.example.test/uploads/fundamentals.webp",
      datePublished: "2026-09-01T00:00:00.000Z",
      dateModified: "2026-09-15T00:00:00.000Z",
      author: { kind: "none" },
    });
  });

  it("constructs both createSchemaServices() and createFakeServices() cleanly without network calls", async () => {
    const real = createSchemaServices({
      logger: createInMemoryLogger(),
    });
    expect(real.ids.organization()).toBe("https://www.pinegen.ai/#organization");
    expect(real.language.contentLanguage("uk", "pricing")).toBe("en-GB");
    expect(real.canonicalUrl.build("uk", "/pricing")).toBe("https://www.pinegen.ai/uk/pricing");
    expect(real.image.logo().url).toBe("https://www.pinegen.ai/logo-icon.png");

    const fake = createFakeServices();
    const ukContext = await fake.currencyContext.forRegion("uk");
    expect(ukContext?.currency).toBe("GBP");
    expect(ukContext?.exchangeRate).toBe(0.76038);
    expect(await fake.pricingData.getPricing()).toMatchObject({ source: "live" });
    expect(new ContentService()).toBeDefined();
  });
});
