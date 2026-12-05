/** @jest-environment node */
/**
 * Behavioral template rules tests (spec: A6.4 · A6.6 · A8 · A9 · D3 · D5 · N19 · R1 · R2 · R3).
 */
import type { PricingCurrencyContext } from "@/app/components/pricing/pricingCurrencyContext";
import type { JsonLd, JsonLdDocument, PageSchemaInput } from "@/lib/schema";
import { getSchemaPlatform } from "@/lib/schema";
import {
  DEFAULT_FAKE_LIVE_PRICING,
  createFakeServices,
} from "@/lib/schema/testing/createFakeServices";

const LIVE_USD_CTX: PricingCurrencyContext = {
  currency: "USD",
  currencySymbol: "$",
  exchangeRate: 1,
  disclaimer: "",
  rateSource: "live",
};

const AR_AED_CTX: PricingCurrencyContext = {
  currency: "AED",
  currencySymbol: "AED",
  exchangeRate: 3.6725,
  disclaimer: "الأسعار معروضة بالدرهم الإماراتي (AED). تتم الفوترة بالدولار الأمريكي (USD)",
  rateSource: "peg",
};

function getPageNode(doc: JsonLdDocument | null): JsonLd {
  const pageNode = doc?.["@graph"].find((node) =>
    String(node["@id"] ?? "").endsWith("#webpage"),
  );
  expect(pageNode).toBeDefined();
  return pageNode as JsonLd;
}

describe("Template behavior and spec boundary rules", () => {
  it("sets WebPage.about only on Home, About, Contact (#organization) and Features (#softwareapplication) (R2)", async () => {
    const services = createFakeServices();
    const platform = getSchemaPlatform(services);
    const plans = await services.planCatalog.getAvailablePlans("global");

    const samples: Array<{
      name: string;
      input: PageSchemaInput;
      expectedAbout: string | undefined;
    }> = [
      {
        name: "home",
        input: {
          template: "home",
          page: { canonicalUrl: "https://www.pinegen.ai/", title: "Home", description: "Desc", region: "global" },
          currencyContext: LIVE_USD_CTX,
          pricing: DEFAULT_FAKE_LIVE_PRICING,
          plans,
          featureList: ["Feature 1"],
        },
        expectedAbout: "https://www.pinegen.ai/#organization",
      },
      {
        name: "about",
        input: {
          template: "about",
          page: { canonicalUrl: "https://www.pinegen.ai/about-us", title: "About", description: "Desc", region: "global" },
        },
        expectedAbout: "https://www.pinegen.ai/#organization",
      },
      {
        name: "contact",
        input: {
          template: "contact",
          page: { canonicalUrl: "https://www.pinegen.ai/help-center/contact-us", title: "Contact", description: "Desc", region: "global" },
        },
        expectedAbout: "https://www.pinegen.ai/#organization",
      },
      {
        name: "features",
        input: {
          template: "features",
          page: { canonicalUrl: "https://www.pinegen.ai/features", title: "Features", description: "Desc", region: "global" },
          sections: [{ id: "s1", title: "S1" }],
        },
        expectedAbout: "https://www.pinegen.ai/#softwareapplication",
      },
      {
        name: "pricing",
        input: {
          template: "pricing",
          page: { canonicalUrl: "https://www.pinegen.ai/pricing", title: "Pricing", description: "Desc", region: "global" },
          currencyContext: LIVE_USD_CTX,
          pricing: DEFAULT_FAKE_LIVE_PRICING,
          plans,
          featureList: ["Feature 1"],
        },
        expectedAbout: undefined,
      },
      {
        name: "userManual",
        input: {
          template: "userManual",
          page: { canonicalUrl: "https://www.pinegen.ai/help-center/user-manual", title: "Manual", description: "Desc", region: "global" },
          headline: "User Manual",
        },
        expectedAbout: undefined,
      },
      {
        name: "info",
        input: {
          template: "info",
          page: { canonicalUrl: "https://www.pinegen.ai/privacy", title: "Privacy", description: "Desc", region: "global" },
        },
        expectedAbout: undefined,
      },
      {
        name: "collection",
        input: {
          template: "collection",
          page: { canonicalUrl: "https://www.pinegen.ai/resources", title: "Resources", description: "Desc", region: "global" },
          posts: [],
        },
        expectedAbout: undefined,
      },
      {
        name: "article",
        input: {
          template: "article",
          variant: "blogPost",
          page: { canonicalUrl: "https://www.pinegen.ai/resources/blogs/p1", title: "Post", description: "Desc", region: "global" },
          headline: "Post Title",
          datePublished: "2026-10-01",
          author: { kind: "name", name: "Alex Analyst" },
        },
        expectedAbout: undefined,
      },
      {
        name: "author",
        input: {
          template: "author",
          page: { canonicalUrl: "https://www.pinegen.ai/resources/authors/alex", title: "Alex", description: "Desc", region: "global" },
          author: { type: "Person", name: "Alex Analyst" },
        },
        expectedAbout: undefined,
      },
    ];

    for (const sample of samples) {
      const doc = await platform.buildPageGraph(sample.input);
      const pageNode = getPageNode(doc);
      if (sample.expectedAbout) {
        expect(pageNode.about).toEqual({ "@id": sample.expectedAbout });
      } else {
        expect(pageNode.about).toBeUndefined();
      }
    }
  });

  it("applies D3 FAQ ownership rule: unowned regional copies omit FAQPage and FAQ hub prints plain WebPage", async () => {
    const services = createFakeServices();
    const platform = getSchemaPlatform(services);
    const plans = await services.planCatalog.getAvailablePlans("global");

    const unownedFaq = {
      set: "hub" as const,
      servedLocale: "en",
      ownsFaq: false,
      items: [{ question: "English repeat?", answer: "Repeated English answer." }],
    };

    const ukFaqHub = await platform.buildPageGraph({
      template: "faqHub",
      page: {
        canonicalUrl: "https://www.pinegen.ai/uk/frequently-asked-questions",
        title: "FAQ UK",
        description: "Frequently asked questions.",
        region: "uk",
      },
      faq: unownedFaq,
    });

    const ukTypes = ukFaqHub?.["@graph"].map((node) => node["@type"]);
    expect(ukTypes).toEqual(["WebPage", "BreadcrumbList"]);
    expect(getPageNode(ukFaqHub).mainEntity).toBeUndefined();

    const ukPricing = await platform.buildPageGraph({
      template: "pricing",
      page: {
        canonicalUrl: "https://www.pinegen.ai/uk/pricing",
        title: "Pricing UK",
        description: "Pricing UK.",
        region: "uk",
      },
      currencyContext: LIVE_USD_CTX,
      pricing: DEFAULT_FAKE_LIVE_PRICING,
      plans,
      featureList: ["F1"],
      faq: { ...unownedFaq, set: "pricing" },
    });

    expect(ukPricing?.["@graph"].map((node) => node["@type"])).toEqual([
      "WebPage",
      "BreadcrumbList",
      "SoftwareApplication",
    ]);
    expect(getPageNode(ukPricing).hasPart).toBeUndefined();
  });

  it("handles offers: live only on home/pricing, fallback pricing omits offers, missing rate falls back to USD, and /ar Offer url is /ar", async () => {
    const services = createFakeServices();
    const platform = getSchemaPlatform(services);
    const plans = await services.planCatalog.getAvailablePlans("global");

    // 1. Features never prints offers
    const featuresDoc = await platform.buildPageGraph({
      template: "features",
      page: {
        canonicalUrl: "https://www.pinegen.ai/features",
        title: "Features",
        description: "Desc",
        region: "global",
      },
      sections: [{ id: "f1", title: "F1" }],
    });
    const featuresProduct = featuresDoc?.["@graph"].find(
      (node) => node["@type"] === "SoftwareApplication",
    );
    expect(featuresProduct?.offers).toBeUndefined();

    // 2. Pricing with fallback pricing source omits offers cleanly
    const fallbackDoc = await platform.buildPageGraph({
      template: "pricing",
      page: {
        canonicalUrl: "https://www.pinegen.ai/pricing",
        title: "Pricing",
        description: "Desc",
        region: "global",
      },
      currencyContext: LIVE_USD_CTX,
      pricing: { ...DEFAULT_FAKE_LIVE_PRICING, source: "fallback" },
      plans,
      featureList: ["F1"],
    });
    const fallbackProduct = fallbackDoc?.["@graph"].find(
      (node) => node["@type"] === "SoftwareApplication",
    );
    expect(fallbackProduct).toBeDefined();
    expect(fallbackProduct?.offers).toBeUndefined();

    // 3. Pricing with missing exchange rate (currencyContext: null) emits USD offers
    const missingRateDoc = await platform.buildPageGraph({
      template: "pricing",
      page: {
        canonicalUrl: "https://www.pinegen.ai/uk/pricing",
        title: "Pricing UK",
        description: "Desc",
        region: "uk",
      },
      currencyContext: null,
      pricing: DEFAULT_FAKE_LIVE_PRICING,
      plans,
      featureList: ["F1"],
    });
    const missingRateOffers = missingRateDoc?.["@graph"].find(
      (node) => node["@type"] === "SoftwareApplication",
    )?.offers as JsonLd;
    expect(missingRateOffers.priceCurrency).toBe("USD");

    services.logger.clear();
    // 4. /ar Home uses /ar as Offer.url (there is no /ar/pricing route)
    const arHomeDoc = await platform.buildPageGraph({
      template: "home",
      page: {
        canonicalUrl: "https://www.pinegen.ai/ar",
        title: "PineGen AI AR",
        description: "Desc",
        region: "ar",
        servedLocale: "ar",
      },
      currencyContext: AR_AED_CTX,
      pricing: DEFAULT_FAKE_LIVE_PRICING,
      plans,
      featureList: ["F1"],
    });
    expect(services.logger.entries).toEqual([]);
    const arOffers = (
      arHomeDoc?.["@graph"].find((node) => node["@type"] === "SoftwareApplication")?.offers as JsonLd
    )?.offers as JsonLd[];
    expect(arOffers[0].url).toBe("https://www.pinegen.ai/ar");
    expect(arOffers[1].priceCurrency).toBe("AED");
    expect(arOffers[1].price).toBe("145");
    expect(getPageNode(arHomeDoc).inLanguage).toBe("ar");
  });

  it("resolves regional breadcrumb start URL and language tags consistently (A9 · D5)", async () => {
    const platform = getSchemaPlatform(createFakeServices());

    const frManual = await platform.buildPageGraph({
      template: "userManual",
      page: {
        canonicalUrl: "https://www.pinegen.ai/fr/user-manual",
        title: "Manuel PineGen AI",
        description: "Guide complet.",
        region: "fr",
        servedLocale: "fr",
      },
      headline: "Manuel PineGen AI",
      breadcrumbLabel: "Manuel PineGen AI",
    });

    expect(getPageNode(frManual).inLanguage).toBe("fr-FR");
    expect(
      frManual?.["@graph"].find((node) => node["@type"] === "TechArticle")?.inLanguage,
    ).toBe("fr-FR");
    expect(
      frManual?.["@graph"].find((node) => node["@type"] === "BreadcrumbList")?.itemListElement,
    ).toEqual([
      { "@type": "ListItem", position: 1, name: "Accueil", item: "https://www.pinegen.ai/fr" },
      {
        "@type": "ListItem",
        position: 2,
        name: "Manuel PineGen AI",
        item: "https://www.pinegen.ai/fr/user-manual",
      },
    ]);

    // /tr manual still serves English body (E1)
    const trManual = await platform.buildPageGraph({
      template: "userManual",
      page: {
        canonicalUrl: "https://www.pinegen.ai/tr/user-manual",
        title: "PineGen AI User Manual",
        description: "English manual body.",
        region: "tr",
        servedLocale: "en",
      },
      headline: "PineGen AI User Manual",
    });
    expect(getPageNode(trManual).inLanguage).toBe("en");

    // /resources with empty post list still prints CollectionPage + BreadcrumbList safely without ItemList
    const emptyResources = await platform.buildPageGraph({
      template: "collection",
      page: {
        canonicalUrl: "https://www.pinegen.ai/resources",
        title: "Resources",
        description: "Desc",
        region: "global",
      },
      posts: [],
    });
    expect(emptyResources?.["@graph"].map((node) => node["@type"])).toEqual([
      "CollectionPage",
      "BreadcrumbList",
    ]);
    expect(getPageNode(emptyResources).mainEntity).toBeUndefined();
  });
});
