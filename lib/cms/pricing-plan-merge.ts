import { pricingPlanDescriptionDefault } from "@/lib/cms/pricing-description-defaults";
import type { PricingCmsPayload, PricingPlanCmsOverride } from "@/lib/cms/types";

function mergePlanOverride(
  defaults: PricingPlanCmsOverride,
  saved: PricingPlanCmsOverride,
): PricingPlanCmsOverride {
  const merged = {
    ...defaults,
    ...saved,
  };

  if (!merged.descriptionLabel?.trim()) {
    merged.descriptionLabel =
      defaults.descriptionLabel?.trim() ||
      pricingPlanDescriptionDefault(saved.id ?? defaults.id) ||
      undefined;
  }

  return merged;
}

export function mergePricingCmsPayload(
  defaults: Partial<PricingCmsPayload>,
  saved: Partial<PricingCmsPayload>,
): Partial<PricingCmsPayload> {
  const merged: Partial<PricingCmsPayload> = { ...defaults, ...saved };
  const stringFallbackKeys = [
    "pricingSectionTitle",
    "pricingSectionDescription",
    "pricingComparisonTitle",
    "pricingComparisonSubtitle",
    "pricingComparisonUsageAccessLabel",
    "startBuildingSectionTitle",
    "startBuildingSectionDescription",
    "startBuildingSectionCtaText",
  ] as const;

  for (const key of stringFallbackKeys) {
    if (!merged[key]?.trim() && defaults[key]?.trim()) {
      merged[key] = defaults[key];
    }
  }

  const byId = new Map<string, PricingPlanCmsOverride>();

  for (const item of defaults.planOverrides ?? []) {
    if (item.id) byId.set(item.id, item);
  }

  for (const item of saved.planOverrides ?? []) {
    if (!item.id) continue;
    const existing = byId.get(item.id);
    byId.set(
      item.id,
      mergePlanOverride(existing ?? { id: item.id }, item),
    );
  }

  if (byId.size) {
    merged.planOverrides = Array.from(byId.values());
  }

  if (saved.comparisonRows !== undefined) {
    merged.comparisonRows = saved.comparisonRows;
  } else if (defaults.comparisonRows !== undefined) {
    merged.comparisonRows = defaults.comparisonRows;
  }

  return merged;
}
