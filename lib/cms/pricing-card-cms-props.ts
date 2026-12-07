import { ENTERPRISE_PRICING_CONFIG } from "@/config/enterprise-pricing";
import type { PricingPlanCmsOverride } from "./types";

export type PlanFeatureKey = { key: string };

export type PricingCardCmsDerived = {
  features: PlanFeatureKey[];
  customTitle?: string;
  customSubtitle?: string;
  customDescription?: string;
  customFeatureLabels?: Record<string, string>;
};

type TranslateFn = (key: string) => string;

/** Map CMS plan override + defaults into PricingCard props (shared by /pricing and landing). */
export function pricingCardCmsDerived(
  planKey: string,
  ov: PricingPlanCmsOverride | undefined,
  defaultFeatures: PlanFeatureKey[],
  t: TranslateFn,
): PricingCardCmsDerived {
  const cmsFeatureKeys = ov?.featureLines?.length
    ? ov.featureLines.map((_, i) => ({ key: `__cms_${planKey}_${i}` }))
    : null;
  const features = cmsFeatureKeys ?? defaultFeatures;
  const cmsLabelsOnly = ov?.featureLines?.length
    ? Object.fromEntries(
        ov.featureLines.map((line, i) => [`__cms_${planKey}_${i}`, line]),
      )
    : undefined;
  const enterpriseStaticLabels =
    planKey === "enterprise" && !ov?.featureLines?.length
      ? Object.fromEntries(
          ENTERPRISE_PRICING_CONFIG.features.map((f) => [
            f.key,
            t(`plans.enterprise.features.${f.key}`),
          ]),
        )
      : undefined;
  const legacySubtitleParts = [
    ov?.creditsLabel,
    ov?.threadsLabel,
    ov?.supportLabel,
  ].filter((x): x is string => Boolean(x?.trim()));
  const customSubtitle =
    ov?.subtitleLabel?.trim() ||
    (legacySubtitleParts.length > 0
      ? legacySubtitleParts.join(" · ")
      : undefined);

  return {
    features,
    customTitle: ov?.displayName?.trim() || undefined,
    customSubtitle,
    customDescription: ov?.descriptionLabel?.trim() || undefined,
    customFeatureLabels: cmsLabelsOnly ?? enterpriseStaticLabels,
  };
}
