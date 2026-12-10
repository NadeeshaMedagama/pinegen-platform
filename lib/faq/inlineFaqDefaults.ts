import { isPricingPlanAvailable } from "@/app/lib/centralizedPricingPlans";
import enMessages from "@/messages/en.json";
import { isValidFaqItem } from "./buildFaqSchema";

export type InlineFaqSchemaItem = {
  question: string;
  answer: string;
};

const LOGIN_URL = "https://www.pinegen.ai/login";

const US_HOME_FAQS: InlineFaqSchemaItem[] = [
  {
    question: "What is PineGen AI in USA?",
    answer:
      "PineGen AI is an AI-powered Pine Script generator for TradingView built for users in the United States who want to create strategies faster. It helps you generate code, refine strategy logic, fix errors, and prepare TradingView strategies for backtesting with a simpler no-code approach.",
  },
  {
    question: "Is this Pine Script AI free?",
    answer: `PineGen AI offers a free plan that allows users to try the platform at no cost. Using the free version, you can generate and test only a few trading scripts before hitting usage caps. To access more advanced capabilities, upgrade to a paid subscription plan. Get Started for free: ${LOGIN_URL}`,
  },
  {
    question: "Can AI help create Pine Script for TradingView?",
    answer:
      "Yes, AI can help create Pine Script for TradingView, and PineGen AI is built to make that process easier for users in the United States. It works as a Pine Script AI generator that helps you turn a trading idea into TradingView strategy code faster with a no-code workflow.",
  },
  {
    question: "Is Pine Script hard to learn?",
    answer:
      "Pine Script can feel difficult at first, especially for beginners learning strategy logic, syntax, and TradingView rules. PineGen AI makes that easier by helping you create Pine Script strategies from plain-English prompts, understand the code more clearly, and improve your strategy faster.",
  },
  {
    question: "Can I use AI to predict trades?",
    answer:
      "Not exactly. PineGen AI helps you create, refine, and backtest Pine Script strategies for TradingView, but it does not guarantee winning trades or predict the market with certainty. It is best used to test trading ideas, improve strategy logic, and support better decision-making.",
  },
  {
    question: "What is the best AI pine script code generator for tradingview?",
    answer:
      "PineGen AI is built to be a strong option for TradingView users who want to create Pine Script strategies faster. It helps users with features that matter most to strategy builders, including instant code generation, live chart preview, backtesting summary, code explanation, prompt builder, chat continuation, and thread management.",
  },
  {
    question: "Which Pine Script version does TradingView support?",
    answer:
      "TradingView currently uses Pine Script v6, and PineGen AI also uses Pine Script v6 to generate code. This helps users build and improve TradingView strategies using the latest Pine Script environment.",
  },
  {
    question: "Can I backtest strategies created by AI?",
    answer:
      "Yes, PineGen AI helps you create Pine Script strategies for TradingView and review them with backtesting support, so you can see how a strategy performs before making changes. This makes it easier to evaluate results, spot areas to improve, and refine your strategy with more confidence.",
  },
  {
    question: "Can AI fix or debug Pine Script code?",
    answer:
      "Yes, PineGen AI can help you fix and debug Pine Script code by making errors easier to spot and strategy logic easier to refine. It helps you improve TradingView strategies faster with AI-generated code, clearer explanations, and simpler updates.",
  },
  {
    question: "Is Pine Script AI suitable for beginners?",
    answer:
      "Yes, PineGen AI is suitable for beginners because it provides a no-code workflow to create Pine Script strategies using simple English prompts, making it easier to get started and learn.",
  },
];

function cleanItems(items: InlineFaqSchemaItem[]): InlineFaqSchemaItem[] {
  return items
    .map((item) => ({
      question: item.question?.trim() || "",
      answer: item.answer?.trim() || "",
    }))
    .filter(isValidFaqItem);
}

export function resolveHomeInlineFaqItems(
  locale: string,
  cmsFaqs?: InlineFaqSchemaItem[] | null,
): InlineFaqSchemaItem[] {
  const cmsItems = cleanItems(cmsFaqs ?? []);
  if (cmsItems.length) return cmsItems;

  if (locale.trim().toLowerCase() === "us") return US_HOME_FAQS;

  return cleanItems(
    Object.values(enMessages.FAQ.items).map((item) => ({
      question: item.question,
      answer:
        item.question === enMessages.FAQ.items.freePineGen.question
          ? `${item.answer}${LOGIN_URL}`
          : item.answer,
    })),
  );
}

export function resolvePricingInlineFaqItems(
  cmsFaqs?: InlineFaqSchemaItem[] | null,
): InlineFaqSchemaItem[] {
  const cmsItems = cleanItems(cmsFaqs ?? []);
  if (cmsItems.length) return cmsItems;

  const faq = enMessages.Pricing.faqSection;
  const includeEnterprise = isPricingPlanAvailable("enterprise");
  const items: InlineFaqSchemaItem[] = [
    { question: faq.creditsAndReset.question, answer: faq.creditsAndReset.answer },
    {
      question: faq.freeTierAvailability.question,
      answer: [
        faq.freeTierAvailability.answer1,
        faq.freeTierAvailability.answer2,
        includeEnterprise
          ? faq.freeTierAvailability.answer3
          : faq.freeTierAvailability.answerWithoutEnterprise,
      ].join(" "),
    },
    {
      question: faq.starterPlanDetails.question,
      answer: [
        faq.starterPlanDetails.answer1,
        faq.starterPlanDetails.answer2,
        faq.starterPlanDetails.answer3,
      ].join(" "),
    },
    {
      question: faq.differenceBetweenStarterAndBusinessPlan.question,
      answer: [
        faq.differenceBetweenStarterAndBusinessPlan.answer1,
        faq.differenceBetweenStarterAndBusinessPlan.answer2,
      ].join(" "),
    },
    ...(includeEnterprise
      ? [
          {
            question: faq.differenceBetweenBusinessAndEnterprisePlan.question,
            answer: [
              faq.differenceBetweenBusinessAndEnterprisePlan.answer1,
              faq.differenceBetweenBusinessAndEnterprisePlan.answer2,
            ].join(" "),
          },
        ]
      : []),
    {
      question: faq.planUpgradeProcess.question,
      answer: [faq.planUpgradeProcess.answer1, faq.planUpgradeProcess.answer2].join(
        " ",
      ),
    },
    { question: faq.usageTracking.question, answer: faq.usageTracking.answer },
    ...(includeEnterprise
      ? [
          {
            question: faq.enterprisePlanSuitability.question,
            answer: faq.enterprisePlanSuitability.answer,
          },
        ]
      : []),
    { question: faq.promptRefinement.question, answer: faq.promptRefinement.answer },
    ...(includeEnterprise
      ? [
          {
            question: faq.advancedBacktesting.question,
            answer: [
              faq.advancedBacktesting.answer1,
              faq.advancedBacktesting.answer2,
            ].join(" "),
          },
          {
            question: faq.multiVariantGeneration.question,
            answer: faq.multiVariantGeneration.answer,
          },
          { question: faq.aiAnalysis.question, answer: faq.aiAnalysis.answer },
          {
            question: faq.priorityProcessing.question,
            answer: faq.priorityProcessing.answer,
          },
        ]
      : []),
    { question: faq.apiAccess.question, answer: faq.apiAccess.answer },
    ...(includeEnterprise
      ? [
          {
            question: faq.strategyDiscovery.question,
            answer: faq.strategyDiscovery.answer,
          },
          {
            question: faq.backtestSpeed.question,
            answer: [faq.backtestSpeed.answer1, faq.backtestSpeed.answer2].join(" "),
          },
        ]
      : []),
    { question: faq.planDowngrade.question, answer: faq.planDowngrade.answer },
  ];

  return cleanItems(items);
}

export function getReferralInlineFaqItems(): InlineFaqSchemaItem[] {
  return cleanItems(
    Object.values(enMessages.Referrals.faq.items).map((item) => ({
      question: item.question,
      answer: item.answer,
    })),
  );
}
