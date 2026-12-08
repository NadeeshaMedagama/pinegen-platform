export type PaddlePlanType = "pro" | "business" | "enterprise";
export type PaddleBillingType = "monthly" | "yearly";

/**
 * Normalize plan from query/body strings. Unknown or empty values default to "pro"
 * only when no valid tier is recognized - trim whitespace so "enterprise " still matches.
 */
export function normalizePaddlePlanParam(
  raw: string | undefined | null,
): PaddlePlanType {
  const p = String(raw ?? "")
    .toLowerCase()
    .trim();
  if (p === "enterprise") return "enterprise";
  if (p === "business") return "business";
  if (p === "pro") return "pro";
  return "pro";
}

const PADDLE_PRICE_MAP: Record<string, string> = {
  // Pro plan (live)
  "pro:monthly": "pri_01kkv0vfs6qe60zrr4mqvxj0c2",
  "pro:yearly": "pri_01kkv0x35tkmr0s1ah8hec8ba5",
  // Business plan (live)
  "business:monthly": "pri_01kkv112911yve96y8g732q2t9",
  "business:yearly": "pri_01kkv14dm4rhp0rn73jqjpcgx0",
  // Enterprise plan (live)
  "enterprise:monthly": "pri_01knv8ckkn3r5dmb307ckrgmaf",
  "enterprise:yearly": "pri_01knv8ee8ezp9d6e5gdeqyhhvx",
};

export function getPaddlePriceId(
  planType: PaddlePlanType,
  billingType: PaddleBillingType,
): string | null {
  const key = `${planType}:${billingType}`;
  return PADDLE_PRICE_MAP[key] ?? null;
}
