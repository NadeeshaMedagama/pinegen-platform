import {
  faqCmsPayloadToFaqData,
  faqDataToCmsPayload,
} from "@/lib/cms/faq-cms-transform";
import type { FAQData } from "@/lib/faq/types";

describe("faq-cms-transform", () => {
  const sample: FAQData = {
    categories: [
      { id: 1, name: "About PineGen AI", slug: "about", order: 0 },
      { id: 2, name: "Pricing", slug: "pricing", order: 1 },
    ],
    faqsByCategory: {
      about: [
        {
          id: 10,
          question: "How does it work?",
          answer: "Describe your idea.",
          order: 0,
        },
      ],
      pricing: [],
    },
  };

  it("round-trips Strapi-shaped data through CMS payload", () => {
    const payload = faqDataToCmsPayload(sample);
    const restored = faqCmsPayloadToFaqData(payload);
    expect(restored?.categories).toHaveLength(2);
    expect(restored?.faqsByCategory.about).toHaveLength(1);
    expect(restored?.faqsByCategory.about[0]?.question).toBe("How does it work?");
  });
});
