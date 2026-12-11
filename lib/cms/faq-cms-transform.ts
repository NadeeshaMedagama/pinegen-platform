import type { FAQCategory, FAQData, FAQItem } from "@/lib/faq/types";
import type { FaqCmsItem, FaqCmsPayload } from "@/lib/cms/types";

/** Convert stored CMS FAQ payload into the shape consumed by FAQPageContent. */
export function faqCmsPayloadToFaqData(
  payload: Partial<FaqCmsPayload> | null | undefined,
): FAQData | null {
  if (!payload) return null;

  const categories = (payload.categories ?? [])
    .filter((c) => c.isVisible !== false && c.name?.trim() && c.slug?.trim())
    .map((c, index) => ({
      id: index + 1,
      name: c.name.trim(),
      slug: c.slug.trim().toLowerCase(),
      order: c.order ?? index,
    }))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  if (!categories.length) return null;

  const faqsByCategory: Record<string, FAQItem[]> = {};
  for (const cat of categories) faqsByCategory[cat.slug] = [];

  const rawItems = payload.items ?? legacyItemsFromFlatFaqs(payload.faqs);
  const sortedItems = [...rawItems]
    .filter((item) => item.isVisible !== false)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  let nextId = 1;
  for (const item of sortedItems) {
    const slug = item.categorySlug?.trim().toLowerCase();
    if (!slug || !faqsByCategory[slug]) continue;
    const question = item.question?.trim();
    const answer = item.answer?.trim();
    if (!question || !answer) continue;

    const category = categories.find((c) => c.slug === slug);
    faqsByCategory[slug].push({
      id: nextId++,
      question,
      answer,
      order: item.order ?? null,
      category,
    });
  }

  const hasAny = Object.values(faqsByCategory).some((list) => list.length > 0);
  if (!hasAny) return null;

  return { categories, faqsByCategory };
}

/** @deprecated Pre-migration flat `faqs` array without categories. */
function legacyItemsFromFlatFaqs(
  faqs: FaqCmsPayload["faqs"],
): FaqCmsItem[] {
  if (!faqs?.length) return [];
  return faqs.map((f, i) => ({
    question: f.question,
    answer: f.answer,
    categorySlug: "general",
    order: f.order ?? i,
    isVisible: f.isVisible,
  }));
}

/** Strapi export / grouped FAQData → CMS storage payload. */
export function faqDataToCmsPayload(
  data: FAQData,
  meta?: Pick<FaqCmsPayload, "metaTitle" | "metaDescription" | "h1" | "introText">,
): FaqCmsPayload {
  const categories = data.categories.map((c) => ({
    name: c.name,
    slug: c.slug,
    order: c.order,
    isVisible: true,
  }));

  const items: FaqCmsItem[] = [];
  for (const cat of data.categories) {
    const list = data.faqsByCategory[cat.slug] ?? [];
    for (const faq of list) {
      items.push({
        question: faq.question,
        answer: faq.answer,
        categorySlug: cat.slug,
        order: faq.order ?? undefined,
        isVisible: true,
      });
    }
  }

  return {
    metaTitle: meta?.metaTitle,
    metaDescription: meta?.metaDescription,
    h1: meta?.h1 ?? "FAQ",
    introText: meta?.introText,
    categories,
    items,
  };
}
