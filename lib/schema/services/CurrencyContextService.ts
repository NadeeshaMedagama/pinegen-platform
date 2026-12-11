/**
 * CurrencyContextService: builds the page's currency context once per request for both the UI price cards
 * and the schema platform by delegating to `buildPricingCurrencyContext` (spec: A6.5 · A8 · D6 · D17 · N21).
 */
import { buildPricingCurrencyContext } from "@/app/components/pricing/pricingCurrencyContext";
import type { RegionCode } from "@/config/regions";
import { requestMemo } from "@/lib/schema/core/requestMemo";
import { ExchangeRateService } from "@/lib/schema/services/ExchangeRateService";
import type {
  CurrencyContext,
  ICurrencyContextService,
  IExchangeRateService,
} from "@/lib/schema/services/interfaces";

export class CurrencyContextService implements ICurrencyContextService {
  private readonly forRegionMemoized: (region: string) => Promise<CurrencyContext | null>;

  constructor(
    private readonly exchangeRateService: IExchangeRateService = new ExchangeRateService(),
  ) {
    this.forRegionMemoized = requestMemo((region: string) =>
      buildPricingCurrencyContext(region, {
        getRate: (currency) => this.exchangeRateService.getRate(currency),
      }),
    );
  }

  /** spec: AggregateOffer.priceCurrency · AggregateOffer.description · A6.5 · A8 · D6 */
  async forRegion(region: RegionCode | string): Promise<CurrencyContext | null> {
    const normalized = (region || "global").trim().toLowerCase();
    return this.forRegionMemoized(normalized);
  }
}
