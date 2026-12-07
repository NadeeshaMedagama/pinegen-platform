/** @jest-environment node */
/**
 * End-to-end tests for the Phase 2 price and currency service chain (spec: A6.5 · A7 · A8 · D6 · D14 · D17 · N16–N21):
 * PricingDataService → PlanCatalogService → ExchangeRateService → CurrencyContextService → PriceCalculator → AggregateOfferNode.
 */
import { buildPricingCurrencyContext } from "@/app/components/pricing/pricingCurrencyContext";
import type { RegionCode } from "@/config/regions";
import { PricingService } from "@/lib/pricing.service";
import { serverLogger } from "@/lib/serverLogger";
import { CurrencyContextService } from "@/lib/schema/services/CurrencyContextService";
import { ExchangeRateService } from "@/lib/schema/services/ExchangeRateService";
import { PlanCatalogService } from "@/lib/schema/services/PlanCatalogService";
import { PriceCalculator } from "@/lib/schema/services/PriceCalculator";
import { PricingDataService } from "@/lib/schema/services/PricingDataService";
import type {
  IExchangeRateService,
  PricingDataWithSource,
  ResolvedExchangeRate,
} from "@/lib/schema/services/interfaces";
import { createTestContext } from "@/lib/schema/testing/createTestContext";

const LIVE_USD_PRICING: PricingDataWithSource = {
  proMonthly: 39,
  proYearly: 375,
  // Fake Business prices in tests (spec: A8)
  businessMonthly: 120,
  businessYearly: 1200,
  enterpriseMonthly: 999,
  enterpriseYearly: 9990,
  source: "live",
};

const FALLBACK_USD_PRICING: PricingDataWithSource = {
  proMonthly: 19,
  proYearly: 183,
  businessMonthly: 90,
  businessYearly: 864,
  enterpriseMonthly: 999,
  enterpriseYearly: 9990,
  source: "fallback",
};

function makeFakeRateService(
  rates: Record<string, ResolvedExchangeRate | null>,
): IExchangeRateService {
  return {
    async getRate(currency: string): Promise<ResolvedExchangeRate | null> {
      const code = currency.toUpperCase();
      return code in rates ? rates[code] : null;
    },
  };
}

describe("Phase 2 price and currency services", () => {
  describe("PricingDataService & PricingService", () => {
    it("preserves source: 'live' when the backend succeeds and 'fallback' when it falls back", async () => {
      const liveService = new PricingDataService(async () => ({
        ...LIVE_USD_PRICING,
        source: "live",
      }));
      expect((await liveService.getPricing()).source).toBe("live");

      const fallbackService = new PricingDataService(async () => ({
        ...FALLBACK_USD_PRICING,
        source: "fallback",
      }));
      expect((await fallbackService.getPricing()).source).toBe("fallback");
    });

    it("marks PricingService response 'fallback' when /tier-plan omits Pro or Business tiers", async () => {
      const warnSpy = jest
        .spyOn(serverLogger, "warn")
        .mockResolvedValue(undefined);
      try {
        const partialProOnly = await PricingService.fetchPricingWith(async () => ({
          ok: true,
          status: 200,
          statusText: "OK",
          text: async () => "",
          json: async () => ({
            plans: {
              pro: { monthly: 39, yearly: 375 },
              // business missing → legacy default 90 / 864 would otherwise be used
            },
          }),
        }));
        expect(partialProOnly.source).toBe("fallback");
        expect(partialProOnly.businessMonthly).toBe(90);

        const partialBusinessOnly = await PricingService.fetchPricingWith(async () => ({
          ok: true,
          status: 200,
          statusText: "OK",
          text: async () => "",
          json: async () => ({
            plans: {
              business: { monthly: 120, yearly: 1200 },
            },
          }),
        }));
        expect(partialBusinessOnly.source).toBe("fallback");
        expect(partialBusinessOnly.proMonthly).toBe(19);
        expect(warnSpy).toHaveBeenCalledTimes(2);

        const completeResponse = await PricingService.fetchPricingWith(async () => ({
          ok: true,
          status: 200,
          statusText: "OK",
          text: async () => "",
          json: async () => ({
            plans: {
              pro: { monthly: 39, yearly: 375 },
              business: { monthly: 120, yearly: 1200 },
            },
          }),
        }));
        expect(completeResponse.source).toBe("live");
        expect(completeResponse.proMonthly).toBe(39);
        expect(completeResponse.businessMonthly).toBe(120);
      } finally {
        warnSpy.mockRestore();
      }
    });
  });

  describe("PlanCatalogService", () => {
    it("returns only plans on sale in rank order (Basic, Pro, Business; Enterprise excluded)", async () => {
      const catalog = new PlanCatalogService({
        loadPricingCms: async () => null,
        loadHomeCms: async () => null,
      });

      const plans = await catalog.getAvailablePlans("global");
      expect(plans.map((p) => p.id)).toEqual(["hobby", "pro", "business"]);
      expect(plans.map((p) => p.title)).toEqual(["Basic", "Pro", "Business"]);
    });

    it("uses pricing CMS displayName on non-ar regions, and on /ar picks ONE list (home ?? pricing) matching HomeLandingWithCms", async () => {
      const catalog = new PlanCatalogService({
        loadPricingCms: async () => ({
          planOverrides: [
            { id: "hobby", displayName: "Pricing Basic" },
            { id: "pro", displayName: "Pricing Pro" },
            { id: "business", displayName: "Pricing Business" },
          ],
        }),
        loadHomeCms: async () => ({
          planOverrides: [{ id: "hobby", displayName: "HomeBasic" }],
        }),
      });

      const ukPlans = await catalog.getAvailablePlans("uk");
      expect(ukPlans.map((p) => p.title)).toEqual([
        "Pricing Basic",
        "Pricing Pro",
        "Pricing Business",
      ]);

      // Partial home list on /ar does NOT merge per-plan with pricingCms; omitted tiers use messages/ar.json defaults
      const arPlansPartial = await catalog.getAvailablePlans("ar");
      expect(arPlansPartial.map((p) => p.title)).toEqual([
        "HomeBasic",
        "احترافي",
        "أعمال",
      ]);

      // When homeCms.planOverrides is absent/null, /ar uses pricingCms.planOverrides
      const catalogNoHomeOverrides = new PlanCatalogService({
        loadPricingCms: async () => ({
          planOverrides: [
            { id: "hobby", displayName: "Pricing Basic" },
            { id: "pro", displayName: "Pricing Pro" },
            { id: "business", displayName: "Pricing Business" },
          ],
        }),
        loadHomeCms: async () => ({}),
      });
      const arFromPricing = await catalogNoHomeOverrides.getAvailablePlans("ar");
      expect(arFromPricing.map((p) => p.title)).toEqual([
        "Pricing Basic",
        "Pricing Pro",
        "Pricing Business",
      ]);
    });

    it("handles keyed-map planOverrides objects like { pro: {...} } in both sync and async paths", async () => {
      const keyedHomeOverrides = {
        hobby: { displayName: "Home Keyed Basic" },
        pro: { displayName: "Home Keyed Pro" },
      };

      const catalog = new PlanCatalogService({
        loadPricingCms: async () => ({
          planOverrides: [{ id: "business", displayName: "Pricing Business" }],
        }),
        loadHomeCms: async () =>
          ({
            planOverrides: keyedHomeOverrides,
          }) as unknown as Record<string, unknown>,
      });

      // Async path (partial keyed map on /ar does not fall through to Pricing Business)
      const asyncPlans = await catalog.getAvailablePlans("ar");
      expect(asyncPlans.map((p) => p.title)).toEqual([
        "Home Keyed Basic",
        "Home Keyed Pro",
        "أعمال",
      ]);

      // Sync path with keyed map
      const syncPlans = catalog.resolveAvailablePlans("ar", {
        homePlanOverrides: keyedHomeOverrides,
        pricingPlanOverrides: [{ id: "business", displayName: "Pricing Business" }],
      });
      expect(syncPlans.map((p) => p.title)).toEqual([
        "Home Keyed Basic",
        "Home Keyed Pro",
        "أعمال",
      ]);
    });
  });

  describe("CurrencyContextService & buildPricingCurrencyContext", () => {
    it("returns null for USD regions (global, us) and when no exchange rate exists (falling back to USD)", async () => {
      const rateService = makeFakeRateService({ GBP: null });
      const ctxService = new CurrencyContextService(rateService);

      expect(await ctxService.forRegion("global")).toBeNull();
      expect(await ctxService.forRegion("us")).toBeNull();
      // GBP rate missing → null context so cards and schema fall back to USD
      expect(await ctxService.forRegion("uk")).toBeNull();
      // Unknown region code → null context
      expect(await ctxService.forRegion("in")).toBeNull();
    });

    it("returns the Arabic disclaimer on /ar and the English disclaimer on other converting regions (shared with buildPricingCurrencyContext)", async () => {
      const rateService = makeFakeRateService({
        AED: { currency: "AED", rate: 3.6725, source: "peg" },
        GBP: { currency: "GBP", rate: 0.76038, source: "live", rateDate: "2026-11-19" },
      });
      const ctxService = new CurrencyContextService(rateService);

      const arCtx = await ctxService.forRegion("ar");
      expect(arCtx).toEqual({
        currency: "AED",
        currencySymbol: "AED",
        exchangeRate: 3.6725,
        disclaimer: "الأسعار معروضة بالدرهم الإماراتي (AED). تتم الفوترة بالدولار الأمريكي (USD)",
        rateSource: "peg",
      });

      const ukCtx = await ctxService.forRegion("uk");
      expect(ukCtx).toEqual({
        currency: "GBP",
        currencySymbol: "£",
        exchangeRate: 0.76038,
        disclaimer: "Prices shown in GBP. Billed in USD",
        rateSource: "live",
      });

      // Verify buildPricingCurrencyContext directly for /ar (uses AED peg without network)
      const directAr = await buildPricingCurrencyContext("ar");
      expect(directAr?.disclaimer).toBe(
        "الأسعار معروضة بالدرهم الإماراتي (AED). تتم الفوترة بالدولار الأمريكي (USD)",
      );
      expect(directAr?.exchangeRate).toBe(3.6725);
    });
  });

  describe("PriceCalculator & A8 reference values", () => {
    const catalog = new PlanCatalogService({
      loadPricingCms: async () => null,
      loadHomeCms: async () => null,
    });
    const calculator = new PriceCalculator();

    it("returns null and logs a warning when PricingDataService returns source: 'fallback'", () => {
      const { ctx, logger } = createTestContext({
        canonicalUrl: "https://www.pinegen.ai/pricing",
        template: "pricing",
      });
      const plans = catalog.resolveAvailablePlans("global");

      const offersInput = calculator.buildOffersInput({
        region: "global",
        pricing: FALLBACK_USD_PRICING,
        plans,
        currencyContext: null,
        nodeContext: ctx,
      });

      expect(offersInput).toBeNull();
      expect(
        calculator.buildAggregateOfferNode({
          region: "global",
          pricing: FALLBACK_USD_PRICING,
          plans,
          currencyContext: null,
          nodeContext: ctx,
        }),
      ).toBeNull();
      expect(logger.find("warn", "fallback source")).toBeDefined();
    });

    it.each<{
      label: string;
      region: RegionCode;
      canonicalUrl: string;
      rate: ResolvedExchangeRate | null;
      expectedCurrency: string;
      expectedProMonthly: string;
      expectedProYearly: string;
      expectedNote?: string;
      expectedOfferUrl: string;
    }>([
      {
        label: "/pricing (USD, rate 1, no disclaimer)",
        region: "global",
        canonicalUrl: "https://www.pinegen.ai/pricing",
        rate: null,
        expectedCurrency: "USD",
        expectedProMonthly: "39",
        expectedProYearly: "375",
        expectedNote: undefined,
        expectedOfferUrl: "https://www.pinegen.ai/pricing",
      },
      {
        label: "/uk/pricing (GBP 0.76038 → Pro 30 / 285)",
        region: "uk",
        canonicalUrl: "https://www.pinegen.ai/uk/pricing",
        rate: { currency: "GBP", rate: 0.76038, source: "live", rateDate: "2026-11-19" },
        expectedCurrency: "GBP",
        expectedProMonthly: "30",
        expectedProYearly: "285",
        expectedNote: "Prices shown in GBP. Billed in USD",
        expectedOfferUrl: "https://www.pinegen.ai/uk/pricing",
      },
      {
        label: "/tr/pricing (TRY 50.413 → Pro 1965 / 18905)",
        region: "tr",
        canonicalUrl: "https://www.pinegen.ai/tr/pricing",
        rate: { currency: "TRY", rate: 50.413, source: "live", rateDate: "2026-11-18" },
        expectedCurrency: "TRY",
        expectedProMonthly: "1965",
        expectedProYearly: "18905",
        expectedNote: "Prices shown in TRY. Billed in USD",
        expectedOfferUrl: "https://www.pinegen.ai/tr/pricing",
      },
      {
        label: "/sa/pricing (SAR 3.75 peg → Pro 145 / 1405)",
        region: "sa",
        canonicalUrl: "https://www.pinegen.ai/sa/pricing",
        rate: { currency: "SAR", rate: 3.75, source: "peg" },
        expectedCurrency: "SAR",
        expectedProMonthly: "145",
        expectedProYearly: "1405",
        expectedNote: "Prices shown in SAR. Billed in USD",
        expectedOfferUrl: "https://www.pinegen.ai/sa/pricing",
      },
      {
        label: "/ae/pricing (AED 3.6725 peg → Pro 145 / 1375)",
        region: "ae",
        canonicalUrl: "https://www.pinegen.ai/ae/pricing",
        rate: { currency: "AED", rate: 3.6725, source: "peg" },
        expectedCurrency: "AED",
        expectedProMonthly: "145",
        expectedProYearly: "1375",
        expectedNote: "Prices shown in AED. Billed in USD",
        expectedOfferUrl: "https://www.pinegen.ai/ae/pricing",
      },
      {
        label: "/ar (AED 3.6725 peg → Pro 145 / 1375, Arabic note, offer url /ar)",
        region: "ar",
        canonicalUrl: "https://www.pinegen.ai/ar",
        rate: { currency: "AED", rate: 3.6725, source: "peg" },
        expectedCurrency: "AED",
        expectedProMonthly: "145",
        expectedProYearly: "1375",
        expectedNote: "الأسعار معروضة بالدرهم الإماراتي (AED). تتم الفوترة بالدولار الأمريكي (USD)",
        expectedOfferUrl: "https://www.pinegen.ai/ar",
      },
    ])(
      "produces exact A8 reference values for $label",
      async ({
        region,
        canonicalUrl,
        rate,
        expectedCurrency,
        expectedProMonthly,
        expectedProYearly,
        expectedNote,
        expectedOfferUrl,
      }) => {
        const rateService = makeFakeRateService(
          rate ? { [rate.currency]: rate } : {},
        );
        const currencyContextService = new CurrencyContextService(rateService);
        const currencyContext = await currencyContextService.forRegion(region);
        // Use standard English plan names Basic, Pro, Business to match the A8 reference table
        const plans = catalog.resolveAvailablePlans("global");
        const { ctx } = createTestContext({ canonicalUrl, template: "pricing" });

        const node = calculator.buildAggregateOfferNode({
          region,
          pricing: LIVE_USD_PRICING,
          plans,
          currencyContext,
          nodeContext: ctx,
        });

        const json = node?.toJsonLd();
        expect(json).not.toBeNull();
        expect(json?.["@type"]).toBe("AggregateOffer");
        expect(json?.["@id"]).toBe(`${canonicalUrl}#offers`);
        expect(json?.priceCurrency).toBe(expectedCurrency);
        expect(json?.lowPrice).toBe("0");
        expect(json?.offerCount).toBe(3);

        if (expectedNote) {
          expect(json?.description).toBe(expectedNote);
        } else {
          expect(json?.description).toBeUndefined();
        }

        const offers = json?.offers as Array<Record<string, unknown>>;
        expect(offers).toHaveLength(3);

        // 1. Basic (hobby): price "0", no priceSpecification
        expect(offers[0]).toEqual({
          "@type": "Offer",
          name: "Basic",
          price: "0",
          priceCurrency: expectedCurrency,
          url: expectedOfferUrl,
        });

        // 2. Pro: monthly + yearly UnitPriceSpecification (D14)
        expect(offers[1]).toEqual({
          "@type": "Offer",
          name: "Pro",
          price: expectedProMonthly,
          priceCurrency: expectedCurrency,
          url: expectedOfferUrl,
          priceSpecification: [
            {
              "@type": "UnitPriceSpecification",
              price: expectedProMonthly,
              priceCurrency: expectedCurrency,
              billingDuration: "P1M",
              unitCode: "MON",
            },
            {
              "@type": "UnitPriceSpecification",
              price: expectedProYearly,
              priceCurrency: expectedCurrency,
              billingDuration: "P1Y",
              unitCode: "ANN",
            },
          ],
        });

        // 3. Business: highest monthly price equals AggregateOffer.highPrice
        expect(offers[2].name).toBe("Business");
        expect(offers[2].priceCurrency).toBe(expectedCurrency);
        expect(offers[2].url).toBe(expectedOfferUrl);
        expect(json?.highPrice).toBe(offers[2].price);
      },
    );

    it("ExchangeRateService delegates to resolveExchangeRate with injected dependencies", async () => {
      const service = new ExchangeRateService({
        isStaticBuild: () => false,
        fetchFn: async () => ({
          ok: true,
          status: 200,
          async json() {
            return { amount: 1, base: "USD", date: "2026-11-19", rates: { GBP: 0.76038 } };
          },
        }),
      });

      expect(await service.getRate("AED")).toEqual({
        currency: "AED",
        rate: 3.6725,
        source: "peg",
      });
      expect(await service.getRate("GBP")).toEqual({
        currency: "GBP",
        rate: 0.76038,
        source: "live",
        rateDate: "2026-11-19",
      });
    });
  });
});
