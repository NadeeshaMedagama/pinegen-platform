/** @jest-environment node */
/**
 * Schema safeguard (spec: A6.5 · A8 · N19): when the price cards get PricingService's built-in fallback
 * prices instead of a real /tier-plan response, the Home and Pricing pages print no offers at all.
 *
 * Runs the same path as the app: PricingService.fetchPricingWith → PricingDataService → Home / Pricing
 * template, with no `pricing` in the page input (as in HomeLandingWithCms.tsx and PricingWithCms.tsx).
 * Only the schema is checked here; what the cards show and what checkout charges are not touched.
 */
import type { PricingCurrencyContext } from "@/app/components/pricing/pricingCurrencyContext";
import type { RegionCode } from "@/config/regions";
import { getSchemaPlatform } from "@/lib/schema";
import type { JsonLdDocument } from "@/lib/schema";
import { calculateCardPriceForPlan } from "@/lib/pricing/cardPrices";
import { PricingService } from "@/lib/pricing.service";
import { serverLogger } from "@/lib/serverLogger";
import { PricingDataService } from "@/lib/schema/services/PricingDataService";
import { createFakeServices } from "@/lib/schema/testing/createFakeServices";

type TierPlanFetch = Parameters<typeof PricingService.fetchPricingWith>[0];

function jsonResponse(body: unknown): TierPlanFetch {
  return async () => ({
    ok: true,
    status: 200,
    statusText: "OK",
    text: async () => JSON.stringify(body),
    json: async () => body,
  });
}

/** A complete /tier-plan response (fake Business prices 120 / 1200, spec A8). */
const REAL_TIER_PLAN = {
  plans: {
    hobby: { monthly: 0, yearly: 0 },
    pro: { monthly: 39, yearly: 375 },
    business: { monthly: 120, yearly: 1200 },
  },
};

/** Every way PricingService falls back to its built-in prices instead of a real /tier-plan response. */
const BUILT_IN_FALLBACK_CASES: ReadonlyArray<readonly [string, TierPlanFetch]> = [
  [
    "a network error",
    async () => {
      throw new TypeError("fetch failed");
    },
  ],
  [
    "a timeout (request aborted)",
    async () => {
      throw new DOMException("This operation was aborted", "AbortError");
    },
  ],
  [
    "an HTTP 503 answer",
    async () => ({
      ok: false,
      status: 503,
      statusText: "Service Unavailable",
      text: async () => "backend down",
      json: async () => ({}),
    }),
  ],
  [
    "a body that is not JSON",
    async () => ({
      ok: true,
      status: 200,
      statusText: "OK",
      text: async () => "<html>",
      json: async () => {
        throw new SyntaxError("Unexpected token '<'");
      },
    }),
  ],
  ["a response without plans", jsonResponse({})],
  ["a response without the Business plan", jsonResponse({ plans: { pro: { monthly: 39, yearly: 375 } } })],
  ["a response without the Pro plan", jsonResponse({ plans: { business: { monthly: 120, yearly: 1200 } } })],
];

const USD_CTX: PricingCurrencyContext = {
  currency: "USD",
  currencySymbol: "$",
  exchangeRate: 1,
  disclaimer: "",
  rateSource: "live",
};

const GBP_CTX: PricingCurrencyContext = {
  currency: "GBP",
  currencySymbol: "£",
  exchangeRate: 0.76,
  disclaimer: "Prices shown in GBP. Billed in USD",
  rateSource: "live",
};

const AED_CTX: PricingCurrencyContext = {
  currency: "AED",
  currencySymbol: "AED",
  exchangeRate: 3.6725,
  disclaimer: "الأسعار معروضة بالدرهم الإماراتي (AED). تتم الفوترة بالدولار الأمريكي (USD)",
  rateSource: "peg",
};

/** Home and Pricing pages in USD, a converted currency (GBP) and a pegged currency (AED). */
const PAGES: ReadonlyArray<{
  readonly template: "home" | "pricing";
  readonly region: RegionCode;
  readonly canonicalUrl: string;
  readonly currencyContext: PricingCurrencyContext;
}> = [
  { template: "home", region: "global", canonicalUrl: "https://www.pinegen.ai/", currencyContext: USD_CTX },
  { template: "pricing", region: "global", canonicalUrl: "https://www.pinegen.ai/pricing", currencyContext: USD_CTX },
  { template: "pricing", region: "uk", canonicalUrl: "https://www.pinegen.ai/uk/pricing", currencyContext: GBP_CTX },
  { template: "home", region: "ar", canonicalUrl: "https://www.pinegen.ai/ar", currencyContext: AED_CTX },
];

/** Every place an offer could appear in the JSON-LD: an `offers` key or an Offer / AggregateOffer node. */
function findOffers(doc: JsonLdDocument | null): string[] {
  const hits: string[] = [];
  const isOfferType = (type: unknown): boolean =>
    type === "Offer" ||
    type === "AggregateOffer" ||
    (Array.isArray(type) && type.some((t) => t === "Offer" || t === "AggregateOffer"));
  const walk = (value: unknown, path: string): void => {
    if (Array.isArray(value)) {
      value.forEach((item, index) => walk(item, `${path}[${index}]`));
      return;
    }
    if (value && typeof value === "object") {
      for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
        if (key === "offers") hits.push(`${path}.offers`);
        if (key === "@type" && isOfferType(child)) hits.push(`${path} is ${String(child)}`);
        walk(child, `${path}.${key}`);
      }
    }
  };
  walk(doc, "$");
  return hits;
}

async function buildPages(fetchTierPlan: TierPlanFetch) {
  // The real chain the app uses, with only the HTTP call to /tier-plan replaced.
  const pricingData = new PricingDataService(() => PricingService.fetchPricingWith(fetchTierPlan));
  const services = createFakeServices({ overrides: { pricingData } });
  const platform = getSchemaPlatform(services);

  const docs = [];
  for (const page of PAGES) {
    const plans = await services.planCatalog.getAvailablePlans(page.region);
    const doc = await platform.buildPageGraph({
      template: page.template,
      page: {
        canonicalUrl: page.canonicalUrl,
        title: `${page.template} ${page.region}`,
        description: "Desc",
        region: page.region,
      },
      currencyContext: page.currencyContext,
      plans,
      // No `pricing` here: like the app, the template asks PricingDataService.
    });
    docs.push({ page, plans, doc });
  }
  return { services, pricingData, docs };
}

describe("Schema prints no offers when the cards get the built-in fallback prices", () => {
  let warnSpy: jest.SpyInstance;
  let errorSpy: jest.SpyInstance;

  beforeEach(() => {
    // PricingService starts a 10 s abort timer and does not clear it when the fetch throws;
    // fake timers keep those timers from outliving the test.
    jest.useFakeTimers({ advanceTimers: true });
    warnSpy = jest.spyOn(serverLogger, "warn").mockResolvedValue(undefined);
    errorSpy = jest.spyOn(serverLogger, "error").mockResolvedValue(undefined);
  });

  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
    warnSpy.mockRestore();
    errorSpy.mockRestore();
  });

  it.each(BUILT_IN_FALLBACK_CASES)(
    "prints no offers on Home and Pricing pages when /tier-plan gives %s",
    async (_label, fetchTierPlan) => {
      const { services, pricingData, docs } = await buildPages(fetchTierPlan);

      // The cards' source (/api/pricing → PricingService) would be the built-in fallback here.
      expect((await pricingData.getPricing()).source).toBe("fallback");

      for (const { page, doc } of docs) {
        expect(doc).not.toBeNull();
        // The product node is still there, just without offers.
        const product = doc?.["@graph"].find((node) => node["@type"] === "SoftwareApplication");
        expect(product).toBeDefined();
        expect({ page: page.canonicalUrl, offers: findOffers(doc) }).toEqual({
          page: page.canonicalUrl,
          offers: [],
        });
      }

      expect(
        services.logger.find("warn", "offers omitted: pricing data came from fallback source"),
      ).toBeDefined();
    },
  );

  it("still prints offers equal to the card numbers when /tier-plan answers with real prices (control)", async () => {
    const { pricingData, docs } = await buildPages(jsonResponse(REAL_TIER_PLAN));
    const pricing = await pricingData.getPricing();
    expect(pricing.source).toBe("live");

    for (const { page, plans, doc } of docs) {
      // The detector used by the fallback cases does find offers in real output.
      expect(findOffers(doc).length).toBeGreaterThan(0);
      const product = doc?.["@graph"].find((node) => node["@type"] === "SoftwareApplication") as
        | { offers?: { offers?: Array<{ name?: string; price?: string; priceCurrency?: string }> } }
        | undefined;
      const offers = product?.offers?.offers ?? [];
      expect(offers.map((offer) => offer.name)).toEqual(plans.map((plan) => plan.title));

      for (const plan of plans) {
        const card = calculateCardPriceForPlan(plan.id, pricing, page.currencyContext.exchangeRate);
        const offer = offers.find((item) => item.name === plan.title);
        expect({ page: page.canonicalUrl, plan: plan.id, price: offer?.price, currency: offer?.priceCurrency }).toEqual({
          page: page.canonicalUrl,
          plan: plan.id,
          price: String(card.monthly),
          currency: page.currencyContext.currency,
        });
      }
    }
  });
});
