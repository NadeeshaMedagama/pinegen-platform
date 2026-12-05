/**
 * Shared types for FAQ data from Strapi and FAQ page/API.
 */

export interface FAQCategory {
  id: number;
  name: string;
  slug: string;
  order?: number;
}

export interface FAQItem {
  id: number;
  documentId?: string;
  question: string;
  answer: string;
  order?: number | null;
  category?: FAQCategory | { id: number; slug: string; name: string };
}

export interface FAQData {
  categories: FAQCategory[];
  faqsByCategory: Record<string, FAQItem[]>;
}

/** Flat list item for schema building (question + answer only). */
export interface FAQSchemaItem {
  question: string;
  answer: string;
}
