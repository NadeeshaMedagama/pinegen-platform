/** @jest-environment node */
/**
 * Phase 6 verification tests for Home (16), Pricing (15), and Features (15) — 46 routes total —
 * plus Appendix B dead-schema cleanup and E4 features og:image
 * (spec: A6.7 · A8 · A10 · D2 · D3 · D6 · D10 · D14 · E4 · S4 · S13 · S26 · Phase 6).
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ogImagePath } from "@/app/lib/ogImage";
import { regions, type RegionCode } from "@/config/regions";
import { buildFeaturesMetadata } from "@/lib/cms/build-features-metadata";
import { resolveFeaturesPageH1 } from "@/lib/cms/page-headings";
import { seedFeaturesDefaults } from "@/lib/cms/seed-features-defaults";
import { calculateCardPriceForPlan } from "@/lib/pricing/cardPrices";
import { getSchemaPlatform, type JsonLd, type JsonLdDocument } from "@/lib/schema";
import { ROUTE_TEMPLATE_ASSIGNMENTS } from "@/lib/schema/spec/routeTemplates";
import {
  DEFAULT_FAKE_LIVE_PRICING,
  createFakeServices,
} from "@/lib/schema/testing/createFakeServices";
import type { ResolvedExchangeRate } from "@/lib/schema/services/interfaces";

const FIXED_RATES: Readonly<Record<string, ResolvedExchangeRate>> = {
  GBP: { currency: "GBP", rate: 0.76038, source: "live", rateDate: "2026-11-18" },
  AUD: { currency: "AUD", rate: 1.5398, source: "live", rateDate: "2026-11-18" },
  SGD: { currency: "SGD", rate: 1.3046, source: "live", rateDate: "2026-11-18" },
  AED: { currency: "AED", rate: 3.6725, source: "peg" },
  TRY: { currency: "TRY", rate: 50.413, source: "live", rateDate: "2026-11-18" },
  CAD: { currency: "CAD", rate: 1.4045, source: "live", rateDate: "2026-11-18" },
  SAR: { currency: "SAR", rate: 3.75, source: "peg" },
  ZAR: { currency: "ZAR", rate: 18.14, source: "live", rateDate: "2026-11-18" },
  PHP: { currency: "PHP", rate: 58.91, source: "live", rateDate: "2026-11-18" },
  THB: { currency: "THB", rate: 34.72, source: "live", rateDate: "2026-11-18" },
  PLN: { currency: "PLN", rate: 4.08, source: "live", rateDate: "2026-11-18" },
  EUR: { currency: "EUR", rate: 0.9465, source: "live", rateDate: "2026-11-18" },
};

const ALL_16_REGIONS: readonly RegionCode[] = [
  "global",
  "us",
  "uk",
  "au",
  "sg",
  "ar",
  "tr",
  "ca",
  "sa",
  "ae",
  "za",
  "ph",
  "th",
  "pl",
  "nl",
  "fr",
];

const ALL_15_NON_AR_REGIONS: readonly RegionCode[] = ALL_16_REGIONS.filter(
  (region) => region !== "ar",
);

function findByType(doc: JsonLdDocument | null, type: string): JsonLd | undefined {
  return doc?.["@graph"].find((node) => node["@type"] === type);
}

describe("Phase 6: Home (16), Pricing (15), Features (15) — 46 routes", () => {
  describe("Offers match card prices across all 16 Home and all 15 Pricing routes", () => {
    const services = createFakeServices({
      rates: FIXED_RATES,
      pricing: DEFAULT_FAKE_LIVE_PRICING,
    });
    const platform = getSchemaPlatform(services);

    it.each(ALL_16_REGIONS)(
      "Home route (%s) emits SoftwareApplication offers equal to card prices in the page currency",
      async (region) => {
        const currencyContext = await services.currencyContext.forRegion(region);
        const canonicalUrl = services.canonicalUrl.build(region, "/");
        const plans = services.planCatalog.resolveAvailablePlans(region);

        const doc = await platform.buildPageGraph({
          template: "home",
          page: {
            canonicalUrl,
            title: `PineGen AI (${region})`,
            description: "Generate Pine Script strategies.",
            region,
          },
          currencyContext,
          pricing: DEFAULT_FAKE_LIVE_PRICING,
          plans,
          featureList: ["Instant Code Generation"],
        });

        expect(doc).not.toBeNull();
        const product = findByType(doc, "SoftwareApplication");
        expect(product?.["@id"]).toBe("https://www.pinegen.ai/#softwareapplication");

        const aggregate = product?.offers as JsonLd;
        const expectedCurrency = regions[region].currency;
        const expectedRate = currencyContext ? currencyContext.exchangeRate : 1;
        const expectedOfferUrl =
          region === "ar"
            ? "https://www.pinegen.ai/ar"
            : services.canonicalUrl.build(region, "/pricing");

        expect(aggregate["@type"]).toBe("AggregateOffer");
        expect(aggregate["@id"]).toBe(`${canonicalUrl}#offers`);
        expect(aggregate.priceCurrency).toBe(expectedCurrency);
        expect(aggregate.lowPrice).toBe("0");
        expect(aggregate.offerCount).toBe(3);

        if (regions[region].pricingBaseUSD) {
          expect(typeof aggregate.description).toBe("string");
          expect((aggregate.description as string).length).toBeGreaterThan(0);
        } else {
          expect(aggregate.description).toBeUndefined();
        }

        const offers = aggregate.offers as JsonLd[];
        expect(offers).toHaveLength(3);

        const expectedPro = calculateCardPriceForPlan(
          "pro",
          DEFAULT_FAKE_LIVE_PRICING,
          expectedRate,
        );
        const expectedBusiness = calculateCardPriceForPlan(
          "business",
          DEFAULT_FAKE_LIVE_PRICING,
          expectedRate,
        );

        expect(offers[0]).toMatchObject({
          price: "0",
          priceCurrency: expectedCurrency,
          url: expectedOfferUrl,
        });
        expect(offers[0].priceSpecification).toBeUndefined();

        expect(offers[1]).toMatchObject({
          price: String(expectedPro.monthly),
          priceCurrency: expectedCurrency,
          url: expectedOfferUrl,
          priceSpecification: [
            {
              "@type": "UnitPriceSpecification",
              price: String(expectedPro.monthly),
              priceCurrency: expectedCurrency,
              billingDuration: "P1M",
              unitCode: "MON",
            },
            {
              "@type": "UnitPriceSpecification",
              price: String(expectedPro.yearly),
              priceCurrency: expectedCurrency,
              billingDuration: "P1Y",
              unitCode: "ANN",
            },
          ],
        });

        expect(offers[2]).toMatchObject({
          price: String(expectedBusiness.monthly),
          priceCurrency: expectedCurrency,
          url: expectedOfferUrl,
        });
        expect(aggregate.highPrice).toBe(String(expectedBusiness.monthly));
      },
    );

    it.each(ALL_15_NON_AR_REGIONS)(
      "Pricing route (%s) emits SoftwareApplication offers equal to card prices in the page currency",
      async (region) => {
        const currencyContext = await services.currencyContext.forRegion(region);
        const canonicalUrl = services.canonicalUrl.build(region, "/pricing");
        const plans = services.planCatalog.resolveAvailablePlans(region);

        const doc = await platform.buildPageGraph({
          template: "pricing",
          page: {
            canonicalUrl,
            title: `PineGen AI Pricing (${region})`,
            description: "Transparent Pine Script generator pricing.",
            region,
          },
          currencyContext,
          pricing: DEFAULT_FAKE_LIVE_PRICING,
          plans,
          featureList: ["Instant Code Generation"],
        });

        expect(doc).not.toBeNull();
        const product = findByType(doc, "SoftwareApplication");
        const aggregate = product?.offers as JsonLd;
        const expectedCurrency = regions[region].currency;
        const expectedRate = currencyContext ? currencyContext.exchangeRate : 1;
        const expectedPro = calculateCardPriceForPlan(
          "pro",
          DEFAULT_FAKE_LIVE_PRICING,
          expectedRate,
        );

        expect(aggregate["@id"]).toBe(`${canonicalUrl}#offers`);
        expect(aggregate.priceCurrency).toBe(expectedCurrency);
        expect(aggregate.offerCount).toBe(3);

        const offers = aggregate.offers as JsonLd[];
        expect(offers[1].price).toBe(String(expectedPro.monthly));
        expect(offers[1].url).toBe(canonicalUrl);
        expect((offers[1].priceSpecification as JsonLd[])[1].price).toBe(
          String(expectedPro.yearly),
        );
      },
    );
  });

  describe("Features (15 routes): ItemList & featureList equal visible sections, no offers, og:image set (E4)", () => {
    const defaults = seedFeaturesDefaults();
    const payloadWithHidden = {
      ...defaults,
      sections: [
        ...(defaults.sections ?? []),
        {
          id: "hidden-draft-section",
          title: "Hidden Draft Feature",
          isVisible: false,
        },
      ],
    };

    it.each(ALL_15_NON_AR_REGIONS)(
      "Features route (%s) matches visible sections in order with regional anchors and no offers",
      async (region) => {
        const services = createFakeServices();
        const platform = getSchemaPlatform(services);
        const canonicalUrl = services.canonicalUrl.build(region, "/features");

        const content = services.features.fromPayload(payloadWithHidden, {
          requestedLocale: region === "global" ? "en" : region,
          servedLocale: "en",
          isFallback: region !== "global",
        });

        const visibleSections = (payloadWithHidden.sections ?? []).filter(
          (section) => section.isVisible !== false,
        );
        expect(content.sections).toHaveLength(visibleSections.length);
        expect(content.sections.map((s) => s.id)).not.toContain("hidden-draft-section");

        const doc = await platform.buildPageGraph({
          template: "features",
          page: {
            canonicalUrl,
            title: `PineGen AI Features (${region})`,
            description: "Explore PineGen AI features.",
            region,
            servedLocale: content.meta.servedLocale,
          },
          heading: content.h1,
          sections: content.sections,
          featureList: content.featureList,
        });

        expect(doc).not.toBeNull();
        const product = findByType(doc, "SoftwareApplication");
        const itemList = findByType(doc, "ItemList");
        const webPage = findByType(doc, "WebPage");

        expect(product?.offers).toBeUndefined();
        expect(product?.featureList).toEqual(visibleSections.map((s) => s.title));
        expect(itemList?.name).toBe(resolveFeaturesPageH1(payloadWithHidden));
        expect(itemList?.numberOfItems).toBe(visibleSections.length);

        const listItems = itemList?.itemListElement as JsonLd[];
        expect(listItems).toHaveLength(visibleSections.length);
        listItems.forEach((item, idx) => {
          expect(item.position).toBe(idx + 1);
          expect(item.name).toBe(visibleSections[idx].title);
          expect(item.url).toBe(`${canonicalUrl}#${visibleSections[idx].id}`);
        });

        expect(webPage?.about).toEqual({
          "@id": "https://www.pinegen.ai/#softwareapplication",
        });
        expect(webPage?.mainEntity).toEqual({
          "@id": `${canonicalUrl}#features-list`,
        });
      },
    );

    it("adds og:image and twitter image to buildFeaturesMetadata (E4)", async () => {
      const meta = await buildFeaturesMetadata("en", "/features");
      const ogImages = meta.openGraph?.images;
      const imageList = Array.isArray(ogImages) ? ogImages : ogImages ? [ogImages] : [];
      expect(imageList.length).toBeGreaterThan(0);
      expect(imageList[0]).toMatchObject({
        url: `https://www.pinegen.ai${ogImagePath}`,
        width: 1200,
        height: 630,
      });

      const twitterImages = meta.twitter?.images;
      const twList = Array.isArray(twitterImages)
        ? twitterImages
        : twitterImages
          ? [twitterImages]
          : [];
      expect(twList[0]).toMatchObject({
        url: `https://www.pinegen.ai${ogImagePath}`,
        width: 1200,
        height: 630,
      });
    });
  });

  describe("FAQ owner rule (D3) per region for Home and Pricing", () => {
    const translatedFaq = (label: string) => [
      { question: `${label} Q1?`, answer: `${label} A1.` },
    ];

    const services = createFakeServices({
      rates: FIXED_RATES,
      pricing: DEFAULT_FAKE_LIVE_PRICING,
      homeCms: {
        en: {
          payload: { faqs: [{ question: "Global Home Q?", answer: "Global Home A." }] },
          meta: { requestedLocale: "en", servedLocale: "en", isFallback: false },
        },
        us: {
          payload: { faqs: [] },
          meta: { requestedLocale: "us", servedLocale: "us", isFallback: false },
        },
        fr: {
          payload: { faqs: translatedFaq("FR Home") },
          meta: { requestedLocale: "fr", servedLocale: "fr", isFallback: false },
        },
        tr: {
          payload: { faqs: translatedFaq("TR Home") },
          meta: { requestedLocale: "tr", servedLocale: "tr", isFallback: false },
        },
        sa: {
          payload: { faqs: translatedFaq("SA Home") },
          meta: { requestedLocale: "sa", servedLocale: "sa", isFallback: false },
        },
        ar: {
          payload: { faqs: translatedFaq("AR Home") },
          meta: { requestedLocale: "ar", servedLocale: "ar", isFallback: false },
        },
        uk: {
          payload: { faqs: [{ question: "Global Home Q?", answer: "Global Home A." }] },
          meta: { requestedLocale: "uk", servedLocale: "en", isFallback: true },
        },
      },
      pricingCms: {
        en: {
          payload: {
            pricingFaqs: [{ question: "Global Pricing Q?", answer: "Global Pricing A." }],
          },
          meta: { requestedLocale: "en", servedLocale: "en", isFallback: false },
        },
        fr: {
          payload: { pricingFaqs: translatedFaq("FR Pricing") },
          meta: { requestedLocale: "fr", servedLocale: "fr", isFallback: false },
        },
        uk: {
          payload: {
            pricingFaqs: [{ question: "Global Pricing Q?", answer: "Global Pricing A." }],
          },
          meta: { requestedLocale: "uk", servedLocale: "en", isFallback: true },
        },
      },
    });
    const platform = getSchemaPlatform(services);

    it("prints FAQPage on Home only for regions that own a distinct FAQ set (global, us, fr, tr, sa, ar) and omits it on English copies (uk)", async () => {
      for (const region of ["global", "us", "fr", "tr", "sa", "ar", "uk"] as const) {
        const faq = await services.faq.resolve({ set: "home", region });
        const expectedOwns = region !== "uk";
        expect(faq.ownsFaq).toBe(expectedOwns);
        expect(faq.items.length).toBeGreaterThan(0);

        const doc = await platform.buildPageGraph({
          template: "home",
          page: {
            canonicalUrl: services.canonicalUrl.build(region, "/"),
            title: "Home",
            description: "Desc",
            region,
          },
          currencyContext: await services.currencyContext.forRegion(region),
          pricing: DEFAULT_FAKE_LIVE_PRICING,
          plans: services.planCatalog.resolveAvailablePlans(region),
          featureList: ["Feature 1"],
          faq,
        });

        const faqNode = findByType(doc, "FAQPage");
        const webPage = findByType(doc, "WebPage");
        if (expectedOwns) {
          expect(faqNode).toBeDefined();
          expect(webPage?.hasPart).toBeDefined();
        } else {
          expect(faqNode).toBeUndefined();
          expect(webPage?.hasPart).toBeUndefined();
        }
      }
    });

    it("prints FAQPage on Pricing only for regions that own a distinct FAQ set (global, fr) and omits it on English copies (uk)", async () => {
      for (const region of ["global", "fr", "uk"] as const) {
        const faq = await services.faq.resolve({ set: "pricing", region });
        const expectedOwns = region !== "uk";
        expect(faq.ownsFaq).toBe(expectedOwns);
        expect(faq.items.length).toBeGreaterThan(0);

        const doc = await platform.buildPageGraph({
          template: "pricing",
          page: {
            canonicalUrl: services.canonicalUrl.build(region, "/pricing"),
            title: "Pricing",
            description: "Desc",
            region,
          },
          currencyContext: await services.currencyContext.forRegion(region),
          pricing: DEFAULT_FAKE_LIVE_PRICING,
          plans: services.planCatalog.resolveAvailablePlans(region),
          featureList: ["Feature 1"],
          faq,
        });

        const faqNode = findByType(doc, "FAQPage");
        if (expectedOwns) {
          expect(faqNode).toBeDefined();
        } else {
          expect(faqNode).toBeUndefined();
        }
      }
    });
  });

  describe("Coverage Test 1 (46 Phase 6 routes) and Appendix B dead-schema removal", () => {
    it("wires all 46 Home (16), Pricing (15), and Features (15) routes to their shared PageSchema components", () => {
      const homeRoutes = ROUTE_TEMPLATE_ASSIGNMENTS.filter((e) => e.template === "home");
      const pricingRoutes = ROUTE_TEMPLATE_ASSIGNMENTS.filter((e) => e.template === "pricing");
      const featuresRoutes = ROUTE_TEMPLATE_ASSIGNMENTS.filter((e) => e.template === "features");

      expect(homeRoutes).toHaveLength(16);
      expect(pricingRoutes).toHaveLength(15);
      expect(featuresRoutes).toHaveLength(15);

      for (const route of homeRoutes) {
        const src = readFileSync(resolve(route.routeFile), "utf8");
        expect(src).toContain("HomeLandingWithCms");
        expect(src).not.toContain("buildLocaleAeoGraph");
        expect(src).not.toContain("generateRegionalServiceSchema");
      }

      for (const route of pricingRoutes) {
        const src = readFileSync(resolve(route.routeFile), "utf8");
        expect(src).toContain("PricingPageWithCms");
        expect(src).not.toContain("generatePricingSchema");
      }

      for (const route of featuresRoutes) {
        const src = readFileSync(resolve(route.routeFile), "utf8");
        expect(src).toContain("FeaturesPageWithCms");
      }

      // Shared server components declare PageSchema with their respective template id
      const homeComponent = readFileSync(
        resolve("app/components/home/HomeLandingWithCms.tsx"),
        "utf8",
      );
      expect(homeComponent).toContain('template: "home"');
      expect(homeComponent).toContain("<PageSchema");
      expect(homeComponent).not.toContain("buildInlineFaqAeoGraph");

      const pricingComponent = readFileSync(
        resolve("app/components/pricing/PricingWithCms.tsx"),
        "utf8",
      );
      expect(pricingComponent).toContain('template: "pricing"');
      expect(pricingComponent).toContain("<PageSchema");
      expect(pricingComponent).not.toContain("buildSoftwareApplicationAeoGraph");
      expect(pricingComponent).not.toContain("buildInlineFaqAeoGraph");

      const featuresComponent = readFileSync(
        resolve("app/components/features/FeaturesPageWithCms.tsx"),
        "utf8",
      );
      expect(featuresComponent).toContain('template: "features"');
      expect(featuresComponent).toContain("<PageSchema");
    });

    it("removes dead schema code from all 26 import-only files, HeroShell, /trial, and /pine-scripts-ai", () => {
      const importOnlyFiles = [
        "app/us/layout.tsx",
        "app/uk/layout.tsx",
        "app/au/layout.tsx",
        "app/sg/layout.tsx",
        "app/ar/layout.tsx",
        "app/ar/page.tsx",
        "app/ae/page.tsx",
        "app/fr/page.tsx",
        "app/nl/page.tsx",
        "app/ph/page.tsx",
        "app/pl/page.tsx",
        "app/sa/page.tsx",
        "app/th/page.tsx",
        "app/au/pricing/layout.tsx",
        "app/sg/pricing/layout.tsx",
        "app/uk/pricing/layout.tsx",
        "app/us/pricing/layout.tsx",
        "app/pricing/layout.tsx",
        "app/au/contact-us/layout.tsx",
        "app/sg/contact-us/layout.tsx",
        "app/uk/contact-us/layout.tsx",
        "app/us/contact-us/layout.tsx",
        "app/au/frequently-asked-questions/layout.tsx",
        "app/sg/frequently-asked-questions/layout.tsx",
        "app/uk/frequently-asked-questions/layout.tsx",
        "app/us/frequently-asked-questions/layout.tsx",
      ];

      expect(importOnlyFiles).toHaveLength(26);
      for (const file of importOnlyFiles) {
        const src = readFileSync(resolve(file), "utf8");
        expect(src).not.toContain("buildLocaleAeoGraph");
        expect(src).not.toContain("buildLocaleContentPageAeoGraph");
        expect(src).not.toContain("buildSoftwareApplicationAeoGraph");
        expect(src).not.toContain("generateRegionalServiceSchema");
        expect(src).not.toContain("getAeoLocaleCode");
        expect(src).not.toContain("AeoJsonLd");
      }

      const heroShell = readFileSync(resolve("app/components/HeroShell.tsx"), "utf8");
      expect(heroShell).not.toContain("application/ld+json");
      expect(heroShell).not.toContain("WebApplication");

      const trialLayout = readFileSync(resolve("app/trial/layout.tsx"), "utf8");
      expect(trialLayout).not.toContain("AeoJsonLd");
      expect(trialLayout).not.toContain("buildSoftwareApplicationAeoGraph");

      const pineScriptsAi = readFileSync(resolve("app/pine-scripts-ai/page.tsx"), "utf8");
      expect(pineScriptsAi).toContain("disablePageSchema");
      expect(pineScriptsAi).not.toContain("schemaPagePath");
    });
  });
});
