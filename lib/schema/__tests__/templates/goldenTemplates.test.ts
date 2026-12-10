/** @jest-environment node */
/**
 * Golden graph tests covering the root site graph, the three spec JSON-LD examples (`/uk/pricing`,
 * `/features`, `/help-center/user-manual`), and one golden test per remaining template & variant
 * (spec: A6.4 · A6.6 · A7 · A8 · D2 · D3 · D6 · D10 · D14 · Phase 4).
 */
import type { PricingCurrencyContext } from "@/app/components/pricing/pricingCurrencyContext";
import type { JsonLd, JsonLdDocument } from "@/lib/schema";
import { getSchemaPlatform } from "@/lib/schema";
import {
  DEFAULT_FAKE_LIVE_PRICING,
  createFakeServices,
} from "@/lib/schema/testing/createFakeServices";

function nodesOf(doc: JsonLdDocument | null): JsonLd[] {
  expect(doc).not.toBeNull();
  expect(doc?.["@context"]).toBe("https://schema.org");
  return doc?.["@graph"] ?? [];
}

function findNodeByType(doc: JsonLdDocument | null, type: string): JsonLd {
  const found = nodesOf(doc).find((node) => node["@type"] === type);
  expect(found).toBeDefined();
  return found as JsonLd;
}

const UK_GBP_CURRENCY_CONTEXT: PricingCurrencyContext = {
  currency: "GBP",
  currencySymbol: "£",
  exchangeRate: 0.76038,
  disclaimer: "Prices shown in GBP. Billed in USD",
  rateSource: "live",
};

const GLOBAL_USD_CURRENCY_CONTEXT: PricingCurrencyContext = {
  currency: "USD",
  currencySymbol: "$",
  exchangeRate: 1,
  disclaimer: "",
  rateSource: "live",
};

const FEATURES_TEN_SECTIONS = [
  { id: "instant-code-generation", title: "Instant Code Generation" },
  {
    id: "real-time-code-compilation-and-validation",
    title: "Real-Time Code Compilation and Validation",
  },
  { id: "iterative-refinement", title: "Iterative Refinement / Code Refactoring" },
  { id: "chat-continuation-memory", title: "Chat Continuation Memory" },
  { id: "thread-management", title: "Thread Management" },
  { id: "live-preview-chart", title: "Live Preview Chart" },
  { id: "backtesting-summary", title: "Backtesting Summary" },
  { id: "indicator-and-strategy-support", title: "Indicator and Strategy Support" },
  { id: "syntax-error-autofix", title: "Automatic Error Detection and Fixes" },
  { id: "pine-script-v5-and-v6", title: "Pine Script v5 and v6 Support" },
] as const;

describe("Golden @graph outputs for root layout and all templates", () => {
  it("prints the root site graph with Organization and WebSite only", () => {
    const services = createFakeServices();
    const doc = getSchemaPlatform(services).buildSiteGraph();
    const graph = nodesOf(doc);

    expect(graph).toHaveLength(2);
    expect(findNodeByType(doc, "Organization")).toEqual({
      "@type": "Organization",
      "@id": "https://www.pinegen.ai/#organization",
      name: "PineGen AI",
      url: "https://www.pinegen.ai/",
      logo: {
        "@type": "ImageObject",
        url: "https://www.pinegen.ai/logo-icon.png",
        width: 1014,
        height: 1014,
      },
      description:
        "PineGen AI makes an AI tool that turns plain-English trading ideas into Pine Script v6 code for TradingView. It is a product of Ranga Technologies (Pvt) Ltd.",
      email: "info@pinegen.ai",
      sameAs: [
        "https://www.youtube.com/@pinegenai",
        "https://t.me/PineGenAI",
        "https://www.instagram.com/pinegenai",
        "https://x.com/PineGenAI",
        "https://www.facebook.com/PineGenAi/",
        "https://www.tiktok.com/@pinegenai",
        "https://www.linkedin.com/showcase/pinegen-ai",
      ],
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "customer support",
        email: "info@pinegen.ai",
        availableLanguage: "en",
        url: "https://www.pinegen.ai/help-center/contact-us",
      },
      parentOrganization: {
        "@type": "Organization",
        name: "Ranga Technologies (Pvt) Ltd",
        sameAs: "https://www.linkedin.com/company/rangatechnologies",
      },
    });

    expect(findNodeByType(doc, "WebSite")).toEqual({
      "@type": "WebSite",
      "@id": "https://www.pinegen.ai/#website",
      name: "PineGen AI",
      url: "https://www.pinegen.ai/",
      publisher: { "@id": "https://www.pinegen.ai/#organization" },
      inLanguage: "en",
    });
  });

  it("matches the /uk/pricing golden graph (GBP 0.76038, Pro 30/285, fake Business 120/1200, yearly specs, owned FAQ)", async () => {
    const services = createFakeServices({
      rates: {
        GBP: { currency: "GBP", rate: 0.76038, source: "live", rateDate: "2026-11-18" },
      },
    });
    const platform = getSchemaPlatform(services);

    const doc = await platform.buildPageGraph({
      template: "pricing",
      page: {
        canonicalUrl: "https://www.pinegen.ai/uk/pricing",
        title: "PineGen AI Pricing (UK)",
        description: "Transparent Pine Script generator plans in GBP.",
        region: "uk",
      },
      currencyContext: UK_GBP_CURRENCY_CONTEXT,
      pricing: DEFAULT_FAKE_LIVE_PRICING,
      plans: await services.planCatalog.getAvailablePlans("global"),
      featureList: ["Instant Code Generation", "Live Preview Chart"],
      faq: {
        set: "pricing",
        servedLocale: "uk",
        ownsFaq: true,
        items: [{ question: "Can I cancel anytime?", answer: "<p>Yes, anytime.</p>" }],
      },
    });

    const graph = nodesOf(doc);
    expect(graph.map((node) => node["@type"])).toEqual([
      "WebPage",
      "BreadcrumbList",
      "SoftwareApplication",
      "FAQPage",
    ]);

    expect(findNodeByType(doc, "WebPage")).toEqual({
      "@type": "WebPage",
      "@id": "https://www.pinegen.ai/uk/pricing#webpage",
      url: "https://www.pinegen.ai/uk/pricing",
      name: "PineGen AI Pricing (UK)",
      description: "Transparent Pine Script generator plans in GBP.",
      inLanguage: "en-GB",
      isPartOf: { "@id": "https://www.pinegen.ai/#website" },
      breadcrumb: { "@id": "https://www.pinegen.ai/uk/pricing#breadcrumb" },
      primaryImageOfPage: {
        "@type": "ImageObject",
        url: "https://www.pinegen.ai/og.png?v=20250330",
        width: 1200,
        height: 630,
      },
      mainEntity: { "@id": "https://www.pinegen.ai/#softwareapplication" },
      hasPart: { "@id": "https://www.pinegen.ai/uk/pricing#faq" },
    });

    expect(findNodeByType(doc, "BreadcrumbList")).toEqual({
      "@type": "BreadcrumbList",
      "@id": "https://www.pinegen.ai/uk/pricing#breadcrumb",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Home",
          item: "https://www.pinegen.ai/uk",
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "Pricing",
          item: "https://www.pinegen.ai/uk/pricing",
        },
      ],
    });

    const product = findNodeByType(doc, "SoftwareApplication");
    expect(product["@id"]).toBe("https://www.pinegen.ai/#softwareapplication");
    expect(product.offers).toEqual({
      "@type": "AggregateOffer",
      "@id": "https://www.pinegen.ai/uk/pricing#offers",
      priceCurrency: "GBP",
      lowPrice: "0",
      highPrice: "91",
      offerCount: 3,
      description: "Prices shown in GBP. Billed in USD",
      offers: [
        {
          "@type": "Offer",
          name: "Basic",
          price: "0",
          priceCurrency: "GBP",
          url: "https://www.pinegen.ai/uk/pricing",
        },
        {
          "@type": "Offer",
          name: "Pro",
          price: "30",
          priceCurrency: "GBP",
          url: "https://www.pinegen.ai/uk/pricing",
          priceSpecification: [
            {
              "@type": "UnitPriceSpecification",
              price: "30",
              priceCurrency: "GBP",
              billingDuration: "P1M",
              unitCode: "MON",
            },
            {
              "@type": "UnitPriceSpecification",
              price: "285",
              priceCurrency: "GBP",
              billingDuration: "P1Y",
              unitCode: "ANN",
            },
          ],
        },
        {
          "@type": "Offer",
          name: "Business",
          price: "91",
          priceCurrency: "GBP",
          url: "https://www.pinegen.ai/uk/pricing",
          priceSpecification: [
            {
              "@type": "UnitPriceSpecification",
              price: "91",
              priceCurrency: "GBP",
              billingDuration: "P1M",
              unitCode: "MON",
            },
            {
              "@type": "UnitPriceSpecification",
              price: "910",
              priceCurrency: "GBP",
              billingDuration: "P1Y",
              unitCode: "ANN",
            },
          ],
        },
      ],
    });

    expect(findNodeByType(doc, "FAQPage")).toEqual({
      "@type": "FAQPage",
      "@id": "https://www.pinegen.ai/uk/pricing#faq",
      isPartOf: { "@id": "https://www.pinegen.ai/uk/pricing#webpage" },
      inLanguage: "en-GB",
      mainEntity: [
        {
          "@type": "Question",
          "@id": "https://www.pinegen.ai/uk/pricing#faq-question-f7bc4398",
          name: "Can I cancel anytime?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes, anytime.",
          },
        },
      ],
    });
  });

  it("matches the /features golden graph (10 sections, ItemList mainEntity, SoftwareApplication without offers)", async () => {
    const doc = await getSchemaPlatform(createFakeServices()).buildPageGraph({
      template: "features",
      page: {
        canonicalUrl: "https://www.pinegen.ai/features",
        title: "PineGen AI Features",
        description: "Explore all TradingView Pine Script AI generator capabilities.",
        region: "global",
      },
      heading: "Pine Script Generator Features for TradingView Strategies",
      sections: FEATURES_TEN_SECTIONS,
    });

    expect(nodesOf(doc).map((node) => node["@type"])).toEqual([
      "WebPage",
      "BreadcrumbList",
      "ItemList",
      "SoftwareApplication",
    ]);

    expect(findNodeByType(doc, "WebPage")).toMatchObject({
      "@id": "https://www.pinegen.ai/features#webpage",
      url: "https://www.pinegen.ai/features",
      about: { "@id": "https://www.pinegen.ai/#softwareapplication" },
      mainEntity: { "@id": "https://www.pinegen.ai/features#features-list" },
      breadcrumb: { "@id": "https://www.pinegen.ai/features#breadcrumb" },
    });

    const itemList = findNodeByType(doc, "ItemList");
    expect(itemList).toMatchObject({
      "@id": "https://www.pinegen.ai/features#features-list",
      name: "Pine Script Generator Features for TradingView Strategies",
      numberOfItems: 10,
    });
    const listItems = itemList.itemListElement as JsonLd[];
    expect(listItems).toHaveLength(10);
    expect(listItems[0]).toEqual({
      "@type": "ListItem",
      position: 1,
      name: "Instant Code Generation",
      url: "https://www.pinegen.ai/features#instant-code-generation",
    });

    const product = findNodeByType(doc, "SoftwareApplication");
    expect(product.offers).toBeUndefined();
    expect(product.featureList).toHaveLength(10);
  });

  it("matches the /help-center/user-manual golden graph (TechArticle without /help-center crumb)", async () => {
    const doc = await getSchemaPlatform(createFakeServices()).buildPageGraph({
      template: "userManual",
      page: {
        canonicalUrl: "https://www.pinegen.ai/help-center/user-manual",
        title: "PineGen AI User Manual",
        description: "Complete guide to using PineGen AI.",
        region: "global",
        dateModified: "2026-10-15",
      },
      headline: "PineGen AI User Manual",
    });

    expect(nodesOf(doc).map((node) => node["@type"])).toEqual([
      "WebPage",
      "BreadcrumbList",
      "TechArticle",
    ]);

    expect(findNodeByType(doc, "WebPage")).toMatchObject({
      "@id": "https://www.pinegen.ai/help-center/user-manual#webpage",
      mainEntity: { "@id": "https://www.pinegen.ai/help-center/user-manual#manual" },
      breadcrumb: { "@id": "https://www.pinegen.ai/help-center/user-manual#breadcrumb" },
    });

    expect(findNodeByType(doc, "BreadcrumbList")).toEqual({
      "@type": "BreadcrumbList",
      "@id": "https://www.pinegen.ai/help-center/user-manual#breadcrumb",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://www.pinegen.ai/" },
        {
          "@type": "ListItem",
          position: 2,
          name: "User Manual",
          item: "https://www.pinegen.ai/help-center/user-manual",
        },
      ],
    });

    expect(findNodeByType(doc, "TechArticle")).toEqual({
      "@type": "TechArticle",
      "@id": "https://www.pinegen.ai/help-center/user-manual#manual",
      headline: "PineGen AI User Manual",
      description: "Complete guide to using PineGen AI.",
      image: "https://www.pinegen.ai/og.png?v=20250330",
      about: { "@id": "https://www.pinegen.ai/#softwareapplication" },
      author: { "@id": "https://www.pinegen.ai/#organization" },
      publisher: { "@id": "https://www.pinegen.ai/#organization" },
      dateModified: "2026-10-15",
      inLanguage: "en",
      mainEntityOfPage: { "@id": "https://www.pinegen.ai/help-center/user-manual#webpage" },
    });
  });

  it("prints a valid golden graph for Home (/)", async () => {
    const services = createFakeServices();
    const doc = await getSchemaPlatform(services).buildPageGraph({
      template: "home",
      page: {
        canonicalUrl: "https://www.pinegen.ai/",
        title: "PineGen AI — TradingView Pine Script Generator",
        description: "Generate TradingView Pine Script strategies quickly.",
        region: "global",
      },
      currencyContext: GLOBAL_USD_CURRENCY_CONTEXT,
      pricing: DEFAULT_FAKE_LIVE_PRICING,
      plans: await services.planCatalog.getAvailablePlans("global"),
      featureList: ["Instant Code Generation"],
      faq: {
        set: "home",
        servedLocale: "en",
        ownsFaq: true,
        items: [{ question: "What is PineGen AI?", answer: "A Pine Script generator." }],
      },
    });

    expect(nodesOf(doc).map((node) => node["@type"])).toEqual([
      "WebPage",
      "SoftwareApplication",
      "FAQPage",
    ]);
    const webPage = findNodeByType(doc, "WebPage");
    expect(webPage.breadcrumb).toBeUndefined();
    expect(webPage.about).toEqual({ "@id": "https://www.pinegen.ai/#organization" });
    expect(webPage.mainEntity).toEqual({ "@id": "https://www.pinegen.ai/#softwareapplication" });
    expect(webPage.hasPart).toEqual({ "@id": "https://www.pinegen.ai/#faq" });
  });

  it("prints a valid golden graph for FAQ hub (owned FAQPage)", async () => {
    const doc = await getSchemaPlatform(createFakeServices()).buildPageGraph({
      template: "faqHub",
      page: {
        canonicalUrl: "https://www.pinegen.ai/help-center/frequently-asked-questions",
        title: "Frequently Asked Questions — PineGen AI",
        description: "Answers about PineGen AI.",
        region: "global",
      },
      faq: {
        set: "hub",
        servedLocale: "en",
        ownsFaq: true,
        items: [{ question: "How does billing work?", answer: "<p>Monthly or yearly.</p>" }],
      },
    });

    expect(nodesOf(doc).map((node) => node["@type"])).toEqual(["FAQPage", "BreadcrumbList"]);
    expect(findNodeByType(doc, "FAQPage")).toMatchObject({
      "@id": "https://www.pinegen.ai/help-center/frequently-asked-questions#webpage",
      mainEntity: [
        {
          "@type": "Question",
          "@id": "https://www.pinegen.ai/help-center/frequently-asked-questions#faq-question-fbe323fb",
          name: "How does billing work?",
          acceptedAnswer: { "@type": "Answer", text: "Monthly or yearly." },
        },
      ],
    });
  });

  it("prints a valid golden graph for Contact", async () => {
    const doc = await getSchemaPlatform(createFakeServices()).buildPageGraph({
      template: "contact",
      page: {
        canonicalUrl: "https://www.pinegen.ai/help-center/contact-us",
        title: "Contact PineGen AI",
        description: "Get in touch with support.",
        region: "global",
      },
      faq: {
        set: "contact",
        servedLocale: "en",
        ownsFaq: true,
        items: [{ question: "What is support turnaround?", answer: "Within 24 hours." }],
      },
    });

    expect(nodesOf(doc).map((node) => node["@type"])).toEqual([
      "ContactPage",
      "BreadcrumbList",
      "FAQPage",
    ]);
    expect(findNodeByType(doc, "ContactPage")).toMatchObject({
      about: { "@id": "https://www.pinegen.ai/#organization" },
      hasPart: { "@id": "https://www.pinegen.ai/help-center/contact-us#faq" },
    });
  });

  it("prints a valid golden graph for About", async () => {
    const doc = await getSchemaPlatform(createFakeServices()).buildPageGraph({
      template: "about",
      page: {
        canonicalUrl: "https://www.pinegen.ai/about-us",
        title: "About PineGen AI",
        description: "The story behind PineGen AI.",
        region: "global",
      },
    });

    expect(nodesOf(doc).map((node) => node["@type"])).toEqual(["AboutPage", "BreadcrumbList"]);
    expect(findNodeByType(doc, "AboutPage")).toMatchObject({
      about: { "@id": "https://www.pinegen.ai/#organization" },
      mainEntity: { "@id": "https://www.pinegen.ai/#organization" },
    });
  });

  it("prints a valid golden graph for Info (/privacy legal dateModified and /earn-credit FAQ)", async () => {
    const platform = getSchemaPlatform(createFakeServices());

    const privacyDoc = await platform.buildPageGraph({
      template: "info",
      page: {
        canonicalUrl: "https://www.pinegen.ai/privacy",
        title: "Privacy Policy — PineGen AI",
        description: "How we protect your data.",
        region: "global",
        dateModified: "2026-02-20",
      },
      breadcrumbLabel: "Privacy Policy",
    });

    expect(nodesOf(privacyDoc).map((node) => node["@type"])).toEqual(["WebPage", "BreadcrumbList"]);
    expect(findNodeByType(privacyDoc, "WebPage").dateModified).toBe("2026-02-20");

    const earnCreditDoc = await platform.buildPageGraph({
      template: "info",
      page: {
        canonicalUrl: "https://www.pinegen.ai/earn-credit",
        title: "Earn Credits — PineGen AI",
        description: "Invite friends to earn credits.",
        region: "global",
      },
      breadcrumbLabel: "Earn Credits",
      faq: {
        set: "referral",
        servedLocale: "en",
        ownsFaq: true,
        items: [{ question: "When are credits awarded?", answer: "After referral signup." }],
      },
    });

    expect(nodesOf(earnCreditDoc).map((node) => node["@type"])).toEqual([
      "WebPage",
      "BreadcrumbList",
      "FAQPage",
    ]);
  });

  it("prints valid golden graphs for Collection (/resources and /resources/{category})", async () => {
    const platform = getSchemaPlatform(createFakeServices());
    const hubDoc = await platform.buildPageGraph({
      template: "collection",
      page: {
        canonicalUrl: "https://www.pinegen.ai/resources",
        title: "Resources — PineGen AI",
        description: "Pine Script articles and tutorials.",
        region: "global",
      },
      posts: [
        {
          title: "EMA Crossover Strategy",
          url: "https://www.pinegen.ai/resources/pine-script-strategies/ema-crossover",
        },
      ],
    });

    expect(nodesOf(hubDoc).map((node) => node["@type"])).toEqual([
      "CollectionPage",
      "BreadcrumbList",
      "ItemList",
    ]);
    expect((findNodeByType(hubDoc, "BreadcrumbList").itemListElement as JsonLd[])).toHaveLength(2);

    const categoryDoc = await platform.buildPageGraph({
      template: "collection",
      page: {
        canonicalUrl: "https://www.pinegen.ai/resources/pine-script-strategies",
        title: "Pine Script Strategies",
        description: "Strategy examples.",
        region: "global",
      },
      categoryName: "Pine Script Strategies",
      posts: [
        {
          title: "EMA Crossover Strategy",
          url: "/resources/pine-script-strategies/ema-crossover",
        },
      ],
    });

    const categoryBreadcrumbs = findNodeByType(categoryDoc, "BreadcrumbList")
      .itemListElement as JsonLd[];
    expect(categoryBreadcrumbs).toHaveLength(3);
    expect(categoryBreadcrumbs[2]).toEqual({
      "@type": "ListItem",
      position: 3,
      name: "Pine Script Strategies",
      item: "https://www.pinegen.ai/resources/pine-script-strategies",
    });
  });

  it("prints valid golden graphs for Article variants (blogPost and guide)", async () => {
    const platform = getSchemaPlatform(createFakeServices());

    const postDoc = await platform.buildPageGraph({
      template: "article",
      variant: "blogPost",
      page: {
        canonicalUrl: "https://www.pinegen.ai/resources/pine-script-strategies/rsi-alerts",
        title: "RSI Alerts Guide | PineGen AI Blog",
        description: "Learn how to build RSI alerts in Pine Script.",
        region: "global",
      },
      headline: "How to Build RSI Alerts in Pine Script v6",
      image: "https://cms.pinegen.ai/uploads/rsi.png",
      datePublished: "2026-09-01",
      dateModified: "2026-09-10",
      author: {
        kind: "person",
        pageUrl: "https://www.pinegen.ai/resources/authors/alex-trader",
        name: "Alex Trader",
      },
      categoryName: "Pine Script Strategies",
      categoryUrl: "https://www.pinegen.ai/resources/pine-script-strategies",
      articleSection: "Pine Script Strategies",
      faq: {
        set: "post",
        servedLocale: "en",
        ownsFaq: true,
        items: [{ question: "Does this work in v6?", answer: "Yes." }],
      },
    });

    expect(nodesOf(postDoc).map((node) => node["@type"])).toEqual([
      "WebPage",
      "BreadcrumbList",
      "BlogPosting",
      "FAQPage",
    ]);
    expect(findNodeByType(postDoc, "BlogPosting")).toMatchObject({
      isPartOf: { "@id": "https://www.pinegen.ai/resources/pine-script-strategies#webpage" },
      author: {
        "@type": "Person",
        "@id": "https://www.pinegen.ai/resources/authors/alex-trader#person",
        name: "Alex Trader",
        url: "https://www.pinegen.ai/resources/authors/alex-trader",
      },
    });
    expect((findNodeByType(postDoc, "BreadcrumbList").itemListElement as JsonLd[])).toHaveLength(4);

    const guideDoc = await platform.buildPageGraph({
      template: "article",
      variant: "guide",
      page: {
        canonicalUrl: "https://www.pinegen.ai/learn-in-depth/pine-script-ai-fundamentals",
        title: "Pine Script AI Fundamentals",
        description: "Foundational deep guide.",
        region: "global",
      },
      headline: "Pine Script AI Fundamentals",
      datePublished: "2026-08-01",
      author: {
        kind: "organization",
        pageUrl: "https://www.pinegen.ai/resources/authors/editorial-desk",
        name: "PineGen Editorial Desk",
      },
    });

    expect(nodesOf(guideDoc).map((node) => node["@type"])).toEqual([
      "WebPage",
      "BreadcrumbList",
      "Article",
    ]);
    expect(findNodeByType(guideDoc, "Article").isPartOf).toEqual({
      "@id": "https://www.pinegen.ai/#website",
    });
    expect((findNodeByType(guideDoc, "BreadcrumbList").itemListElement as JsonLd[])).toHaveLength(2);
  });

  it("prints valid golden graphs for Author (Person and D8 Organization author)", async () => {
    const platform = getSchemaPlatform(createFakeServices());

    const personDoc = await platform.buildPageGraph({
      template: "author",
      page: {
        canonicalUrl: "https://www.pinegen.ai/resources/authors/alex-trader",
        title: "Alex Trader — Author at PineGen AI",
        description: "Quantitative systems author.",
        region: "global",
      },
      author: {
        slug: "alex-trader",
        type: "Person",
        name: "Alex Trader",
        pageUrl: "https://www.pinegen.ai/resources/authors/alex-trader",
        bio: "Quantitative developer and TradingView educator.",
        image: "https://cms.pinegen.ai/uploads/alex.png",
        sameAs: ["https://x.com/alextrader"],
        jobTitle: "Lead Quant Writer",
      },
      posts: [
        {
          title: "RSI Alerts",
          url: "https://www.pinegen.ai/resources/pine-script-strategies/rsi-alerts",
        },
      ],
    });

    expect(nodesOf(personDoc).map((node) => node["@type"])).toEqual([
      "ProfilePage",
      "BreadcrumbList",
      "Person",
      "ItemList",
    ]);
    expect(findNodeByType(personDoc, "Person")).toMatchObject({
      "@id": "https://www.pinegen.ai/resources/authors/alex-trader#person",
      worksFor: { "@id": "https://www.pinegen.ai/#organization" },
      jobTitle: "Lead Quant Writer",
    });

    const orgAuthorDoc = await platform.buildPageGraph({
      template: "author",
      page: {
        canonicalUrl: "https://www.pinegen.ai/resources/authors/pinegen-research-team",
        title: "PineGen Research Team",
        description: "Editorial team profile.",
        region: "global",
      },
      author: {
        slug: "pinegen-research-team",
        type: "Organization",
        name: "PineGen Research Team",
        pageUrl: "https://www.pinegen.ai/resources/authors/pinegen-research-team",
      },
    });

    expect(nodesOf(orgAuthorDoc).map((node) => node["@type"])).toEqual([
      "ProfilePage",
      "BreadcrumbList",
      "Organization",
    ]);
  });
});
