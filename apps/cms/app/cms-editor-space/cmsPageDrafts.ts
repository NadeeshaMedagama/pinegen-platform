import type {
  ContactCmsPayload,
  FaqCmsPayload,
  FeaturesCmsPayload,
  LegalPolicyCmsPayload,
  ManualCmsPayload,
  ResourcesCmsPayload,
} from "@/lib/cms/types";

export type FaqRow = { question: string; answer: string };
export type FaqPageRow = FaqRow & { order: string; isVisible: boolean };
export type ContactOptionRow = {
  label: string;
  description: string;
  order: string;
  isVisible: boolean;
};
/** @deprecated Legacy flat chapter rows */
export type ManualSectionRow = {
  sectionTitle: string;
  sectionBody: string;
  order: string;
  isVisible: boolean;
};

export type ManualNavGroupRow = {
  id: string;
  title: string;
  order: string;
  isVisible: boolean;
};

export type ManualBlockRow = {
  _clientId?: string;
  type: string;
  text: string;
  imageUrl: string;
  imageAlt: string;
  href: string;
  order: string;
};

export type ManualPageRow = {
  _clientId?: string;
  slug: string;
  title: string;
  sidebarLabel: string;
  navGroupId: string;
  order: string;
  isVisible: boolean;
  blocks: ManualBlockRow[];
};

export type FaqCategoryRow = {
  name: string;
  slug: string;
  order: string;
  isVisible: boolean;
};

export type FaqItemRow = {
  question: string;
  answer: string;
  categorySlug: string;
  order: string;
  isVisible: boolean;
};

export type FaqDraft = {
  metaTitle: string;
  metaDescription: string;
  h1: string;
  introText: string;
  introLinkLabel: string;
  introLinkHref: string;
  contactCtaTitle: string;
  contactCtaDescription: string;
  contactCtaButtonLabel: string;
  startBuildingSectionTitle: string;
  startBuildingSectionDescription: string;
  startBuildingSectionCtaText: string;
  categories: FaqCategoryRow[];
  items: FaqItemRow[];
};

export type ContactDraft = {
  metaTitle: string;
  metaDescription: string;
  heroTitle: string;
  heroSubtitle: string;
  helpTopicsTitle: string;
  helpTopicsDescription: string;
  helpTopics: FaqPageRow[];
  contactOptionsTitle: string;
  contactOptionsDescription: string;
  contactOptions: ContactOptionRow[];
  messageDetailsTitle: string;
  messageDetailsBody: string;
  messageDetailsListTitle: string;
  messageDetailsItemsText: string;
  feedbackTitle: string;
  feedbackBody: string;
  beforeContactTitle: string;
  beforeContactBody: string;
  hereToHelpTitle: string;
  hereToHelpBody: string;
  faqTitle: string;
  faqItems: FaqPageRow[];
  stillNeedHelpTitle: string;
  stillNeedHelpDescription: string;
  stillNeedHelpButtonLabel: string;
  stillNeedHelpButtonLink: string;
};

export type ManualDraft = {
  metaTitle: string;
  metaDescription: string;
  h1: string;
  headerSubtitle: string;
  navGroups: ManualNavGroupRow[];
  pages: ManualPageRow[];
};

export type ResourcesDraft = {
  metaTitle: string;
  metaDescription: string;
  h1: string;
  heroHeadline: string;
  heroSubheadline: string;
};

export type FeaturesDraft = {
  metaTitle: string;
  metaDescription: string;
  h1: string;
  introText: string;
  sections: FeaturesCmsPayload["sections"];
};

export type LegalPolicySubsectionRow = {
  heading: string;
  content: string;
  order: string;
};

export type LegalPolicySectionRow = {
  heading: string;
  content: string;
  order: string;
  subsections: LegalPolicySubsectionRow[];
};

export type LegalPolicyDraft = {
  metaTitle: string;
  metaDescription: string;
  title: string;
  lastUpdated: string;
  introduction: string;
  sections: LegalPolicySectionRow[];
};

export function emptyFaqDraft(): FaqDraft {
  return {
    metaTitle: "",
    metaDescription: "",
    h1: "FAQ",
    introText: "",
    introLinkLabel: "Chat to our friendly team!",
    introLinkHref: "/help-center/contact-us",
    contactCtaTitle: "Still have question?",
    contactCtaDescription:
      "If you have any questions or need further information, don't hesitate to contact us. We are here to help you!",
    contactCtaButtonLabel: "Get in Touch",
    startBuildingSectionTitle:
      "Start Building TradingView Strategies with PineGen AI Today",
    startBuildingSectionDescription:
      "Turn trading ideas into validated strategies with AI",
    startBuildingSectionCtaText: "Get Started",
    categories: [
      { name: "About PineGen AI", slug: "about", order: "0", isVisible: true },
    ],
    items: [
      {
        question: "",
        answer: "",
        categorySlug: "about",
        order: "0",
        isVisible: true,
      },
    ],
  };
}

export function emptyLegalPolicyDraft(): LegalPolicyDraft {
  return {
    metaTitle: "",
    metaDescription: "",
    title: "",
    lastUpdated: "",
    introduction: "",
    sections: [],
  };
}

export function emptyContactDraft(): ContactDraft {
  return {
    metaTitle: "",
    metaDescription: "",
    heroTitle: "Contact Us",
    heroSubtitle:
      "Having an issue with PineGen AI? Chat with us 24/7 and we'll help you resolve it.",
    helpTopicsTitle: "What We Can Help You With",
    helpTopicsDescription:
      "You can contact PineGen AI for support with a wide range of topics related to the platform.",
    helpTopics: [{ question: "", answer: "", order: "0", isVisible: true }],
    contactOptionsTitle: "Which Contact Option Should You Choose?",
    contactOptionsDescription:
      "If you are not sure which option is best, this quick guide can help.",
    contactOptions: [
      { label: "", description: "", order: "0", isVisible: true },
    ],
    messageDetailsTitle: "What to Include in Your Message",
    messageDetailsBody:
      "To help us support you faster, please include a few helpful details in your message. Let us know what you were trying to do, what happened, and what kind of help you need. If your question is related to PineGen AI usage, it also helps to share your prompt, script, or a short explanation of the result you expected.\n\nIf you are reporting a technical issue, please include the exact error message if you have it. A screenshot can also be helpful when it makes the issue easier to understand. You do not need to send a long message, but including the right details can help us guide you more clearly.",
    messageDetailsListTitle: "Helpful details to include:",
    messageDetailsItemsText:
      "What you were trying to do\nWhat happened\nYour prompt or script\nAny error message\nA screenshot if available",
    feedbackTitle: "Send Feedback or Share an Idea",
    feedbackBody:
      "The Contact Us page is not only for problems or support requests. It is also a place where you can share ideas that may help improve PineGen AI.\n\nIf you have a suggestion for a feature, an idea for a better workflow, or feedback based on your experience using the platform, we would love to hear it. User feedback plays an important role in helping us improve the product over time.",
    beforeContactTitle: "Before You Contact Us",
    beforeContactBody:
      "Before sending your message, we recommend checking the [FAQ](/help-center/frequently-asked-questions) and [Manual](/help-center/user-manual) first. These resources can help answer common questions, explain how PineGen AI works, and guide you through basic platform usage. In many cases, they may already provide the information you need, which can save time and help you move forward more quickly.\n\nThe [FAQ](/help-center/frequently-asked-questions) is useful for quick answers about general topics such as account access, billing, support options, and how to get help with Pine Script strategy generation. The [Manual](/help-center/user-manual) is a better place to look if you want more detailed guidance on how to use PineGen AI, understand platform features, and improve your overall workflow.\n\nYou may also find it helpful to explore the [Resources page](/resources) and our [YouTube channel](https://www.youtube.com/@pinegenai). These include useful content such as case studies, user guides, Pine Script strategies, blog articles, and videos that can help you learn more and solve simpler questions on your own.\n\nIf you still need help after checking these resources, feel free to contact us. Whether your question is technical, account-related, or connected to strategy generation, you can use the options on this page to reach out and get the support you need.",
    hereToHelpTitle: "We're Here to Help",
    hereToHelpBody:
      "Our goal is to make PineGen AI easier to use, easier to understand, and more helpful for every user. Whether you are contacting us with a support issue, a general question, a billing concern, or a business inquiry, we want the process to feel simple and clear.\n\nIf you still have questions after reading this page, just use the contact form, send an email, or choose the meeting option that fits your needs best.",
    faqTitle: "Frequently Asked Questions",
    faqItems: [{ question: "", answer: "", order: "0", isVisible: true }],
    stillNeedHelpTitle: "Still need help?",
    stillNeedHelpDescription:
      "Send us a message and our team will be happy to assist you.",
    stillNeedHelpButtonLabel: "Send Message",
    stillNeedHelpButtonLink: "",
  };
}

const MANUAL_BLOCK_TYPES = [
  "h1",
  "h2",
  "h3",
  "p",
  "li",
  "image",
  "divider",
  "link",
] as const;

export function emptyManualBlock(order = "0"): ManualBlockRow {
  return {
    _clientId: Math.random().toString(36).slice(2),
    type: "p",
    text: "",
    imageUrl: "",
    imageAlt: "",
    href: "",
    order,
  };
}

export function emptyManualPage(order = "0"): ManualPageRow {
  return {
    _clientId: Math.random().toString(36).slice(2),
    slug: "",
    title: "",
    sidebarLabel: "",
    navGroupId: "",
    order,
    isVisible: true,
    blocks: [emptyManualBlock("0")],
  };
}

export function emptyManualDraft(): ManualDraft {
  return {
    metaTitle: "",
    metaDescription: "",
    h1: "Manual",
    headerSubtitle: "",
    navGroups: [
      {
        id: "gettingStarted",
        title: "Getting Started",
        order: "0",
        isVisible: true,
      },
    ],
    pages: [emptyManualPage("0")],
  };
}

export function emptyResourcesDraft(): ResourcesDraft {
  return {
    metaTitle: "",
    metaDescription: "",
    h1: "",
    heroHeadline: "",
    heroSubheadline: "",
  };
}

export function emptyFeaturesDraft(): FeaturesDraft {
  return {
    metaTitle: "",
    metaDescription: "",
    h1: "Features",
    introText: "",
    sections: [],
  };
}

function contactFaqRowsFromPayload(
  items: ContactCmsPayload["faqItems"],
): FaqPageRow[] {
  const rows = (items ?? []).map((item, i) => ({
    question: item.question ?? "",
    answer: item.answer ?? "",
    order: String(item.order ?? i),
    isVisible: item.isVisible !== false,
  }));
  return rows.length
    ? rows
    : [{ question: "", answer: "", order: "0", isVisible: true }];
}

function contactOptionRowsFromPayload(
  items: ContactCmsPayload["contactOptions"],
): ContactOptionRow[] {
  const rows = (items ?? []).map((item, i) => ({
    label: item.label ?? "",
    description: item.description ?? "",
    order: String(item.order ?? i),
    isVisible: item.isVisible !== false,
  }));
  return rows.length
    ? rows
    : [{ label: "", description: "", order: "0", isVisible: true }];
}

export function faqFromPartial(p: Partial<FaqCmsPayload>): FaqDraft {
  const base = emptyFaqDraft();
  const categories = (p.categories ?? []).map((c, i) => ({
    name: c.name ?? "",
    slug: c.slug ?? "",
    order: String(c.order ?? i),
    isVisible: c.isVisible !== false,
  }));
  const items = (p.items ?? []).map((item, i) => ({
    question: item.question ?? "",
    answer: item.answer ?? "",
    categorySlug: item.categorySlug ?? "",
    order: String(item.order ?? i),
    isVisible: item.isVisible !== false,
  }));
  return {
    metaTitle: p.metaTitle ?? "",
    metaDescription: p.metaDescription ?? "",
    h1: p.h1 ?? "FAQ",
    introText: p.introText ?? "",
    introLinkLabel: p.introLinkLabel?.trim() || base.introLinkLabel,
    introLinkHref: p.introLinkHref?.trim() || base.introLinkHref,
    contactCtaTitle: p.contactCtaTitle?.trim() || base.contactCtaTitle,
    contactCtaDescription:
      p.contactCtaDescription?.trim() || base.contactCtaDescription,
    contactCtaButtonLabel:
      p.contactCtaButtonLabel?.trim() || base.contactCtaButtonLabel,
    startBuildingSectionTitle:
      p.startBuildingSectionTitle?.trim() || base.startBuildingSectionTitle,
    startBuildingSectionDescription:
      p.startBuildingSectionDescription?.trim() ||
      base.startBuildingSectionDescription,
    startBuildingSectionCtaText:
      p.startBuildingSectionCtaText?.trim() || base.startBuildingSectionCtaText,
    categories: categories.length ? categories : base.categories,
    items: items.length ? items : base.items,
  };
}

export function contactFromPartial(
  p: Partial<ContactCmsPayload>,
): ContactDraft {
  const base = emptyContactDraft();
  return {
    metaTitle: p.metaTitle ?? base.metaTitle,
    metaDescription: p.metaDescription ?? base.metaDescription,
    heroTitle: p.heroTitle ?? base.heroTitle,
    heroSubtitle: p.heroSubtitle ?? base.heroSubtitle,
    helpTopicsTitle: p.helpTopicsTitle ?? base.helpTopicsTitle,
    helpTopicsDescription:
      p.helpTopicsDescription ?? base.helpTopicsDescription,
    helpTopics: contactFaqRowsFromPayload(p.helpTopics),
    contactOptionsTitle: p.contactOptionsTitle ?? base.contactOptionsTitle,
    contactOptionsDescription:
      p.contactOptionsDescription ?? base.contactOptionsDescription,
    contactOptions: contactOptionRowsFromPayload(p.contactOptions),
    messageDetailsTitle: p.messageDetailsTitle ?? base.messageDetailsTitle,
    messageDetailsBody: p.messageDetailsBody ?? base.messageDetailsBody,
    messageDetailsListTitle:
      p.messageDetailsListTitle ?? base.messageDetailsListTitle,
    messageDetailsItemsText: (p.messageDetailsItems ?? []).join("\n"),
    feedbackTitle: p.feedbackTitle ?? base.feedbackTitle,
    feedbackBody: p.feedbackBody ?? base.feedbackBody,
    beforeContactTitle: p.beforeContactTitle ?? base.beforeContactTitle,
    beforeContactBody: p.beforeContactBody ?? base.beforeContactBody,
    hereToHelpTitle: p.hereToHelpTitle ?? base.hereToHelpTitle,
    hereToHelpBody: p.hereToHelpBody ?? base.hereToHelpBody,
    faqTitle: p.faqTitle ?? base.faqTitle,
    faqItems: contactFaqRowsFromPayload(p.faqItems),
    stillNeedHelpTitle: p.stillNeedHelpTitle ?? base.stillNeedHelpTitle,
    stillNeedHelpDescription:
      p.stillNeedHelpDescription ?? base.stillNeedHelpDescription,
    stillNeedHelpButtonLabel:
      p.stillNeedHelpButtonLabel ?? base.stillNeedHelpButtonLabel,
    stillNeedHelpButtonLink:
      p.stillNeedHelpButtonLink ?? base.stillNeedHelpButtonLink,
  };
}

export function manualFromPartial(p: Partial<ManualCmsPayload>): ManualDraft {
  const navGroups = (p.navGroups ?? []).map((g, i) => ({
    id: g.id ?? "",
    title: g.title ?? "",
    order: String(g.order ?? i),
    isVisible: g.isVisible !== false,
  }));

  const pages = (p.pages ?? []).map((page, i) => ({
    _clientId: Math.random().toString(36).slice(2),
    slug: page.slug ?? "",
    title: page.title ?? "",
    sidebarLabel: page.sidebarLabel ?? "",
    navGroupId: page.navGroupId ?? "",
    order: String(page.order ?? i),
    isVisible: page.isVisible !== false,
    blocks: (page.blocks ?? []).map((b, j) => ({
      _clientId: Math.random().toString(36).slice(2),
      type: b.type ?? "p",
      text: b.text ?? "",
      imageUrl: b.imageUrl ?? "",
      imageAlt: b.imageAlt ?? "",
      href: b.href ?? "",
      order: String(b.order ?? j),
    })),
  }));

  if (pages.length) {
    return {
      metaTitle: p.metaTitle ?? "",
      metaDescription: p.metaDescription ?? "",
      h1: p.h1 ?? "Manual",
      headerSubtitle: p.headerSubtitle ?? "",
      navGroups: navGroups.length ? navGroups : emptyManualDraft().navGroups,
      pages,
    };
  }

  const legacy = (p.sections ?? []).map((s, i) => ({
    _clientId: Math.random().toString(36).slice(2),
    slug: `section-${i}`,
    title: s.sectionTitle ?? "",
    sidebarLabel: s.sectionTitle ?? "",
    navGroupId: "legacy",
    order: String(s.order ?? i),
    isVisible: s.isVisible !== false,
    blocks: [
      {
        _clientId: Math.random().toString(36).slice(2),
        type: "h1",
        text: s.sectionTitle ?? "",
        imageUrl: "",
        imageAlt: "",
        href: "",
        order: "0",
      },
      {
        _clientId: Math.random().toString(36).slice(2),
        type: "p",
        text: s.sectionBody ?? "",
        imageUrl: "",
        imageAlt: "",
        href: "",
        order: "1",
      },
    ],
  }));

  return {
    metaTitle: p.metaTitle ?? "",
    metaDescription: p.metaDescription ?? "",
    h1: p.h1 ?? "Manual",
    headerSubtitle: p.headerSubtitle ?? "",
    navGroups: legacy.length
      ? [{ id: "legacy", title: "Manual", order: "0", isVisible: true }]
      : emptyManualDraft().navGroups,
    pages: legacy.length ? legacy : emptyManualDraft().pages,
  };
}

export function resourcesFromPartial(
  p: Partial<ResourcesCmsPayload>,
): ResourcesDraft {
  return {
    metaTitle: p.metaTitle ?? "",
    metaDescription: p.metaDescription ?? "",
    h1: p.h1 ?? "",
    heroHeadline: p.heroHeadline ?? "",
    heroSubheadline: p.heroSubheadline ?? "",
  };
}

export function featuresFromPartial(
  p: Partial<FeaturesCmsPayload>,
): FeaturesDraft {
  const base = emptyFeaturesDraft();
  return {
    metaTitle: p.metaTitle ?? base.metaTitle,
    metaDescription: p.metaDescription ?? base.metaDescription,
    h1: p.h1 ?? base.h1,
    introText: p.introText ?? base.introText,
    sections: p.sections ?? [],
  };
}

export function legalPolicyFromPartial(
  p: Partial<LegalPolicyCmsPayload>,
): LegalPolicyDraft {
  return {
    metaTitle: p.metaTitle ?? "",
    metaDescription: p.metaDescription ?? "",
    title: p.title ?? "",
    lastUpdated: p.lastUpdated ?? "",
    introduction: p.introduction ?? "",
    sections: (p.sections ?? []).map((section, i) => ({
      heading: section.heading ?? "",
      content: section.content ?? "",
      order: String(section.order ?? i),
      subsections: (section.subsections ?? []).map((subsection, j) => ({
        heading: subsection.heading ?? "",
        content: subsection.content ?? "",
        order: String(subsection.order ?? j),
      })),
    })),
  };
}

export function buildFaqPayload(d: FaqDraft): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  out.metaTitle = d.metaTitle.trim();
  out.metaDescription = d.metaDescription.trim();
  out.h1 = d.h1.trim();
  out.introText = d.introText.trim();
  out.introLinkLabel = d.introLinkLabel.trim();
  out.introLinkHref = d.introLinkHref.trim();
  out.contactCtaTitle = d.contactCtaTitle.trim();
  out.contactCtaDescription = d.contactCtaDescription.trim();
  out.contactCtaButtonLabel = d.contactCtaButtonLabel.trim();
  out.startBuildingSectionTitle = d.startBuildingSectionTitle.trim();
  out.startBuildingSectionDescription =
    d.startBuildingSectionDescription.trim();
  out.startBuildingSectionCtaText = d.startBuildingSectionCtaText.trim();

  const categories = d.categories
    .map((row, i) => ({
      name: row.name.trim(),
      slug: row.slug.trim().toLowerCase(),
      order: Number.parseInt(row.order, 10) || i,
      isVisible: row.isVisible,
    }))
    .filter((x) => x.name && x.slug);
  out.categories = categories;

  const items = d.items
    .map((row, i) => ({
      question: row.question.trim(),
      answer: row.answer.trim(),
      categorySlug: row.categorySlug.trim().toLowerCase(),
      order: Number.parseInt(row.order, 10) || i,
      isVisible: row.isVisible,
    }))
    .filter((x) => x.question && x.answer && x.categorySlug);
  out.items = items;

  return out;
}

export function buildContactPayload(d: ContactDraft): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  out.metaTitle = d.metaTitle.trim();
  out.metaDescription = d.metaDescription.trim();
  out.heroTitle = d.heroTitle.trim();
  out.heroSubtitle = d.heroSubtitle.trim();
  out.helpTopicsTitle = d.helpTopicsTitle.trim();
  out.helpTopicsDescription = d.helpTopicsDescription.trim();
  const helpTopics = d.helpTopics
    .map((row, i) => ({
      question: row.question.trim(),
      answer: row.answer.trim(),
      order: Number.parseInt(row.order, 10) || i,
      isVisible: row.isVisible,
    }))
    .filter((x) => x.question && x.answer);
  out.helpTopics = helpTopics;
  out.contactOptionsTitle = d.contactOptionsTitle.trim();
  out.contactOptionsDescription = d.contactOptionsDescription.trim();
  const contactOptions = d.contactOptions
    .map((row, i) => ({
      label: row.label.trim(),
      description: row.description.trim(),
      order: Number.parseInt(row.order, 10) || i,
      isVisible: row.isVisible,
    }))
    .filter((x) => x.label && x.description);
  out.contactOptions = contactOptions;
  out.messageDetailsTitle = d.messageDetailsTitle.trim();
  out.messageDetailsBody = d.messageDetailsBody.trim();
  out.messageDetailsListTitle = d.messageDetailsListTitle.trim();
  out.messageDetailsItems = d.messageDetailsItemsText
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
  out.feedbackTitle = d.feedbackTitle.trim();
  out.feedbackBody = d.feedbackBody.trim();
  out.beforeContactTitle = d.beforeContactTitle.trim();
  out.beforeContactBody = d.beforeContactBody.trim();
  out.hereToHelpTitle = d.hereToHelpTitle.trim();
  out.hereToHelpBody = d.hereToHelpBody.trim();
  out.faqTitle = d.faqTitle.trim();
  const faqItems = d.faqItems
    .map((row, i) => ({
      question: row.question.trim(),
      answer: row.answer.trim(),
      order: Number.parseInt(row.order, 10) || i,
      isVisible: row.isVisible,
    }))
    .filter((x) => x.question && x.answer);
  out.faqItems = faqItems;
  out.stillNeedHelpTitle = d.stillNeedHelpTitle.trim();
  out.stillNeedHelpDescription = d.stillNeedHelpDescription.trim();
  out.stillNeedHelpButtonLabel = d.stillNeedHelpButtonLabel.trim();
  out.stillNeedHelpButtonLink = d.stillNeedHelpButtonLink.trim();
  return out;
}

export function buildManualPayload(d: ManualDraft): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  out.metaTitle = d.metaTitle.trim();
  out.metaDescription = d.metaDescription.trim();
  out.h1 = d.h1.trim();
  out.headerSubtitle = d.headerSubtitle.trim();

  const navGroups = d.navGroups
    .map((row, i) => {
      const id = row.id.trim();
      const title = row.title.trim() || id;
      return {
        id,
        title,
        order: Number.parseInt(row.order, 10) || i,
        isVisible: row.isVisible,
      };
    })
    .filter((x) => x.id);
  out.navGroups = navGroups;

  const pages = d.pages
    .map((row, i) => {
      const blocks = row.blocks
        .map((b, j) => {
          const type = MANUAL_BLOCK_TYPES.includes(
            b.type as (typeof MANUAL_BLOCK_TYPES)[number],
          )
            ? b.type
            : "p";
          const block: Record<string, unknown> = {
            type,
            order: Number.parseInt(b.order, 10) || j,
          };
          if (b._clientId) block._clientId = b._clientId;
          if (b.text.trim()) block.text = b.text.trim();
          if (b.imageUrl.trim()) block.imageUrl = b.imageUrl.trim();
          if (b.imageAlt.trim()) block.imageAlt = b.imageAlt.trim();
          if (b.href.trim()) block.href = b.href.trim();
          return block;
        })
        .filter((b) => {
          if (b.type === "image") return Boolean(b.imageUrl);
          if (b.type === "divider") return true;
          return Boolean(b.text || b.href);
        });

      const sidebarLabel = row.sidebarLabel.trim();
      const title =
        row.title.trim() ||
        sidebarLabel ||
        row.blocks.find((b) => b.type === "h1")?.text.trim() ||
        row.slug.trim();

      const outPage: Record<string, unknown> = {
        slug: row.slug.trim().toLowerCase(),
        title,
        sidebarLabel,
        navGroupId: row.navGroupId.trim(),
        order: Number.parseInt(row.order, 10) || i,
        isVisible: row.isVisible,
        blocks,
      };
      if (row._clientId) outPage._clientId = row._clientId;
      return outPage;
    })
    .filter(
      (x) =>
        x.slug && x.sidebarLabel && x.title && x.navGroupId && Array.isArray(x.blocks) && x.blocks.length,
    );

  out.pages = pages;
  return out;
}

export function buildResourcesPayload(
  d: ResourcesDraft,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  out.metaTitle = d.metaTitle.trim();
  out.metaDescription = d.metaDescription.trim();
  out.h1 = d.h1.trim();
  out.heroHeadline = d.heroHeadline.trim();
  out.heroSubheadline = d.heroSubheadline.trim();
  return out;
}

export function buildFeaturesPayload(d: FeaturesDraft): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  out.metaTitle = d.metaTitle.trim();
  out.metaDescription = d.metaDescription.trim();
  out.h1 = d.h1.trim();
  out.introText = d.introText.trim();
  out.sections = d.sections;
  return out;
}

export function buildLegalPolicyPayload(
  d: LegalPolicyDraft,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  out.metaTitle = d.metaTitle.trim();
  out.metaDescription = d.metaDescription.trim();
  out.title = d.title.trim();
  out.lastUpdated = d.lastUpdated.trim();
  out.introduction = d.introduction.trim();
  out.sections = d.sections
    .map((section, i) => ({
      heading: section.heading.trim(),
      content: section.content.trim(),
      order: Number.parseInt(section.order, 10) || i,
      subsections: section.subsections
        .map((subsection, j) => ({
          heading: subsection.heading.trim(),
          content: subsection.content.trim(),
          order: Number.parseInt(subsection.order, 10) || j,
        }))
        .filter((subsection) => subsection.heading),
    }))
    .filter((section) => section.heading);
  return out;
}
