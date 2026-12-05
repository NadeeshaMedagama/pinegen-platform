import { z } from "zod";

const faqPair = z.object({
  question: z.string().min(1).max(2000),
  answer: z.string().min(1).max(20000),
});

const featureBlock = z.object({
  title: z.string().min(1).max(500),
  description: z.string().min(1).max(5000),
  bullets: z.array(z.string().max(1000)).optional(),
});

const homeCardBlock = z.object({
  title: z.string().min(1).max(500),
  description: z.string().min(1).max(5000),
});

export const pricingPlanOverrideSchema = z.object({
  id: z.string().min(1).max(64),
  displayName: z.string().max(200).optional(),
  subtitleLabel: z.string().max(300).optional(),
  descriptionLabel: z.string().max(500).optional(),
  creditsLabel: z.string().max(200).optional(),
  threadsLabel: z.string().max(200).optional(),
  supportLabel: z.string().max(300).optional(),
  featureLines: z.array(z.string().max(500)).max(80).optional(),
});

export const homeCmsPayloadSchema = z
  .object({
    heroTitleLine1: z.string().max(500).optional(),
    heroTitleLine2: z.string().max(500).optional(),
    heroDescription: z.string().max(5000).optional(),
    primaryCtaLabel: z.string().max(200).optional(),
    heroBadgeText: z.string().max(300).optional(),
    heroLabel: z.string().max(500).optional(),
    statsUsersValue: z.string().max(100).optional(),
    statsStrategiesValue: z.string().max(100).optional(),
    statsSuccessRateValue: z.string().max(100).optional(),
    statsSupportValue: z.string().max(200).optional(),
    statsUsersLabel: z.string().max(200).optional(),
    statsStrategiesLabel: z.string().max(200).optional(),
    statsSuccessRateLabel: z.string().max(200).optional(),
    statsSupportLabel: z.string().max(200).optional(),
    keyFeaturesTitle: z.string().max(500).optional(),
    keyFeaturesTitleHighlight: z.string().max(500).optional(),
    keyFeaturesDescription: z.string().max(5000).optional(),
    startBuildingSectionTitle: z.string().max(500).optional(),
    startBuildingSectionDescription: z.string().max(5000).optional(),
    startBuildingSectionCtaText: z.string().max(200).optional(),
    contactSectionTitle: z.string().max(500).optional(),
    contactSectionDescription: z.string().max(5000).optional(),
    contactSectionCtaText: z.string().max(200).optional(),
    productOverviewTitle: z.string().max(2000).optional(),
    productOverviewSubtitle: z.string().max(500).optional(),
    productOverviewCtaText: z.string().max(200).optional(),
    tradingStrategyTitlePart1: z.string().max(500).optional(),
    tradingStrategyTitlePart2: z.string().max(500).optional(),
    tradingStrategySubtitle: z.string().max(2000).optional(),
    tradingStrategySteps: z.array(homeCardBlock).max(10).optional(),
    whyChooseTitlePart1: z.string().max(500).optional(),
    whyChooseTitlePart2: z.string().max(500).optional(),
    whyChooseItems: z.array(homeCardBlock).max(20).optional(),
    features: z.array(featureBlock).max(20).optional(),
    faqs: z.array(faqPair).max(80).optional(),
    planOverrides: z.array(pricingPlanOverrideSchema).max(10).optional(),
    metaTitle: z.string().max(200).optional(),
    metaDescription: z.string().max(500).optional(),
  })
  .strict();

export const routeSeoPayloadSchema = z
  .object({
    metaTitle: z.string().max(200).optional(),
    metaDescription: z.string().max(500).optional(),
  })
  .strict();

export const pricingComparisonRowSchema = z
  .object({
    label: z.string().max(500),
    values: z.array(z.string().max(200)).max(20).optional(),
    hobby: z.string().max(200).optional(),
    pro: z.string().max(200).optional(),
    business: z.string().max(200).optional(),
    enterprise: z.string().max(200).optional(),
    sectionHeader: z.boolean().optional(),
    comingSoon: z.boolean().optional(),
  })
  .strict();

export const pricingCmsPayloadSchema = z
  .object({
    metaTitle: z.string().max(200).optional(),
    metaDescription: z.string().max(500).optional(),
    pricingSectionTitle: z.string().max(200).optional(),
    pricingSectionDescription: z.string().max(500).optional(),
    pricingComparisonTitle: z.string().max(200).optional(),
    pricingComparisonSubtitle: z.string().max(500).optional(),
    pricingComparisonUsageAccessLabel: z.string().max(200).optional(),
    startBuildingSectionTitle: z.string().max(200).optional(),
    startBuildingSectionDescription: z.string().max(500).optional(),
    startBuildingSectionCtaText: z.string().max(120).optional(),
    planOverrides: z.array(pricingPlanOverrideSchema).max(10).optional(),
    pricingFaqs: z.array(faqPair).max(80).optional(),
    comparisonRows: z.array(pricingComparisonRowSchema).max(200).optional(),
  })
  .strict();

const faqCmsCategorySchema = z.object({
  name: z.string().min(1).max(200),
  slug: z.string().min(1).max(100),
  order: z.number().int().min(0).max(9999).optional(),
  isVisible: z.boolean().optional(),
});

const faqCmsItemSchema = z.object({
  question: z.string().min(1).max(2000),
  answer: z.string().min(1).max(50000),
  categorySlug: z.string().min(1).max(100),
  order: z.number().int().min(0).max(9999).optional(),
  isVisible: z.boolean().optional(),
});

const legacyFaqCmsItemSchema = z.object({
  question: z.string().min(1).max(2000),
  answer: z.string().min(1).max(20000),
  order: z.number().int().min(0).max(9999).optional(),
  isVisible: z.boolean().optional(),
});

const contactOptionSchema = z.object({
  label: z.string().min(1).max(500),
  description: z.string().min(1).max(5000),
  order: z.number().int().min(0).max(9999).optional(),
  isVisible: z.boolean().optional(),
});

export const faqCmsPayloadSchema = z
  .object({
    metaTitle: z.string().max(200).optional(),
    metaDescription: z.string().max(500).optional(),
    h1: z.string().max(500).optional(),
    introText: z.string().max(2000).optional(),
    introLinkLabel: z.string().max(200).optional(),
    introLinkHref: z.string().max(500).optional(),
    contactCtaTitle: z.string().max(500).optional(),
    contactCtaDescription: z.string().max(2000).optional(),
    contactCtaButtonLabel: z.string().max(200).optional(),
    startBuildingSectionTitle: z.string().max(500).optional(),
    startBuildingSectionDescription: z.string().max(2000).optional(),
    startBuildingSectionCtaText: z.string().max(200).optional(),
    categories: z.array(faqCmsCategorySchema).max(20).optional(),
    items: z.array(faqCmsItemSchema).max(500).optional(),
    faqs: z.array(legacyFaqCmsItemSchema).max(120).optional(),
  })
  .strict();

const featureBenefitSchema = z.object({
  title: z.string().min(1).max(500),
  description: z.string().max(5000),
});

const featureStepSchema = z.object({
  title: z.string().min(1).max(500),
  description: z.string().max(5000),
  imageUrl: z.string().url().max(2000),
});

const ctaBlockSchema = z.object({
  title: z.string().max(500).optional(),
  subtitle: z.string().max(500).optional(),
  buttonLabel: z.string().max(100).optional(),
  buttonLink: z.string().max(2000).optional(),
  style: z.string().max(100).optional(),
});

const coreBenefitItemSchema = z.object({
  title: z.string().max(500),
  description: z.string().max(5000),
  icon: z.string().max(100).optional(),
});

const metricsItemSchema = z.object({
  title: z.string().max(500),
  bullet: z.string().max(5000),
  whyItMatters: z.string().max(5000),
});

const faqLikeItemSchema = z.object({
  question: z.string().max(1000),
  answers: z.array(z.string().max(5000)),
});

const featuresSectionItemSchema = z.object({
  id: z.string().min(1).max(120),
  title: z.string().min(1).max(500),
  subtitle: z.string().max(500).optional(),
  body: z.string().max(5000).optional(),
  highlightText: z.string().max(5000).optional(),
  imageUrl: z.string().max(2000).optional(),
  videoUrl: z.string().max(2000).optional(),
  mediaCaption: z.string().max(500).optional(),
  isVisible: z.boolean().optional(),
  benefitsTitle: z.string().max(500).optional(),
  benefitsSubtitle: z.string().max(500).optional(),
  benefits: z.array(featureBenefitSchema).max(20).optional(),
  stepsTitle: z.string().max(500).optional(),
  stepsSubtitle: z.string().max(500).optional(),
  steps: z.array(featureStepSchema).max(20).optional(),
  ctaBlock: z.lazy(() => ctaBlockSchema).optional(),
  ctaBlock2: z.lazy(() => ctaBlockSchema).optional(),
  howToUseIt: z.object({ title: z.string().max(500).optional(), body: z.array(z.string().max(5000)).optional() }).optional(),
  coreBenefitsExtra: z.object({ title: z.string().max(500).optional(), items: z.array(coreBenefitItemSchema).optional() }).optional(),
  whoIsItFor: z.object({ title: z.string().max(500).optional(), items: z.array(z.string().max(500)).optional() }).optional(),
  whatIsIt: z.object({ title: z.string().max(500).optional(), body: z.array(z.string().max(5000)).optional() }).optional(),
  whyIsItUseful: z.object({ title: z.string().max(500).optional(), subtitle: z.string().max(500).optional(), items: z.array(coreBenefitItemSchema).optional() }).optional(),
  faqLikeList: z.object({ title: z.string().max(500).optional(), items: z.array(faqLikeItemSchema).optional() }).optional(),
  bestWayToUse: z.object({ title: z.string().max(500).optional(), body: z.array(z.string().max(5000)).optional() }).optional(),
  userTypes: z.object({ title: z.string().max(500).optional(), items: z.array(coreBenefitItemSchema).optional() }).optional(),
  metricsList: z.object({ title: z.string().max(500).optional(), items: z.array(metricsItemSchema).optional() }).optional(),
  cardsBlock: z.object({ title: z.string().max(500).optional(), subtitle: z.string().max(500).optional(), items: z.array(z.string().max(500)).optional() }).optional(),
  trustPositioning: z.object({ title: z.string().max(500).optional(), subtitle: z.string().max(500).optional(), body: z.array(z.string().max(5000)).optional() }).optional(),
});

export const featuresCmsPayloadSchema = z
  .object({
    metaTitle: z.string().max(200).optional(),
    metaDescription: z.string().max(500).optional(),
    h1: z.string().max(500).optional(),
    introText: z.string().max(2000).optional(),
    sections: z.array(featuresSectionItemSchema).max(80).optional(),
  })
  .strict();

export const contactCmsPayloadSchema = z
  .object({
    metaTitle: z.string().max(200).optional(),
    metaDescription: z.string().max(500).optional(),
    heroTitle: z.string().max(500).optional(),
    heroSubtitle: z.string().max(2000).optional(),
    helpTopicsTitle: z.string().max(500).optional(),
    helpTopicsDescription: z.string().max(2000).optional(),
    helpTopics: z.array(legacyFaqCmsItemSchema).max(20).optional(),
    contactOptionsTitle: z.string().max(500).optional(),
    contactOptionsDescription: z.string().max(2000).optional(),
    contactOptions: z.array(contactOptionSchema).max(20).optional(),
    messageDetailsTitle: z.string().max(500).optional(),
    messageDetailsBody: z.string().max(5000).optional(),
    messageDetailsListTitle: z.string().max(500).optional(),
    messageDetailsItems: z.array(z.string().max(500)).max(20).optional(),
    feedbackTitle: z.string().max(500).optional(),
    feedbackBody: z.string().max(5000).optional(),
    beforeContactTitle: z.string().max(500).optional(),
    beforeContactBody: z.string().max(7000).optional(),
    hereToHelpTitle: z.string().max(500).optional(),
    hereToHelpBody: z.string().max(5000).optional(),
    faqTitle: z.string().max(500).optional(),
    faqItems: z.array(legacyFaqCmsItemSchema).max(80).optional(),
    stillNeedHelpTitle: z.string().max(500).optional(),
    stillNeedHelpDescription: z.string().max(5000).optional(),
    stillNeedHelpButtonLabel: z.string().max(200).optional(),
    stillNeedHelpButtonLink: z.string().max(2000).optional(),
  })
  .strict();

const manualCmsBlockSchema = z.object({
  type: z.enum(["h1", "h2", "h3", "p", "li", "ol", "image", "divider", "link"]),
  text: z.string().max(20000).optional(),
  imageUrl: z.string().url().max(2000).optional(),
  imageAlt: z.string().max(500).optional(),
  href: z.string().url().max(2000).optional(),
  order: z.number().int().min(0).max(9999).optional(),
  _clientId: z.string().max(64).optional(),
});

const manualCmsPageSchema = z.object({
  slug: z.string().min(1).max(120),
  title: z.string().min(1).max(500),
  sidebarLabel: z.string().min(1).max(500),
  navGroupId: z.string().min(1).max(120),
  order: z.number().int().min(0).max(9999).optional(),
  _clientId: z.string().max(64).optional(),
  isVisible: z.boolean().optional(),
  blocks: z.array(manualCmsBlockSchema).max(400),
});

export const manualCmsPayloadSchema = z
  .object({
    metaTitle: z.string().max(200).optional(),
    metaDescription: z.string().max(500).optional(),
    h1: z.string().max(500).optional(),
    headerSubtitle: z.string().max(2000).optional(),
    navGroups: z
      .array(
        z.object({
          id: z.string().min(1).max(120),
          title: z.string().min(1).max(500),
          order: z.number().int().min(0).max(9999).optional(),
          isVisible: z.boolean().optional(),
        }),
      )
      .max(40)
      .optional(),
    pages: z.array(manualCmsPageSchema).max(80).optional(),
    sections: z
      .array(
        z.object({
          sectionTitle: z.string().min(1).max(500),
          sectionBody: z.string().min(1).max(50000),
          order: z.number().int().min(0).max(9999).optional(),
          isVisible: z.boolean().optional(),
        }),
      )
      .max(80)
      .optional(),
  })
  .strict();

export const resourcesCmsPayloadSchema = z
  .object({
    metaTitle: z.string().max(200).optional(),
    metaDescription: z.string().max(500).optional(),
    h1: z.string().max(500).optional(),
    heroHeadline: z.string().max(500).optional(),
    heroSubheadline: z.string().max(2000).optional(),
  })
  .strict();

const legalPolicySubsectionSchema = z.object({
  heading: z.string().min(1).max(500),
  content: z.string().max(50000),
  order: z.number().int().min(0).max(9999).optional(),
});

const legalPolicySectionSchema = z.object({
  heading: z.string().min(1).max(500),
  content: z.string().max(50000),
  order: z.number().int().min(0).max(9999).optional(),
  subsections: z.array(legalPolicySubsectionSchema).max(80).optional(),
});

export const legalPolicyCmsPayloadSchema = z
  .object({
    metaTitle: z.string().max(200).optional(),
    metaDescription: z.string().max(500).optional(),
    title: z.string().max(500).optional(),
    lastUpdated: z.string().max(100).optional(),
    introduction: z.string().max(50000).optional(),
    sections: z.array(legalPolicySectionSchema).max(120).optional(),
  })
  .strict();
