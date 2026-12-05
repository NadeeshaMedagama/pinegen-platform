import type {
  ContactCmsPayload,
  FaqCmsPayload,
  HomeCmsPayload,
  LegalPolicyCmsPayload,
  ManualCmsPayload,
  PricingCmsPayload,
  ResourcesCmsPayload,
} from "@/lib/cms/types";
import {
  DEFAULT_PRICING_META_DESCRIPTION,
  DEFAULT_PRICING_META_TITLE,
} from "@/lib/cms/pricing-metadata-defaults";
import { PRICING_PLAN_DESCRIPTION_DEFAULTS } from "@/lib/cms/pricing-description-defaults";
import { getDefaultPricingComparisonRows } from "@/lib/cms/pricing-comparison-defaults";
import arMessages from "@/messages/ar.json";
import deMessages from "@/messages/de.json";
import enMessages from "@/messages/en.json";
import enUsMessages from "@/messages/en-us.json";
import frMessages from "@/messages/fr.json";
import hiMessages from "@/messages/hi.json";
import itMessages from "@/messages/it.json";
import zhMessages from "@/messages/zh.json";
import {
  DEFAULT_HOME_META_DESCRIPTION,
  DEFAULT_HOME_META_TITLE,
} from "@/lib/cms/home-metadata-defaults";
import { buildManualExportPayload } from "@/lib/cms/build-manual-export";
import { seedFeaturesDefaults } from "@/lib/cms/seed-features-defaults";
import {
  DEFAULT_CONTACT_FAQ_TITLE,
  DEFAULT_CONTACT_HELP_TOPICS,
  DEFAULT_CONTACT_HELP_TOPICS_DESCRIPTION,
  DEFAULT_CONTACT_HELP_TOPICS_TITLE,
  DEFAULT_CONTACT_OPTIONS,
  DEFAULT_CONTACT_OPTIONS_DESCRIPTION,
  DEFAULT_CONTACT_OPTIONS_TITLE,
  DEFAULT_CONTACT_MESSAGE_DETAILS_BODY,
  DEFAULT_CONTACT_MESSAGE_DETAILS_ITEMS,
  DEFAULT_CONTACT_MESSAGE_DETAILS_LIST_TITLE,
  DEFAULT_CONTACT_MESSAGE_DETAILS_TITLE,
  DEFAULT_CONTACT_FEEDBACK_BODY,
  DEFAULT_CONTACT_FEEDBACK_TITLE,
  DEFAULT_CONTACT_BEFORE_CONTACT_BODY,
  DEFAULT_CONTACT_BEFORE_CONTACT_TITLE,
  DEFAULT_CONTACT_HERE_TO_HELP_BODY,
  DEFAULT_CONTACT_HERE_TO_HELP_TITLE,
  defaultContactFaqItems,
} from "@/lib/cms/contact-faq-defaults";

const LOCALE_TO_MESSAGES_FILE: Record<string, string> = {
  en: "en.json",
  us: "en-us.json",
  ar: "ar.json",
  de: "de.json",
  fr: "fr.json",
  hi: "hi.json",
  it: "it.json",
  zh: "zh.json",
};

const MESSAGES_BY_FILE: Record<string, Record<string, unknown>> = {
  "ar.json": arMessages,
  "de.json": deMessages,
  "en.json": enMessages,
  "en-us.json": enUsMessages,
  "fr.json": frMessages,
  "hi.json": hiMessages,
  "it.json": itMessages,
  "zh.json": zhMessages,
};

const KEY_FEATURE_BLOCK_KEYS = [
  "InstantCodeGeneration",
  "LiveValidation",
  "IterativeRefinement",
  "ChatContinuation",
  "ChatThreadManagement",
  "LivePreviewChart",
  "BacktestingSummary",
  "CodeExplanation",
  "PromptBuilder",
  "UserFriendly",
] as const;

const TRADING_STRATEGY_STEP_KEYS = ["step1", "step2", "step3"] as const;

const WHY_CHOOSE_BLOCK_KEYS = [
  "noCoding",
  "errorFree",
  "realTimeCompilation",
  "costEffective",
  "safeCloud",
  "smartDebugging",
] as const;

function readMessagesJson(locale: string): Record<string, unknown> | null {
  const file =
    LOCALE_TO_MESSAGES_FILE[locale.trim().toLowerCase()] ?? "en.json";
  return MESSAGES_BY_FILE[file] ?? null;
}

function str(obj: unknown, path: string[]): string {
  let cur: unknown = obj;
  for (const p of path) {
    if (cur == null || typeof cur !== "object") return "";
    cur = (cur as Record<string, unknown>)[p];
  }
  return typeof cur === "string" ? cur : "";
}

export function seedHomeFromMessages(locale: string): Partial<HomeCmsPayload> {
  const loc = locale.trim().toLowerCase();
  const messages = readMessagesJson(locale);
  if (!messages) {
    return {
      heroTitleLine1: "Best Pine Script AI Code",
      heroTitleLine2: "Editor and Generator",
      heroDescription:
        "PineGen AI helps you generate Pine Script code, fix errors, and test strategies for TradingView.",
      primaryCtaLabel: "Generate Your Strategy",
      heroBadgeText: "Best Pine Script Generator for 2026",
      heroLabel: "Built for traders. Backed by results.",
      statsUsersValue: "200K+",
      statsStrategiesValue: "80K+",
      statsSuccessRateValue: "98%",
      statsSupportValue: "24/7",
      statsUsersLabel: "Users",
      statsStrategiesLabel: "Strategies",
      statsSuccessRateLabel: "Success Rate",
      statsSupportLabel: "Support System",
      keyFeaturesTitle: "Key Features of PineGen AI for",
      keyFeaturesTitleHighlight: "Pine Script",
      keyFeaturesDescription:
        "Everything you need to generate, fix and backtest Pine Script strategies smarter",
      tradingStrategyTitlePart1: "How to write a Pine Script strategy",
      tradingStrategyTitlePart2: "in Three Simple Steps",
      tradingStrategySubtitle:
        "No code. No setup. PineGen AI generates the Pine Script",
      tradingStrategySteps: [
        {
          title: "Describe the Idea",
          description:
            "Describe your TradingView strategy rules in plain English.",
        },
        {
          title: "Generate with AI",
          description: "Generate TradingView-ready Pine Script automatically.",
        },
        {
          title: "Live Validate on Charts",
          description: "Preview and backtest on charts, then refine fast.",
        },
      ],
      whyChooseTitlePart1: "Why Choose PineGen AI",
      whyChooseTitlePart2: "for Pine Script Automation",
      whyChooseItems: [
        {
          title: "No Coding Needed",
          description:
            "Create TradingView strategies using simple text prompts. No programming required.",
        },
        {
          title: "Error Free",
          description:
            "Generate clean Pine Script code that compiles correctly in Pine Script v6.",
        },
        {
          title: "Real-time Code Compilation",
          description:
            "Generate, validate, and test Pine Script instantly. No waiting. No manual fixes.",
        },
        {
          title: "Cost Effective",
          description:
            "Save time and money while building high-quality TradingView strategies faster.",
        },
        {
          title: "Safe & Cloud-Based",
          description:
            "Pine Script strategies are stored securely in the cloud and accessible anytime.",
        },
        {
          title: "Smart Debugging",
          description:
            "Instantly fix broken or incomplete Pine Script specifically trained using an AI debugger.",
        },
      ],
      contactSectionTitle: "Your success with PineGen AI matters !",
      contactSectionDescription:
        "Whether you have questions about PineGen AI, need support along the way or want to share your feedback, our team is always ready to listen and help you move forward.",
      contactSectionCtaText: "Contact Us",
      productOverviewTitle:
        "PineGen AI is a Pine Script Code Generator built even for traders with no coding knowledge, helps turn trading ideas into compiler-validated strategies that can be refined, tested, and improved faster.",
      productOverviewSubtitle: "Team PineGen AI",
      productOverviewCtaText: "View Case Study",
      planOverrides:
        loc === "ar" ? seedPricingFromMessages(locale).planOverrides : undefined,
      metaTitle: DEFAULT_HOME_META_TITLE,
      metaDescription: DEFAULT_HOME_META_DESCRIPTION,
    };
  }

  const hero = messages.Hero as Record<string, unknown> | undefined;
  const stats = (hero?.stats as Record<string, unknown>) || {};
  const kf = messages.KeyFeaturesOfPineGenAI as
    | Record<string, unknown>
    | undefined;

  const features: HomeCmsPayload["features"] = [];
  if (kf) {
    for (const blockKey of KEY_FEATURE_BLOCK_KEYS) {
      const block = kf[blockKey] as Record<string, unknown> | undefined;
      if (!block) continue;
      const title = str(block, ["title"]);
      const description = str(block, ["description"]);
      const items = block.items as Record<string, string> | undefined;
      const bullets: string[] = [];
      if (items && typeof items === "object") {
        for (const v of Object.values(items)) {
          if (typeof v === "string" && v.trim()) bullets.push(v.trim());
        }
      }
      if (title || description || bullets.length) {
        features.push({
          title,
          description,
          bullets: bullets.length ? bullets : undefined,
        });
      }
    }
  }

  const faqRoot = messages.FAQ as Record<string, unknown> | undefined;
  const faqItems = faqRoot?.items as
    | Record<string, { question?: string; answer?: string }>
    | undefined;
  const faqs: HomeCmsPayload["faqs"] = [];
  if (faqItems && typeof faqItems === "object") {
    for (const item of Object.values(faqItems)) {
      const q = item?.question?.trim();
      const a = item?.answer?.trim();
      if (q && a) faqs.push({ question: q, answer: a });
    }
  }

  const tradingStrategy = messages.TradingStrategy as
    | Record<string, unknown>
    | undefined;
  const tradingStrategySteps = TRADING_STRATEGY_STEP_KEYS.map((key) => {
    const block = tradingStrategy?.[key] as Record<string, unknown> | undefined;
    return {
      title: str(block, ["title"]),
      description: str(block, ["description"]),
    };
  }).filter((row) => row.title && row.description);

  const whyChoose = messages.WhyChoose as Record<string, unknown> | undefined;
  const whyChooseItems = WHY_CHOOSE_BLOCK_KEYS.map((key) => {
    const block = whyChoose?.[key] as Record<string, unknown> | undefined;
    return {
      title: str(block, ["title"]),
      description: str(block, ["description"]),
    };
  }).filter((row) => row.title && row.description);

  return {
    heroTitleLine1:
      str(messages, ["Hero", "titleLine1"]) || "Best Pine Script AI Code",
    heroTitleLine2:
      str(messages, ["Hero", "titleLine2"]) || "Editor and Generator",
    heroDescription:
      str(messages, ["Hero", "description"]) ||
      "PineGen AI helps you generate Pine Script code, fix errors, and test strategies for TradingView.",
    primaryCtaLabel:
      str(messages, ["Hero", "generateYourStrategy"]) ||
      "Generate Your Strategy",
    heroBadgeText:
      str(messages, ["Hero", "bestPineScriptGenerator"]) ||
      "Best Pine Script Generator for 2026",
    heroLabel:
      str(messages, ["Hero", "label"]) ||
      str(messages, ["label"]) ||
      "Built for traders. Backed by results.",
    statsUsersValue: "200K+",
    statsStrategiesValue: "80K+",
    statsSuccessRateValue: "98%",
    statsSupportValue: "24/7",
    statsUsersLabel: str(stats, ["users"]) || "Users",
    statsStrategiesLabel: str(stats, ["strategies"]) || "Strategies",
    statsSuccessRateLabel: str(stats, ["successRate"]) || "Success Rate",
    statsSupportLabel: str(stats, ["supportSystem"]) || "Support System",
    keyFeaturesTitle:
      str(messages, ["KeyFeaturesOfPineGenAI", "title"]) ||
      "Key Features of PineGen AI for",
    keyFeaturesTitleHighlight:
      str(messages, ["KeyFeaturesOfPineGenAI", "titleHighlight"]) ||
      "Pine Script",
    keyFeaturesDescription:
      str(messages, ["KeyFeaturesOfPineGenAI", "description"]) ||
      "Everything you need to generate, fix and backtest Pine Script strategies smarter",
    tradingStrategyTitlePart1:
      str(messages, ["TradingStrategy", "titlePart1"]) ||
      "How to write a Pine Script strategy",
    tradingStrategyTitlePart2:
      str(messages, ["TradingStrategy", "titlePart2"]) ||
      "in Three Simple Steps",
    tradingStrategySubtitle:
      str(messages, ["TradingStrategy", "subtitle"]) ||
      "No code. No setup. PineGen AI generates the Pine Script",
    tradingStrategySteps: tradingStrategySteps.length
      ? tradingStrategySteps
      : undefined,
    whyChooseTitlePart1:
      str(messages, ["WhyChoose", "titlePart1"]) || "Why Choose PineGen AI",
    whyChooseTitlePart2:
      str(messages, ["WhyChoose", "titlePart2"]) ||
      "for Pine Script Automation",
    whyChooseItems: whyChooseItems.length ? whyChooseItems : undefined,
    contactSectionTitle:
      str(messages, ["ContactUs", "title"]) ||
      "Your success with PineGen AI matters !",
    contactSectionDescription:
      str(messages, ["ContactUs", "description"]) ||
      "Whether you have questions about PineGen AI, need support along the way or want to share your feedback, our team is always ready to listen and help you move forward.",
    contactSectionCtaText:
      str(messages, ["ContactUs", "contactUs"]) || "Contact Us",
    productOverviewTitle:
      str(messages, ["ProductOverview", "title"]) ||
      "PineGen AI is a Pine Script Code Generator built even for traders with no coding knowledge, helps turn trading ideas into compiler-validated strategies that can be refined, tested, and improved faster.",
    productOverviewSubtitle:
      str(messages, ["ProductOverview", "subtitle"]) || "Team PineGen AI",
    productOverviewCtaText:
      str(messages, ["ProductOverview", "viewCaseStudyBtn"]) ||
      "View Case Study",
    features: features.length ? features : undefined,
    faqs: faqs.length ? faqs : undefined,
    planOverrides:
      loc === "ar" ? seedPricingFromMessages(locale).planOverrides : undefined,
    metaTitle: DEFAULT_HOME_META_TITLE,
    metaDescription: DEFAULT_HOME_META_DESCRIPTION,
  };
}

function extractPricingFaqsFromPricingSection(
  pricingRoot: Record<string, unknown>,
): NonNullable<PricingCmsPayload["pricingFaqs"]> {
  const fs = pricingRoot.faqSection as Record<string, unknown> | undefined;
  if (!fs || typeof fs !== "object") return [];
  const out: NonNullable<PricingCmsPayload["pricingFaqs"]> = [];
  for (const block of Object.values(fs)) {
    if (!block || typeof block !== "object" || Array.isArray(block)) continue;
    const b = block as Record<string, unknown>;
    const q = typeof b.question === "string" ? b.question.trim() : "";
    if (!q) continue;
    const answerParts: string[] = [];
    const rankAnswerKey = (k: string) =>
      k === "answer" ? 0 : parseInt(k.replace(/\D/g, "") || "0", 10);
    const answerKeys = Object.keys(b)
      .filter((k) => k.startsWith("answer"))
      .sort((a, b2) => rankAnswerKey(a) - rankAnswerKey(b2));
    for (const k of answerKeys) {
      const v = b[k];
      if (typeof v === "string" && v.trim()) answerParts.push(v.trim());
    }
    const answer = answerParts.join("\n\n");
    if (answer) out.push({ question: q, answer });
  }
  return out;
}

function featureLinesFromPlanFeatures(
  feats: Record<string, unknown> | undefined,
): string[] {
  if (!feats || typeof feats !== "object") return [];
  const lines: string[] = [];
  for (const v of Object.values(feats)) {
    if (typeof v === "string" && v.trim()) lines.push(v.trim());
  }
  return lines;
}

/** Full pricing CMS seed from `messages/{locale}.json` → `Pricing` namespace. */
export function seedPricingFromMessages(
  locale: string,
): Partial<PricingCmsPayload> {
  const messages = readMessagesJson(locale);
  const defaults = {
    metaTitle: DEFAULT_PRICING_META_TITLE,
    metaDescription: DEFAULT_PRICING_META_DESCRIPTION,
    pricingSectionTitle: "Pricing & Plans",
    pricingSectionDescription:
      "Start with the plan that matches your TradingView strategy building needs.",
    pricingComparisonTitle: "Compare Pricing Plans & Features",
    pricingComparisonSubtitle:
      "See what's included in each PineGen AI pricing plan",
    pricingComparisonUsageAccessLabel: "Usage & Access",
    startBuildingSectionTitle: "Start Building Your Strategy Today",
    startBuildingSectionDescription:
      "Convert complex natural language prompts into Error-free code. No coding. No confusion.",
    startBuildingSectionCtaText: "Get Started",
  };
  if (!messages)
    return {
      ...defaults,
    };

  const pricing = messages.Pricing as Record<string, unknown> | undefined;
  if (!pricing)
    return {
      ...defaults,
    };

  const title = str(messages, ["Pricing", "title"]).trim();
  const description = str(messages, ["Pricing", "description"]).trim();
  const metaTitle =
    title.length > 0
      ? `PineGen AI | ${title}`.slice(0, 200)
      : DEFAULT_PRICING_META_TITLE;
  const metaDescription =
    description.length > 0
      ? description.slice(0, 500)
      : DEFAULT_PRICING_META_DESCRIPTION;
  const pricingSectionDescription =
    description || defaults.pricingSectionDescription;
  const pricingSectionTitle = title || defaults.pricingSectionTitle;
  const pricingComparisonTitle =
    str(messages, ["Pricing", "comparison", "title"]).trim() ||
    defaults.pricingComparisonTitle;
  const pricingComparisonSubtitle =
    str(messages, ["Pricing", "comparison", "subtitle"]).trim() ||
    defaults.pricingComparisonSubtitle;
  const pricingComparisonUsageAccessLabel =
    str(messages, ["Pricing", "comparison", "sections", "usageAccess"]).trim() ||
    defaults.pricingComparisonUsageAccessLabel;
  const startBuildingSectionTitle =
    str(messages, ["StartBuilding", "pricing", "title"]).trim() ||
    defaults.startBuildingSectionTitle;
  const startBuildingSectionDescription =
    str(messages, ["StartBuilding", "pricing", "description"]).trim() ||
    defaults.startBuildingSectionDescription;
  const startBuildingSectionCtaText =
    str(messages, ["StartBuilding", "buttonText"]).trim() ||
    defaults.startBuildingSectionCtaText;

  const plans = pricing.plans as
    | Record<string, Record<string, unknown>>
    | undefined;
  const planIds = ["hobby", "pro", "business", "enterprise"] as const;
  const subtitleKeys: Record<(typeof planIds)[number], string> = {
    hobby: "forBeginners",
    pro: "forActiveTraders",
    business: "forTradingTeams",
    enterprise: "forInstitutions",
  };
  const planOverrides: NonNullable<PricingCmsPayload["planOverrides"]> = [];

  for (const id of planIds) {
    const p = plans?.[id];
    if (!p) continue;
    const feats = p.features as Record<string, unknown> | undefined;
    const displayName = typeof p.name === "string" ? p.name.trim() : "";
    const subtitleKey = subtitleKeys[id];
    const subtitleRaw = p[subtitleKey];
    const subtitleLabel =
      typeof subtitleRaw === "string" ? subtitleRaw.trim() : "";
    const descriptionLabel =
      (typeof p.description === "string" ? p.description.trim() : "") ||
      PRICING_PLAN_DESCRIPTION_DEFAULTS[id];
    const featureLines = featureLinesFromPlanFeatures(feats);
    planOverrides.push({
      id,
      displayName: displayName || undefined,
      subtitleLabel: subtitleLabel || undefined,
      descriptionLabel: descriptionLabel || undefined,
      featureLines: featureLines.length ? featureLines : undefined,
    });
  }

  const pricingFaqs = extractPricingFaqsFromPricingSection(pricing);
  const comparisonRows = getDefaultPricingComparisonRows(messages);

  return {
    metaTitle,
    metaDescription,
    pricingSectionTitle,
    pricingSectionDescription,
    pricingComparisonTitle,
    pricingComparisonSubtitle,
    pricingComparisonUsageAccessLabel,
    startBuildingSectionTitle,
    startBuildingSectionDescription,
    startBuildingSectionCtaText,
    planOverrides: planOverrides.length ? planOverrides : undefined,
    pricingFaqs: pricingFaqs.length ? pricingFaqs : undefined,
    comparisonRows: comparisonRows.length ? comparisonRows : undefined,
  };
}

function extractFaqItemsFromMessages(
  messages: Record<string, unknown> | null,
): NonNullable<FaqCmsPayload["faqs"]> {
  const faqRoot = messages?.FAQ as Record<string, unknown> | undefined;
  const faqItems = faqRoot?.items as
    | Record<string, { question?: string; answer?: string }>
    | undefined;
  const out: NonNullable<FaqCmsPayload["faqs"]> = [];
  if (!faqItems || typeof faqItems !== "object") return out;
  let order = 0;
  for (const item of Object.values(faqItems)) {
    const q = item?.question?.trim();
    const a = item?.answer?.trim();
    if (q && a) {
      out.push({ question: q, answer: a, order: order++, isVisible: true });
    }
  }
  return out;
}

/** FAQ page CMS seed - meta/intro defaults; Q&A from `cms:seed-faq` migration. */
export function seedFaqFromMessages(locale: string): Partial<FaqCmsPayload> {
  const messages = readMessagesJson(locale);
  const title = str(messages, ["FAQ", "title"]).trim() || "FAQ";
  const description =
    str(messages, ["FAQ", "description"]).trim() ||
    "Everything you need to know about PineGen AI.";

  return {
    metaTitle: `PineGen AI | ${title}`.slice(0, 200),
    metaDescription: description.slice(0, 500),
    h1: title,
    introText:
      "These are the most commonly asked questions about PineGen AI. Can't find what you are looking for? Chat to our friendly team!",
    introLinkLabel: "Chat to our friendly team!",
    introLinkHref: "/contact-us",
    contactCtaTitle: "Still have question?",
    contactCtaDescription:
      "If you have any questions or need further information, don't hesitate to contact us. We are here to help you!",
    contactCtaButtonLabel: "Get in Touch",
    startBuildingSectionTitle:
      str(messages, ["StartBuilding", "title"]).trim() ||
      "Start Building TradingView Strategies with PineGen AI Today",
    startBuildingSectionDescription:
      str(messages, ["StartBuilding", "descriptions", "default"]).trim() ||
      str(messages, ["StartBuilding", "description"]).trim() ||
      "Turn trading ideas into validated strategies with AI",
    startBuildingSectionCtaText:
      str(messages, ["StartBuilding", "buttonText"]).trim() || "Get Started",
  };
}

/** Contact page CMS seed from `messages/{locale}.json`. */
export function seedContactFromMessages(
  locale: string,
): Partial<ContactCmsPayload> {
  const messages = readMessagesJson(locale);
  const heroTitle =
    str(messages, ["Contact", "hero", "title"]).trim() || "Contact Us";
  const heroSubtitle =
    str(messages, ["Contact", "hero", "subtitle"]).trim() ||
    "Having an issue with PineGen AI? Chat with us 24/7 and we'll help you resolve it.";
  const faqItems = defaultContactFaqItems(locale).map((item) => ({
    question: item.question,
    answer: item.answer,
    order: item.order,
    isVisible: true,
  }));

  return {
    metaTitle: `PineGen AI | ${heroTitle}`.slice(0, 200),
    metaDescription: heroSubtitle.slice(0, 500),
    heroTitle,
    heroSubtitle,
    helpTopicsTitle: DEFAULT_CONTACT_HELP_TOPICS_TITLE,
    helpTopicsDescription: DEFAULT_CONTACT_HELP_TOPICS_DESCRIPTION,
    helpTopics: DEFAULT_CONTACT_HELP_TOPICS.map((item) => ({
      question: item.question,
      answer: item.answer,
      order: item.order,
      isVisible: true,
    })),
    contactOptionsTitle: DEFAULT_CONTACT_OPTIONS_TITLE,
    contactOptionsDescription: DEFAULT_CONTACT_OPTIONS_DESCRIPTION,
    contactOptions: DEFAULT_CONTACT_OPTIONS.map((item) => ({
      label: item.label,
      description: item.description,
      order: item.order,
      isVisible: true,
    })),
    messageDetailsTitle: DEFAULT_CONTACT_MESSAGE_DETAILS_TITLE,
    messageDetailsBody: DEFAULT_CONTACT_MESSAGE_DETAILS_BODY,
    messageDetailsListTitle: DEFAULT_CONTACT_MESSAGE_DETAILS_LIST_TITLE,
    messageDetailsItems: DEFAULT_CONTACT_MESSAGE_DETAILS_ITEMS,
    feedbackTitle: DEFAULT_CONTACT_FEEDBACK_TITLE,
    feedbackBody: DEFAULT_CONTACT_FEEDBACK_BODY,
    beforeContactTitle: DEFAULT_CONTACT_BEFORE_CONTACT_TITLE,
    beforeContactBody: DEFAULT_CONTACT_BEFORE_CONTACT_BODY,
    hereToHelpTitle: DEFAULT_CONTACT_HERE_TO_HELP_TITLE,
    hereToHelpBody: DEFAULT_CONTACT_HERE_TO_HELP_BODY,
    faqTitle: DEFAULT_CONTACT_FAQ_TITLE,
    faqItems: faqItems.length ? faqItems : undefined,
    stillNeedHelpTitle: "Still need help?",
    stillNeedHelpDescription:
      "Send us a message and our team will be happy to assist you.",
    stillNeedHelpButtonLabel:
      str(messages, ["Contact", "form", "button"]).trim() || "Send Message",
  };
}

/** Manual page CMS seed from `messages/{locale}.json` → `Manual` namespace. */
export function seedManualFromMessages(
  locale: string,
): Partial<ManualCmsPayload> {
  const messages = readMessagesJson(locale);
  if (!messages) return {};
  return buildManualExportPayload(messages);
}

/** Resources hub CMS seed from `messages/{locale}.json`. */
export function seedResourcesFromMessages(
  locale: string,
): Partial<ResourcesCmsPayload> {
  const messages = readMessagesJson(locale);
  const headline =
    str(messages, ["FeaturedUserGuides", "title"]).trim() ||
    "Featured PineGen AI Resources";
  const subheadline =
    str(messages, ["FeaturedUserGuides", "description"]).trim() ||
    "Explore guides and insights to build smarter Pine Script strategies with AI.";

  return {
    metaTitle: `PineGen AI | Resources`.slice(0, 200),
    metaDescription: subheadline.slice(0, 500),
    h1: "Resources",
    heroHeadline: headline,
    heroSubheadline: subheadline,
  };
}

export function seedLegalPolicyFromMessages(
  page: string,
  locale: string,
): Partial<LegalPolicyCmsPayload> {
  const loc = locale.trim().toLowerCase();
  const pageTitle =
    page === "terms"
      ? "Terms and Conditions"
      : page === "refund"
        ? "Refund Policy"
        : "Privacy Policy";
  const regionPrefix = loc === "us" ? "USA " : "";

  let fileDefaults: Partial<LegalPolicyCmsPayload> | null = null;
  try {
    const fs = require("fs");
    const path = require("path");
    const filePath = path.resolve(process.cwd(), `data/cms-${page}.json`);
    if (fs.existsSync(filePath)) {
      fileDefaults = JSON.parse(fs.readFileSync(filePath, "utf-8"));
    }
  } catch {
    // ignore
  }

  return {
    metaTitle: `${regionPrefix}${pageTitle} | PineGen AI`.slice(0, 200),
    metaDescription: `${pageTitle} for PineGen AI users.`.slice(0, 500),
    title: `${regionPrefix}${pageTitle}`.trim(),
    lastUpdated: fileDefaults?.lastUpdated || "",
    introduction: fileDefaults?.introduction || "",
    sections: fileDefaults?.sections || [],
  };
}

/** Resolve seed defaults for any CMS page key. */
export function seedCmsPageFromMessages(
  page: string,
  locale: string,
): Record<string, unknown> {
  switch (page) {
    case "home":
      return seedHomeFromMessages(locale) as Record<string, unknown>;
    case "pricing":
      return seedPricingFromMessages(locale) as Record<string, unknown>;
    case "faq":
      return seedFaqFromMessages(locale) as Record<string, unknown>;
    case "contact":
      return seedContactFromMessages(locale) as Record<string, unknown>;
    case "manual":
      return seedManualFromMessages(locale) as Record<string, unknown>;
    case "resources":
      return seedResourcesFromMessages(locale) as Record<string, unknown>;
    case "privacy":
    case "terms":
    case "refund":
      return seedLegalPolicyFromMessages(page, locale) as Record<string, unknown>;
    case "features":
      return seedFeaturesDefaults() as unknown as Record<string, unknown>;
    default:
      return {};
  }
}
