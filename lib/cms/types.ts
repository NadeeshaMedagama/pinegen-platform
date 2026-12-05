/** Supabase `cms_pages` row id: `{page}_{locale}` (e.g. `pricing_en`). */

export type CmsPageKey =
  | "home"
  | "pricing"
  | "faq"
  | "contact"
  | "manual"
  | "resources"
  | "features"
  | "privacy"
  | "terms"
  | "refund";

export type HomeCmsPayload = {
  heroTitleLine1?: string;
  heroTitleLine2?: string;
  heroDescription?: string;
  primaryCtaLabel?: string;
  heroBadgeText?: string;
  heroLabel?: string;
  statsUsersValue?: string;
  statsStrategiesValue?: string;
  statsSuccessRateValue?: string;
  statsSupportValue?: string;
  statsUsersLabel?: string;
  statsStrategiesLabel?: string;
  statsSuccessRateLabel?: string;
  statsSupportLabel?: string;
  keyFeaturesTitle?: string;
  keyFeaturesTitleHighlight?: string;
  keyFeaturesDescription?: string;
  /** Replace feature blocks when non-empty */
  features?: { title: string; description: string; bullets?: string[]; label?: string }[];
  /** "Why Choose PineGen AI" section heading */
  whyChooseTitlePart1?: string;
  whyChooseTitlePart2?: string;
  /** Up to 6 icon cards; icons stay fixed in the UI */
  whyChooseItems?: { title: string; description: string }[];
  /** "How to write a Pine Script strategy" three-step section */
  tradingStrategyTitlePart1?: string;
  tradingStrategyTitlePart2?: string;
  tradingStrategySubtitle?: string;
  /** Up to 3 steps; step images stay fixed in the UI */
  tradingStrategySteps?: { title: string; description: string }[];
  /** Replace landing FAQ when non-empty */
  faqs?: { question: string; answer: string }[];
  /** Homepage "Start building" CTA (gradient card above contact banner) */
  startBuildingSectionTitle?: string;
  startBuildingSectionDescription?: string;
  startBuildingSectionCtaText?: string;
  /** Homepage "Contact us" banner (purple section above footer) */
  contactSectionTitle?: string;
  contactSectionDescription?: string;
  contactSectionCtaText?: string;
  /** Homepage quote/testimonial block above FAQ */
  productOverviewTitle?: string;
  productOverviewSubtitle?: string;
  productOverviewCtaText?: string;
  /** GCC homepage pricing section plan boxes (GCC has no standalone pricing page). */
  planOverrides?: PricingPlanCmsOverride[];
  metaTitle?: string;
  metaDescription?: string;
};

export type PricingPlanCmsOverride = {
  id: string;
  displayName?: string;
  /** Purple tagline under the plan name (e.g. "For Beginners"). */
  subtitleLabel?: string;
  /** Short centered description below the price. */
  descriptionLabel?: string;
  /** @deprecated Legacy CMS fields - merged into subtitleLabel on read when needed */
  creditsLabel?: string;
  threadsLabel?: string;
  supportLabel?: string;
  /** Plain strings, one per line or bullet in UI */
  featureLines?: string[];
};

/** Per-URL SEO overrides stored under `cms_route_seo` (path-keyed). */
export type RouteSeoPayload = {
  metaTitle?: string;
  metaDescription?: string;
};

export type PricingComparisonRowCms = {
  label: string;
  values?: string[];
  hobby?: string;
  pro?: string;
  business?: string;
  enterprise?: string;
  sectionHeader?: boolean;
  comingSoon?: boolean;
};

export type PricingCmsPayload = {
  metaTitle?: string;
  metaDescription?: string;
  pricingSectionTitle?: string;
  pricingSectionDescription?: string;
  pricingComparisonTitle?: string;
  pricingComparisonSubtitle?: string;
  pricingComparisonUsageAccessLabel?: string;
  startBuildingSectionTitle?: string;
  startBuildingSectionDescription?: string;
  startBuildingSectionCtaText?: string;
  planOverrides?: PricingPlanCmsOverride[];
  pricingFaqs?: { question: string; answer: string }[];
  /** Rows: section header or plan/feature label, with plan values or values array */
  comparisonRows?: PricingComparisonRowCms[];
};

export interface FeatureBenefit {
  title: string;
  description: string;
}

export interface FeatureStep {
  title: string;
  description: string;
  imageUrl: string;
}

export interface FeaturesSectionItem {
  id: string;
  title: string;
  subtitle?: string;
  body?: string;
  highlightText?: string;
  imageUrl?: string;
  videoUrl?: string;
  mediaCaption?: string;
  isVisible?: boolean;
  benefitsTitle?: string;
  benefitsSubtitle?: string;
  benefits?: FeatureBenefit[];
  stepsTitle?: string;
  stepsSubtitle?: string;
  steps?: FeatureStep[];
  ctaBlock?: {
    title?: string;
    subtitle?: string;
    buttonLabel?: string;
    buttonLink?: string;
    style?: string;
  };
  ctaBlock2?: {
    title?: string;
    subtitle?: string;
    buttonLabel?: string;
    buttonLink?: string;
    style?: string;
  };
  howToUseIt?: {
    title?: string;
    body?: string[];
  };
  coreBenefitsExtra?: {
    title?: string;
    items?: { title: string; description: string; icon?: string }[];
  };
  whoIsItFor?: {
    title?: string;
    items?: string[];
  };
  whatIsIt?: {
    title?: string;
    body?: string[];
  };
  whyIsItUseful?: {
    title?: string;
    subtitle?: string;
    items?: { title: string; description: string; icon?: string }[];
  };
  faqLikeList?: {
    title?: string;
    items?: { question: string; answers: string[] }[];
  };
  bestWayToUse?: {
    title?: string;
    body?: string[];
  };
  userTypes?: {
    title?: string;
    items?: { title: string; description: string; icon?: string }[];
  };
  metricsList?: {
    title?: string;
    items?: { title: string; bullet: string; whyItMatters: string }[];
  };
  cardsBlock?: {
    title?: string;
    subtitle?: string;
    items?: string[];
  };
  trustPositioning?: {
    title?: string;
    subtitle?: string;
    body?: string[];
  };
};

export type FeaturesCmsPayload = {
  metaTitle?: string;
  metaDescription?: string;
  h1?: string;
  introText?: string;
  sections?: FeaturesSectionItem[];
};

export type FaqCmsCategory = {
  name: string;
  slug: string;
  order?: number;
  isVisible?: boolean;
};

export type FaqCmsItem = {
  question: string;
  answer: string;
  categorySlug: string;
  order?: number;
  isVisible?: boolean;
};

export type FaqCmsPayload = {
  metaTitle?: string;
  metaDescription?: string;
  h1?: string;
  introText?: string;
  introLinkLabel?: string;
  introLinkHref?: string;
  contactCtaTitle?: string;
  contactCtaDescription?: string;
  contactCtaButtonLabel?: string;
  startBuildingSectionTitle?: string;
  startBuildingSectionDescription?: string;
  startBuildingSectionCtaText?: string;
  categories?: FaqCmsCategory[];
  items?: FaqCmsItem[];
  /** @deprecated Use `items` + `categories` instead */
  faqs?: {
    question: string;
    answer: string;
    order?: number;
    isVisible?: boolean;
  }[];
};

export type ContactCmsPayload = {
  metaTitle?: string;
  metaDescription?: string;
  /** Hero banner heading (image stays fixed in UI). */
  heroTitle?: string;
  /** Hero banner subtitle under the heading. */
  heroSubtitle?: string;
  /** "What We Can Help You With" dropdown section shown after Follow Us. */
  helpTopicsTitle?: string;
  helpTopicsDescription?: string;
  helpTopics?: {
    question: string;
    answer: string;
    order?: number;
    isVisible?: boolean;
  }[];
  contactOptionsTitle?: string;
  contactOptionsDescription?: string;
  contactOptions?: {
    label: string;
    description: string;
    order?: number;
    isVisible?: boolean;
  }[];
  messageDetailsTitle?: string;
  messageDetailsBody?: string;
  messageDetailsListTitle?: string;
  messageDetailsItems?: string[];
  feedbackTitle?: string;
  feedbackBody?: string;
  beforeContactTitle?: string;
  beforeContactBody?: string;
  hereToHelpTitle?: string;
  hereToHelpBody?: string;
  faqTitle?: string;
  faqItems?: {
    question: string;
    answer: string;
    order?: number;
    isVisible?: boolean;
  }[];
  stillNeedHelpTitle?: string;
  stillNeedHelpDescription?: string;
  stillNeedHelpButtonLabel?: string;
  stillNeedHelpButtonLink?: string;
};

export type ManualCmsBlockType =
  | "h1"
  | "h2"
  | "h3"
  | "p"
  | "li"
  | "ol"
  | "image"
  | "divider"
  | "link";

export type ManualCmsBlock = {
  type: ManualCmsBlockType;
  text?: string;
  imageUrl?: string;
  imageAlt?: string;
  href?: string;
  order?: number;
  _clientId?: string;
};

export type ManualCmsNavGroup = {
  id: string;
  title: string;
  order?: number;
  isVisible?: boolean;
};

export type ManualCmsPage = {
  slug: string;
  title: string;
  sidebarLabel: string;
  navGroupId: string;
  order?: number;
  isVisible?: boolean;
  _clientId?: string;
  blocks: ManualCmsBlock[];
};

/** @deprecated Flat chapter list - use `navGroups` + `pages` */
export type ManualCmsSection = {
  sectionTitle: string;
  sectionBody: string;
  order?: number;
  isVisible?: boolean;
};

export type ManualCmsPayload = {
  metaTitle?: string;
  metaDescription?: string;
  h1?: string;
  headerSubtitle?: string;
  navGroups?: ManualCmsNavGroup[];
  pages?: ManualCmsPage[];
  /** @deprecated Use `navGroups` + `pages` */
  sections?: ManualCmsSection[];
};

export type ResourcesCmsPayload = {
  metaTitle?: string;
  metaDescription?: string;
  h1?: string;
  heroHeadline?: string;
  heroSubheadline?: string;
};

export type LegalPolicyCmsSubsection = {
  heading: string;
  content: string;
  order?: number;
};

export type LegalPolicyCmsSection = {
  heading: string;
  content: string;
  order?: number;
  subsections?: LegalPolicyCmsSubsection[];
};

export type LegalPolicyCmsPayload = {
  metaTitle?: string;
  metaDescription?: string;
  title?: string;
  lastUpdated?: string;
  introduction?: string;
  sections?: LegalPolicyCmsSection[];
};
