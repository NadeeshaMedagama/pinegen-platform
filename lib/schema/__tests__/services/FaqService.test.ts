/** @jest-environment node */
/**
 * Unit tests for FaqService: all 6 sets, D3 owner rule, S1 hub initial category, and S25 plain text.
 */
import type { FAQData } from "@/lib/faq/types";
import { FaqService } from "@/lib/schema/services/FaqService";

describe("FaqService (D3 · S1 · S13 · S25)", () => {
  it("strips HTML and Markdown via toPlainText and preserves rawAnswer", () => {
    const faq = new FaqService();
    const normalized = faq.normalizeItems([
      {
        question: "<p>What is <b>PineGen AI</b>?</p>",
        answer:
          "<p>Build **Pine Script** strategies with [TradingView](https://tradingview.com).</p><script>alert(1)</script>",
      },
      {
        question: "Hidden question",
        answer: "Should not appear",
        isVisible: false,
      },
      {
        question: "Empty HTML answer",
        answer: "<p>  </p>",
      },
    ]);

    expect(normalized).toHaveLength(1);
    expect(normalized[0].question).toBe("What is PineGen AI?");
    expect(normalized[0].answer).toBe("Build Pine Script strategies with TradingView.");
    expect(normalized[0].rawAnswer).toContain("**Pine Script**");
  });

  it("keeps the question number the writer typed, like the visible FAQ (DECISIONS PR-13)", () => {
    const faq = new FaqService();
    const normalized = faq.normalizeItems([
      { Question: "1. Is Pine Script AI reliable?", Answer: "1. Yes.\n2. When used correctly." },
      { Question: "2) Why does `request.security()` repaint?", Answer: "Use **lookahead_off**." },
      { Question: "**Q3. Why does my scanner fail?**", Answer: "Too many symbols." },
    ]);

    expect(normalized.map((item) => item.question)).toEqual([
      "1. Is Pine Script AI reliable?",
      "2) Why does request.security() repaint?",
      "Q3. Why does my scanner fail?",
    ]);
    // Answers still use toPlainText: list markers inside an answer are Markdown, not question numbers.
    expect(normalized[0].answer).toBe("Yes. When used correctly.");
  });

  it("applies the D3 owner rule for home FAQs across global, US, English-copy, translated, and fallback regions", async () => {
    let homeCalls = 0;
    const globalFaqs = [
      { question: "Global Q1?", answer: "Global A1." },
    ];
    const faq = new FaqService({
      loadHomeWithMeta: async (locale) => {
        homeCalls++;
        if (locale === "tr") {
          return {
            payload: { faqs: [{ question: "Türkçe S1?", answer: "Türkçe C1." }] },
            meta: { requestedLocale: "tr", servedLocale: "tr", isFallback: false },
          };
        }
        if (locale === "sa") {
          // Simulates /sa falling back to global English CMS
          return {
            payload: { faqs: globalFaqs },
            meta: { requestedLocale: "sa", servedLocale: "en", isFallback: true },
          };
        }
        if (locale === "us") {
          // Uses default US_HOME_FAQS when CMS faqs omitted
          return {
            payload: {},
            meta: { requestedLocale: "us", servedLocale: "us", isFallback: false },
          };
        }
        return {
          payload: { faqs: globalFaqs },
          meta: { requestedLocale: locale, servedLocale: "en", isFallback: locale !== "en" },
        };
      },
    });

    const globalRes = await faq.resolve({ set: "home", region: "global" });
    expect(globalRes.ownsFaq).toBe(true);
    expect(homeCalls).toBe(1);

    // Passing explicit rawItems for global avoids fetching Home CMS again
    const explicitGlobal = await faq.resolve({
      set: "home",
      region: "global",
      rawItems: globalFaqs,
    });
    expect(explicitGlobal.ownsFaq).toBe(true);
    expect(homeCalls).toBe(1);

    // UK repeats global English copy → ownsFaq: false
    const ukRes = await faq.resolve({ set: "home", region: "uk" });
    expect(ukRes.ownsFaq).toBe(false);

    // /sa falling back to global English row → ownsFaq: false
    const saRes = await faq.resolve({ set: "home", region: "sa" });
    expect(saRes.ownsFaq).toBe(false);

    // /us has distinct US_HOME_FAQS → ownsFaq: true
    const usRes = await faq.resolve({ set: "home", region: "us" });
    expect(usRes.ownsFaq).toBe(true);
    expect(usRes.items[0].question).toContain("USA");

    // /tr has translated Turkish FAQ → ownsFaq: true
    const trRes = await faq.resolve({ set: "home", region: "tr" });
    expect(trRes.ownsFaq).toBe(true);
    expect(trRes.items[0].question).toBe("Türkçe S1?");
  });

  it("handles pricing and contact FAQs under D3 including keyed-map inputs", async () => {
    const sharedPricingFaqs = [{ question: "Pricing Q?", answer: "Pricing A." }];
    const faq = new FaqService({
      loadPricingWithMeta: async (locale) => ({
        payload: {
          pricingFaqs:
            locale === "fr"
              ? [{ question: "Question prix ?", answer: "Réponse prix." }]
              : ({ "0": sharedPricingFaqs[0] } as unknown as NonNullable<unknown[]>),
        } as Partial<import("@/lib/cms/types").PricingCmsPayload>,
        meta: { requestedLocale: locale, servedLocale: locale, isFallback: false },
      }),
      loadContactWithMeta: async (locale) => ({
        payload: {
          faqItems:
            locale === "us"
              ? [{ question: "Contact US?", answer: "Call or chat.", isVisible: true }]
              : [{ question: "Contact Global?", answer: "Use form.", isVisible: true }],
        },
        meta: { requestedLocale: locale, servedLocale: locale, isFallback: false },
      }),
    });

    expect((await faq.resolve({ set: "pricing", region: "global" })).ownsFaq).toBe(true);
    expect((await faq.resolve({ set: "pricing", region: "uk" })).ownsFaq).toBe(false);
    expect((await faq.resolve({ set: "pricing", region: "fr" })).ownsFaq).toBe(true);

    expect((await faq.resolve({ set: "contact", region: "global" })).ownsFaq).toBe(true);
    expect((await faq.resolve({ set: "contact", region: "au" })).ownsFaq).toBe(false);
    expect((await faq.resolve({ set: "contact", region: "us" })).ownsFaq).toBe(true);
  });

  it("returns only the initial loaded category on FAQ hub pages (S1) and checks ownership (D3)", async () => {
    const enHub: FAQData = {
      categories: [
        { id: 1, name: "Empty Cat", slug: "empty", order: 0 },
        { id: 2, name: "Getting Started", slug: "getting-started", order: 1 },
        { id: 3, name: "Billing", slug: "billing", order: 2 },
      ],
      faqsByCategory: {
        empty: [],
        "getting-started": [
          { id: 10, question: "First cat Q1?", answer: "<p>First cat A1.</p>" },
        ],
        billing: [
          { id: 20, question: "Second cat Q2?", answer: "Not rendered at load." },
        ],
      },
    };
    const frHub: FAQData = {
      categories: [{ id: 1, name: "Débuter", slug: "getting-started", order: 0 }],
      faqsByCategory: {
        "getting-started": [{ id: 1, question: "Comment commencer ?", answer: "Créez un compte." }],
      },
    };

    const faq = new FaqService({
      loadHubWithMeta: async (locale) => ({
        payload: locale === "fr" ? frHub : enHub,
        meta: {
          requestedLocale: locale,
          servedLocale: locale === "fr" ? "fr" : "en",
          isFallback: locale !== "en" && locale !== "fr",
        },
      }),
    });

    const globalHub = await faq.resolve({ set: "hub", region: "global" });
    expect(globalHub.initialCategorySlug).toBe("getting-started");
    expect(globalHub.items).toEqual([
      {
        id: "10",
        question: "First cat Q1?",
        answer: "First cat A1.",
        rawAnswer: "<p>First cat A1.</p>",
      },
    ]);
    expect(globalHub.ownsFaq).toBe(true);

    const caHub = await faq.resolve({ set: "hub", region: "ca" });
    expect(caHub.ownsFaq).toBe(false);

    const frResolved = await faq.resolve({ set: "hub", region: "fr" });
    expect(frResolved.ownsFaq).toBe(true);
  });

  it("resolves referral and post FAQ sets as always owned when non-empty", async () => {
    const faq = new FaqService();
    const referral = await faq.resolve({ set: "referral", region: "global" });
    expect(referral.ownsFaq).toBe(true);
    expect(referral.items.length).toBeGreaterThan(0);

    const post = await faq.resolve({
      set: "post",
      rawItems: [{ Question: "Post **Q**?", Answer: "Use `v6` on [TradingView](https://tradingview.com)." }],
    });
    expect(post.ownsFaq).toBe(true);
    expect(post.items).toEqual([
      {
        question: "Post Q?",
        answer: "Use v6 on TradingView.",
        rawAnswer: "Use `v6` on [TradingView](https://tradingview.com).",
      },
    ]);
  });
});
