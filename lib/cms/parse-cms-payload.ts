import type { CmsPageKey } from "@/lib/cms/types";
import {
  contactCmsPayloadSchema,
  faqCmsPayloadSchema,
  homeCmsPayloadSchema,
  manualCmsPayloadSchema,
  legalPolicyCmsPayloadSchema,
  pricingCmsPayloadSchema,
  resourcesCmsPayloadSchema,
  featuresCmsPayloadSchema,
} from "@/lib/cms/schemas";

type ParseResult = ReturnType<typeof homeCmsPayloadSchema.safeParse>;

const SCHEMA_BY_PAGE: Record<CmsPageKey, (payload: unknown) => ParseResult> = {
  home: (p) => homeCmsPayloadSchema.safeParse(p),
  pricing: (p) => pricingCmsPayloadSchema.safeParse(p),
  faq: (p) => faqCmsPayloadSchema.safeParse(p),
  contact: (p) => contactCmsPayloadSchema.safeParse(p),
  manual: (p) => manualCmsPayloadSchema.safeParse(p),
  resources: (p) => resourcesCmsPayloadSchema.safeParse(p),
  privacy: (p) => legalPolicyCmsPayloadSchema.safeParse(p),
  terms: (p) => legalPolicyCmsPayloadSchema.safeParse(p),
  refund: (p) => legalPolicyCmsPayloadSchema.safeParse(p),
  features: (p) => featuresCmsPayloadSchema.safeParse(p),
};

export function parseCmsPagePayload(
  page: CmsPageKey,
  payload: unknown,
): ParseResult {
  return SCHEMA_BY_PAGE[page](payload);
}

export function isEditableCmsPage(page: string | null): page is CmsPageKey {
  return (
    page === "home" ||
    page === "pricing" ||
    page === "faq" ||
    page === "contact" ||
    page === "manual" ||
    page === "resources" ||
    page === "privacy" ||
    page === "terms" ||
    page === "refund" ||
    page === "features"
  );
}
