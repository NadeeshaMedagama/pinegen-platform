export type { FAQCategory, FAQItem, FAQData, FAQSchemaItem } from "./types";
export { fetchFaqFromStrapi } from "./fetchFaqFromStrapi";
export { fetchFaqFromCms } from "./fetchFaqFromCms";
export { isValidFaqItem, toPlainQuestionText, toPlainText } from "./buildFaqSchema";
export {
  getReferralInlineFaqItems,
  resolveHomeInlineFaqItems,
  resolvePricingInlineFaqItems,
  type InlineFaqSchemaItem,
} from "./inlineFaqDefaults";
