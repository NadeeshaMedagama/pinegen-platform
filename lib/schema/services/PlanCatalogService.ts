/**
 * PlanCatalogService: returns the plans on sale (in rank order) and each card's title for a region
 * (spec: A6.5 · A7 Offer.name · A8 · N17).
 *
 * Rules matching the UI cards (`HomeLandingWithCms.tsx`, `usePricingPlanCmsById.ts`, `PricingCard.tsx`):
 * - Only plans on sale (`getAvailablePricingPlansDetails().availablePlans`, in rank order: Basic, Pro, Business;
 *   Enterprise is disabled today and excluded automatically).
 * - On `/ar`, the page picks ONE list: `homeCms?.planOverrides ?? pricingCms?.planOverrides`. Missing tiers
 *   in a non-null `homeCms.planOverrides` fall through to `messages/ar.json` rather than merging per-plan with `pricingCms`.
 * - Because `normalizeHomeCmsPayload` does not normalize `planOverrides`, overrides may arrive as arrays OR
 *   keyed maps (`{ "pro": {...} }`, `{ "0": {...} }`), so `cmsArrayFromKeyedMap` is applied just like the page hook.
 */
import {
  getAvailablePricingPlansDetails,
  type PricingPlanId,
} from "@/app/lib/centralizedPricingPlans";
import { regions, type RegionCode } from "@/config/regions";
import { getHomeCms } from "@/lib/cms/load-home";
import { getPricingCms } from "@/lib/cms/load-pricing";
import { cmsArrayFromKeyedMap } from "@/lib/cms/normalize-cms-payload";
import { pricingCardCmsDerived } from "@/lib/cms/pricing-card-cms-props";
import { seedPricingFromMessages } from "@/lib/cms/seed-from-messages";
import type {
  HomeCmsPayload,
  PricingCmsPayload,
  PricingPlanCmsOverride,
} from "@/lib/cms/types";
import type {
  IPlanCatalogService,
  PlanCatalogEntry,
  PlanCatalogOptions,
  PlanOverridesInput,
} from "@/lib/schema/services/interfaces";

const HARD_DEFAULT_TITLES: Readonly<Record<PricingPlanId, string>> = {
  hobby: "Basic",
  pro: "Pro",
  business: "Business",
  enterprise: "Enterprise",
};

export interface PlanCatalogServiceDeps {
  readonly loadPricingCms?: (locale: string) => Promise<Partial<PricingCmsPayload> | null>;
  readonly loadHomeCms?: (locale: string) => Promise<Partial<HomeCmsPayload> | null>;
}

function normalizeLocaleForRegion(region: RegionCode | string): string {
  const trimmed = (region || "global").trim().toLowerCase();
  if (trimmed === "global" || trimmed === "") return "en";
  return trimmed;
}

function normalizeOverridesList(
  overrides: PlanOverridesInput | undefined,
): PricingPlanCmsOverride[] {
  return cmsArrayFromKeyedMap<PricingPlanCmsOverride>(overrides);
}

function findOverride(
  overrides: readonly PricingPlanCmsOverride[],
  planId: PricingPlanId,
): PricingPlanCmsOverride | undefined {
  return overrides.find((item) => item?.id === planId);
}

function defaultMessageTitle(locale: string, planId: PricingPlanId): string {
  const seededLocale = seedPricingFromMessages(locale);
  const localeOverrides = normalizeOverridesList(seededLocale.planOverrides);
  const fromLocale = findOverride(localeOverrides, planId)?.displayName?.trim();
  if (fromLocale) return fromLocale;

  const seededEn = seedPricingFromMessages("en");
  const enOverrides = normalizeOverridesList(seededEn.planOverrides);
  const fromEn = findOverride(enOverrides, planId)?.displayName?.trim();
  return fromEn || HARD_DEFAULT_TITLES[planId];
}

export class PlanCatalogService implements IPlanCatalogService {
  private readonly loadPricingCms: (locale: string) => Promise<Partial<PricingCmsPayload> | null>;
  private readonly loadHomeCms: (locale: string) => Promise<Partial<HomeCmsPayload> | null>;

  constructor(deps: PlanCatalogServiceDeps = {}) {
    this.loadPricingCms = deps.loadPricingCms ?? getPricingCms;
    this.loadHomeCms = deps.loadHomeCms ?? getHomeCms;
  }

  /**
   * Synchronously resolve the plans on sale and their card titles from already-loaded CMS overrides
   * and message defaults (spec: Offer.name · A6.5 · A8 · N17).
   */
  resolveAvailablePlans(
    region: RegionCode | string,
    options: PlanCatalogOptions = {},
  ): readonly PlanCatalogEntry[] {
    const normalizedRegion = (region || "global").trim().toLowerCase();
    const isAr = normalizedRegion === "ar";
    const locale = normalizeLocaleForRegion(
      (normalizedRegion as RegionCode) in regions
        ? (normalizedRegion as RegionCode)
        : normalizedRegion,
    );

    // Match HomeLandingWithCms.tsx:72 — one active overrides list, not a per-plan merge
    const selectedRawOverrides = isAr
      ? (options.homePlanOverrides ?? options.pricingPlanOverrides)
      : options.pricingPlanOverrides;
    const overrides = normalizeOverridesList(selectedRawOverrides);

    const { availablePlans } = getAvailablePricingPlansDetails();

    return availablePlans.map((plan) => {
      const ov = findOverride(overrides, plan.id);
      const customTitle = pricingCardCmsDerived(
        plan.id,
        ov,
        [],
        () => "",
      ).customTitle;

      const title = customTitle ?? defaultMessageTitle(locale, plan.id);

      return {
        id: plan.id,
        rank: plan.rank,
        title,
      };
    });
  }

  /**
   * Load CMS plan overrides (if not already provided in `options`) and return the available plans in rank order
   * (spec: Offer.name · A6.5 · A8 · N17).
   */
  async getAvailablePlans(
    region: RegionCode | string,
    options: PlanCatalogOptions = {},
  ): Promise<readonly PlanCatalogEntry[]> {
    const normalizedRegion = (region || "global").trim().toLowerCase();
    const isAr = normalizedRegion === "ar";
    const locale = normalizeLocaleForRegion(normalizedRegion);

    let homePlanOverrides = options.homePlanOverrides;
    let pricingPlanOverrides = options.pricingPlanOverrides;

    if (isAr && homePlanOverrides === undefined) {
      try {
        const homeCms = await this.loadHomeCms("ar");
        homePlanOverrides = (homeCms?.planOverrides as PlanOverridesInput | undefined) ?? null;
      } catch {
        homePlanOverrides = null;
      }
    }

    const needsPricingOverrides =
      pricingPlanOverrides === undefined && (!isAr || homePlanOverrides == null);

    if (needsPricingOverrides) {
      try {
        const pricingCms = await this.loadPricingCms(locale);
        pricingPlanOverrides =
          (pricingCms?.planOverrides as PlanOverridesInput | undefined) ?? null;
      } catch {
        pricingPlanOverrides = null;
      }
    }

    return this.resolveAvailablePlans(region, {
      pricingPlanOverrides,
      homePlanOverrides,
    });
  }
}
