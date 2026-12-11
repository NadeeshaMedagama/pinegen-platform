/**
 * ExchangeRateService: resolves a currency's USD exchange rate and its source (`peg`, `live`, `static`)
 * once per request (spec: A6.5 · A8 · D17 · N20).
 */
import {
  resolveExchangeRate,
  type ExchangeRateResolverDeps,
  type ResolvedExchangeRate,
} from "@/lib/currency/rates.server";
import { requestMemo } from "@/lib/schema/core/requestMemo";
import type { IExchangeRateService } from "@/lib/schema/services/interfaces";

export class ExchangeRateService implements IExchangeRateService {
  private readonly getRateMemoized: (currency: string) => Promise<ResolvedExchangeRate | null>;

  constructor(private readonly deps: ExchangeRateResolverDeps = {}) {
    this.getRateMemoized = requestMemo((currency: string) =>
      resolveExchangeRate(currency, this.deps),
    );
  }

  /** spec: A6.5 · A8 · D17 */
  async getRate(currency: string): Promise<ResolvedExchangeRate | null> {
    const code = (currency || "").trim().toUpperCase();
    if (!code) return null;
    return this.getRateMemoized(code);
  }
}
