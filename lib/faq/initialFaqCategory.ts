/**
 * Shared helper for picking the FAQ hub category rendered at initial load.
 * Imported by both `FAQPageContent.tsx` (client UI) and `FaqService.ts` (server schema)
 * so the schema questions always match the questions rendered at load (spec: S1).
 */
import type { FAQData, FAQItem } from "@/lib/faq/types";

export function getInitialFaqCategorySlug(
  data: Pick<FAQData, "categories" | "faqsByCategory"> | null | undefined,
): string | undefined {
  if (!data?.categories?.length) return undefined;
  const firstWithFaqs = data.categories.find(
    (cat) => (data.faqsByCategory?.[cat.slug]?.length ?? 0) > 0,
  );
  return (firstWithFaqs ?? data.categories[0])?.slug;
}

export function getInitialFaqCategoryItems(
  data: Pick<FAQData, "categories" | "faqsByCategory"> | null | undefined,
): readonly FAQItem[] {
  const slug = getInitialFaqCategorySlug(data);
  if (!slug) return [];
  return data?.faqsByCategory?.[slug] ?? [];
}
