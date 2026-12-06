/** @jest-environment node */
/**
 * Unit tests for the currency converter and server exchange-rate resolver (spec: A8 · D17 · N20).
 */
import { convertPrice, formatPrice } from "@/lib/currency";
import {
  FRANKFURTER_API,
  PEGGED_EXCHANGE_RATES,
  STATIC_BUILD_EXCHANGE_RATES,
  getExchangeRate,
  resolveExchangeRate,
  type FetchLike,
} from "@/lib/currency/rates.server";
import { createInMemoryLogger } from "@/lib/schema/core/logger";

describe("lib/currency/convert (pure)", () => {
  it("rounds prices under 10 to 0.1, under 100 to whole numbers, and 100+ to the nearest 5", () => {
    expect(convertPrice(0, 0.76038)).toBe(0);
    expect(convertPrice(9, 0.76038)).toBe(6.8);
    expect(convertPrice(39, 0.76038)).toBe(30);
    expect(convertPrice(375, 0.76038)).toBe(285);
    expect(convertPrice(39, 50.413)).toBe(1965);
    expect(convertPrice(39, 3.75)).toBe(145);
    expect(convertPrice(39, 3.6725)).toBe(145);
  });

  it("formats converted prices with the currency symbol", () => {
    expect(formatPrice(30, "£")).toBe("£ 30");
    expect(formatPrice(145, "AED")).toBe("AED 145");
  });
});

describe("lib/currency/rates.server", () => {
  it("never calls fetch for AED, SAR or USD (official pegs: AED 3.6725, SAR 3.75)", async () => {
    const fetchFn: FetchLike = jest.fn(() => {
      throw new Error("fetch must not be called for pegged currencies");
    });
    const logger = createInMemoryLogger();

    const aed = await resolveExchangeRate("aed", {
      fetchFn,
      logger,
      isStaticBuild: () => false,
    });
    const sar = await resolveExchangeRate("SAR", {
      fetchFn,
      logger,
      isStaticBuild: () => false,
    });
    const usdRate = await getExchangeRate("USD", {
      fetchFn,
      logger,
      isStaticBuild: () => false,
    });

    expect(aed).toEqual({
      currency: "AED",
      rate: PEGGED_EXCHANGE_RATES.AED,
      source: "peg",
    });
    expect(aed?.rate).toBe(3.6725);
    expect(sar).toEqual({
      currency: "SAR",
      rate: PEGGED_EXCHANGE_RATES.SAR,
      source: "peg",
    });
    expect(sar?.rate).toBe(3.75);
    expect(usdRate).toBe(1);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("fetches from api.frankfurter.dev/v1 with a timeout signal and 24-hour revalidation", async () => {
    const calls: Array<{ url: string; init?: RequestInit & { next?: { revalidate?: number } } }> = [];

    const fetchFn: FetchLike = jest.fn(async (url, init) => {
      calls.push({ url, init });
      return {
        ok: true,
        status: 200,
        async json() {
          return {
            amount: 1.0,
            base: "USD",
            date: "2026-11-19",
            rates: { GBP: 0.76038 },
          };
        },
      };
    });

    const logger = createInMemoryLogger();
    const now = () => new Date("2026-11-20T10:00:00.000Z");

    const resolved = await resolveExchangeRate("GBP", {
      fetchFn,
      logger,
      now,
      isStaticBuild: () => false,
    });

    expect(resolved).toEqual({
      currency: "GBP",
      rate: 0.76038,
      source: "live",
      rateDate: "2026-11-19",
    });
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe(`${FRANKFURTER_API}/latest?base=USD&symbols=GBP`);
    expect(calls[0].init?.signal).toBeDefined();
    expect(calls[0].init?.next).toEqual({ revalidate: 86400 });
  });

  it("falls through static → null when the API fails", async () => {
    const failingFetch: FetchLike = jest.fn(async () => ({
      ok: false,
      status: 503,
      async json() {
        return {};
      },
    }));

    const logger = createInMemoryLogger();

    // 1. Known currency (TRY, GBP) → falls back to static table and logs error
    const tryResult = await resolveExchangeRate("TRY", {
      fetchFn: failingFetch,
      logger,
      isStaticBuild: () => false,
    });
    expect(tryResult).toEqual({
      currency: "TRY",
      rate: STATIC_BUILD_EXCHANGE_RATES.TRY,
      source: "static",
    });
    expect(logger.find("error", "using static fallback exchange rate for TRY")).toBeDefined();

    logger.clear();
    const gbpResult = await resolveExchangeRate("GBP", {
      fetchFn: failingFetch,
      logger,
      isStaticBuild: () => false,
    });
    expect(gbpResult).toEqual({
      currency: "GBP",
      rate: STATIC_BUILD_EXCHANGE_RATES.GBP,
      source: "static",
    });
    expect(logger.find("error", "using static fallback exchange rate for GBP")).toBeDefined();

    // 2. Unknown currency (not in static table) → returns null
    logger.clear();
    const unknownResult = await resolveExchangeRate("INR", {
      fetchFn: failingFetch,
      logger,
      isStaticBuild: () => false,
    });
    expect(unknownResult).toBeNull();
    expect(
      await getExchangeRate("INR", {
        fetchFn: failingFetch,
        logger,
        isStaticBuild: () => false,
      }),
    ).toBeNull();
  });

  it("handles a fetch timeout cleanly by falling back to the static rate", async () => {
    const timeoutFetch: FetchLike = jest.fn(async () => {
      const timeoutError = new Error("The operation was aborted due to timeout");
      timeoutError.name = "TimeoutError";
      throw timeoutError;
    });

    const logger = createInMemoryLogger();

    const resolved = await resolveExchangeRate("GBP", {
      fetchFn: timeoutFetch,
      logger,
      isStaticBuild: () => false,
    });

    expect(resolved).toEqual({
      currency: "GBP",
      rate: STATIC_BUILD_EXCHANGE_RATES.GBP,
      source: "static",
    });
    expect(logger.find("error", "TimeoutError")).toBeDefined();
  });

  it("uses the static table during static builds without calling fetch, and returns null for unknown currencies", async () => {
    const fetchFn: FetchLike = jest.fn(() => {
      throw new Error("fetch must not run during static builds");
    });

    const tr = await resolveExchangeRate("TRY", {
      fetchFn,
      isStaticBuild: () => true,
    });
    const unknown = await resolveExchangeRate("INR", {
      fetchFn,
      isStaticBuild: () => true,
    });

    expect(tr).toEqual({
      currency: "TRY",
      rate: STATIC_BUILD_EXCHANGE_RATES.TRY,
      source: "static",
    });
    expect(tr?.rate).toBe(50.413);
    expect(unknown).toBeNull();
    expect(fetchFn).not.toHaveBeenCalled();
  });
});
