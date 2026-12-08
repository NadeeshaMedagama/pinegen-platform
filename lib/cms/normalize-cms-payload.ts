import type { HomeCmsPayload, PricingCmsPayload, FeaturesCmsPayload } from "./types";

/** Raw CMS row before list fields are normalized to arrays. */
export type PricingCmsRawRow = Partial<
  Omit<PricingCmsPayload, "planOverrides" | "pricingFaqs" | "comparisonRows">
> & {
  planOverrides?: unknown;
  pricingFaqs?: unknown;
  comparisonRows?: unknown;
} & Record<string, unknown>;

/**
 * CMS JSON sometimes stores lists as `{ "0": {...}, "1": {...} }` or plan maps as
 * `{ "pro": {...} }`. Normalize to arrays so pricing UI can render CMS content.
 */
export function cmsArrayFromKeyedMap<T>(value: unknown): T[] {
  if (value == null) return [];
  if (Array.isArray(value)) return value as T[];

  if (typeof value !== "object") return [];

  const entries = Object.entries(value as Record<string, unknown>);
  if (!entries.length) return [];

  const allNumericKeys = entries.every(([k]) => /^\d+$/.test(k));
  if (allNumericKeys) {
    return entries
      .sort(([a], [b]) => Number(a) - Number(b))
      .map(([, v]) => v as T);
  }

  return entries.map(([key, v]) => {
    if (v && typeof v === "object" && !Array.isArray(v)) {
      const item = { ...(v as Record<string, unknown>) };
      if (typeof item.id !== "string" || !item.id.trim()) {
        item.id = key;
      }
      return item as T;
    }
    return v as T;
  });
}

export function normalizePricingCmsPayload(
  row: PricingCmsRawRow,
): Partial<PricingCmsPayload> {
  const planOverrides = cmsArrayFromKeyedMap<
    NonNullable<PricingCmsPayload["planOverrides"]>[number]
  >(row.planOverrides);

  const pricingFaqs = cmsArrayFromKeyedMap<
    NonNullable<PricingCmsPayload["pricingFaqs"]>[number]
  >(row.pricingFaqs);

  const rawComparisonRows = cmsArrayFromKeyedMap<
    NonNullable<PricingCmsPayload["comparisonRows"]>[number]
  >(row.comparisonRows);

  const comparisonRows = rawComparisonRows.map((r) => {
    const vals = Array.isArray(r.values) ? r.values : [];
    const hobby = (r.hobby !== undefined ? r.hobby : vals[0]) ?? "";
    const pro = (r.pro !== undefined ? r.pro : vals[1]) ?? "";
    const business = (r.business !== undefined ? r.business : vals[2]) ?? "";
    const enterprise = (r.enterprise !== undefined ? r.enterprise : vals[3]) ?? "";
    return {
      label: r.label ?? "",
      values: [hobby, pro, business, enterprise],
      hobby,
      pro,
      business,
      enterprise,
      ...(r.sectionHeader ? { sectionHeader: true } : {}),
      ...(r.comingSoon ? { comingSoon: true } : {}),
    };
  });

  const {
    planOverrides: _rawPlanOverrides,
    pricingFaqs: _rawPricingFaqs,
    comparisonRows: _rawComparisonRows,
    ...rest
  } = row;

  const out: Partial<PricingCmsPayload> = { ...rest };
  if (planOverrides.length) out.planOverrides = planOverrides;
  if (pricingFaqs.length) out.pricingFaqs = pricingFaqs;
  if (comparisonRows.length) out.comparisonRows = comparisonRows;
  return out;
}

/** Same keyed-map list normalization as pricing (features + landing FAQs). */
export function normalizeHomeCmsPayload(
  row: Partial<HomeCmsPayload> & Record<string, unknown>,
): Partial<HomeCmsPayload> {
  const features = cmsArrayFromKeyedMap<
    NonNullable<HomeCmsPayload["features"]>[number]
  >(row.features);

  const faqs = cmsArrayFromKeyedMap<NonNullable<HomeCmsPayload["faqs"]>[number]>(
    row.faqs,
  );

  const {
    features: _rawFeatures,
    faqs: _rawFaqs,
    ...rest
  } = row;

  const out: Partial<HomeCmsPayload> = { ...rest };
  if (features.length) out.features = features;
  if (faqs.length) out.faqs = faqs;
  return out;
}

/** @deprecated Use `cmsArrayFromKeyedMap` */
export const cmsArrayFromFirebase = cmsArrayFromKeyedMap;

export function normalizeFeaturesCmsPayload(
  row: Partial<FeaturesCmsPayload> & Record<string, unknown>,
): Partial<FeaturesCmsPayload> {
  const sections = cmsArrayFromKeyedMap<
    NonNullable<FeaturesCmsPayload["sections"]>[number]
  >(row.sections).map((s: any) => ({
    ...s,
    isVisible: s.isVisible !== false,
    benefits: Array.isArray(s.benefits) ? s.benefits : s.benefits ? [s.benefits] : undefined,
    steps: Array.isArray(s.steps) ? s.steps : s.steps ? [s.steps] : undefined,
    whyIsItUseful: s.whyIsItUseful || s.coreBenefitsExtra,
  }));

  const {
    sections: _rawSections,
    ...rest
  } = row;

  const out: Partial<FeaturesCmsPayload> = { ...rest };
  if (sections.length) out.sections = sections;
  return out;
}
