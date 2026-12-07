/**
 * PricingDataService: provides USD plan prices with an explicit `source: "live" | "fallback"` flag
 * (spec: A6.5 · A8 · N19).
 *
 * `PricingService.getPricing()` sets `lastUpdated` on its fallback too, so `source` is the only reliable
 * way to tell live `/tier-plan` prices apart from the stale hardcoded fallback ($19 Pro).
 */
import { PricingService, type PricingData, type PricingDataSource } from "@/lib/pricing.service";
import { requestMemo } from "@/lib/schema/core/requestMemo";
import type {
  IPricingDataService,
  PricingDataWithSource,
} from "@/lib/schema/services/interfaces";

export type PricingFetcher = () => Promise<PricingData>;

export class PricingDataService implements IPricingDataService {
  private readonly fetchMemoized: () => Promise<PricingDataWithSource>;

  constructor(fetcher: PricingFetcher = () => PricingService.getPricing()) {
    this.fetchMemoized = requestMemo(async (): Promise<PricingDataWithSource> => {
      const data = await fetcher();
      const source: PricingDataSource = data.source === "live" ? "live" : "fallback";
      return {
        ...data,
        source,
      };
    });
  }

  /** spec: Offer.price · A6.5 · A8 · N19 */
  async getPricing(): Promise<PricingDataWithSource> {
    return this.fetchMemoized();
  }
}
