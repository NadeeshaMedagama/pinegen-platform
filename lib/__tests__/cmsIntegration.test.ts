/**
 * End-to-end CMS wiring checks (Supabase): documents expected data flow.
 */
import { cmsDocumentId } from "../cms/cms-document-ids";
import {
  cmsEnvironmentKeyFromHostLike,
  cmsPreviewEnvironmentKey,
  sanitizeCmsEnvironmentKey,
} from "../cms/environment";
import { homePricingFromPathname } from "../cms/pathname-home-pricing";
import { pricingCardCmsDerived } from "../cms/pricing-card-cms-props";
import { selectFreshCmsDraft } from "../cms/draft-recency";
import { seedCmsPageFromMessages } from "../cms/seed-from-messages";
import { diffCmsPayload } from "../cms/payload-diff";
import { mergeRouteSeoForEditor } from "../cms/route-seo-merge";
import { mergePricingCmsPayload } from "../cms/pricing-plan-merge";
import { normalizePricingCmsPayload } from "../cms/normalize-cms-payload";
import {
  cmsPageFromRoutePath,
  cmsRoutePathForPage,
  seoPayloadFromCmsMeta,
} from "../cms/cms-page-route-path";
import { cmsPreviewPath } from "../../apps/cms/app/cms-editor-space/lib/previewPath";
import {
  contactCmsPayloadSchema,
  faqCmsPayloadSchema,
  homeCmsPayloadSchema,
  manualCmsPayloadSchema,
  pricingCmsPayloadSchema,
  resourcesCmsPayloadSchema,
} from "../cms/schemas";

describe("CMS integration matrix", () => {
  it("uses a single production content namespace for all hosts", () => {
    expect(cmsEnvironmentKeyFromHostLike("localhost:3000")).toBe("prod");
    expect(cmsEnvironmentKeyFromHostLike("qa.pinegen.ai")).toBe("prod");
    expect(cmsEnvironmentKeyFromHostLike("www.pinegen.ai")).toBe("prod");
  });

  it("uses matching document ids for editor and public pages", () => {
    expect(cmsDocumentId("home", "en")).toBe("home_en");
    expect(cmsDocumentId("pricing", "fr")).toBe("pricing_fr");
  });

  it("maps pricing URLs to pricing CMS locale rows", () => {
    expect(homePricingFromPathname("/pricing")).toEqual({
      page: "pricing",
      locale: "en",
    });
    expect(homePricingFromPathname("/fr/pricing")).toEqual({
      page: "pricing",
      locale: "fr",
    });
    expect(homePricingFromPathname("/")).toEqual({
      page: "home",
      locale: "en",
    });
  });

  it("preview namespace is stable after sanitization", () => {
    const raw = cmsPreviewEnvironmentKey("prod");
    const stored = sanitizeCmsEnvironmentKey(raw);
    expect(stored).toBe("prod-preview");
    expect(`cms_pages/${stored}/pricing_en`).toBe(
      "cms_pages/prod-preview/pricing_en",
    );
  });

  it("landing and /pricing share plan override rendering", () => {
    const derived = pricingCardCmsDerived(
      "pro",
      {
        id: "pro",
        displayName: "Pro from CMS",
        subtitleLabel: "For Active Traders",
        descriptionLabel: "For traders and developers",
      },
      [{ key: "default" }],
      () => "",
    );
    expect(derived.customTitle).toBe("Pro from CMS");
    expect(derived.customSubtitle).toBe("For Active Traders");
    expect(derived.customDescription).toBe("For traders and developers");
  });

  it("seeds pricing card descriptions for CMS inputs", () => {
    const pricing = seedCmsPageFromMessages("pricing", "en");
    const overrides = pricing.planOverrides as Array<{
      id: string;
      descriptionLabel?: string;
    }>;

    expect(overrides).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "hobby",
          descriptionLabel:
            "For users getting started with AI Pine Script generation.",
        }),
        expect.objectContaining({
          id: "pro",
          descriptionLabel:
            "For traders and developers who want more Pine Script generations.",
        }),
        expect.objectContaining({
          id: "business",
          descriptionLabel:
            "For trading professionals needing high volume generations.",
        }),
      ]),
    );
  });

  it("seeds pricing start building banner copy for CMS inputs", () => {
    const pricing = seedCmsPageFromMessages("pricing", "en");

    expect(pricing).toEqual(
      expect.objectContaining({
        startBuildingSectionTitle: "Start Building Your Strategy Today",
        startBuildingSectionDescription:
          "Convert complex natural language prompts into Error-free code. No coding. No confusion.",
        startBuildingSectionCtaText: "Get Started",
      }),
    );
  });

  it("fills new pricing start building fields into older empty rows", () => {
    const merged = mergePricingCmsPayload(
      {
        startBuildingSectionTitle: "Start Building Your Strategy Today",
        startBuildingSectionDescription:
          "Convert complex natural language prompts into Error-free code. No coding. No confusion.",
        startBuildingSectionCtaText: "Get Started",
      },
      {
        startBuildingSectionTitle: "",
        startBuildingSectionDescription: "",
        startBuildingSectionCtaText: "",
      },
    );

    expect(merged).toEqual(
      expect.objectContaining({
        startBuildingSectionTitle: "Start Building Your Strategy Today",
        startBuildingSectionDescription:
          "Convert complex natural language prompts into Error-free code. No coding. No confusion.",
        startBuildingSectionCtaText: "Get Started",
      }),
    );
  });

  it("fills new pricing description fields into older saved plan overrides", () => {
    const merged = mergePricingCmsPayload(
      {
        planOverrides: [
          {
            id: "hobby",
            displayName: "Basic",
            subtitleLabel: "For Beginners",
            descriptionLabel:
              "For users getting started with AI Pine Script generation.",
          },
        ],
      },
      {
        planOverrides: [
          {
            id: "hobby",
            displayName: "Free from CMS",
            subtitleLabel: "Custom subtitle",
          },
        ],
      },
    );

    expect(merged.planOverrides?.[0]).toEqual({
      id: "hobby",
      displayName: "Free from CMS",
      subtitleLabel: "Custom subtitle",
      descriptionLabel:
        "For users getting started with AI Pine Script generation.",
    });
  });

  it("fills seeded pricing descriptions when saved overrides contain empty text", () => {
    const merged = mergePricingCmsPayload(
      {
        planOverrides: [
          {
            id: "hobby",
            descriptionLabel:
              "For users getting started with AI Pine Script generation.",
          },
        ],
      },
      {
        planOverrides: [
          {
            id: "hobby",
            descriptionLabel: "",
          },
        ],
      },
    );

    expect(merged.planOverrides?.[0]?.descriptionLabel).toBe(
      "For users getting started with AI Pine Script generation.",
    );
  });

  it("fills pricing descriptions after normalizing keyed plan override rows", () => {
    const normalizedSaved = normalizePricingCmsPayload({
      planOverrides: {
        hobby: {
          displayName: "Free from keyed CMS row",
          descriptionLabel: "",
        },
      },
    });

    const merged = mergePricingCmsPayload(
      {
        planOverrides: [
          {
            id: "hobby",
            descriptionLabel:
              "For users getting started with AI Pine Script generation.",
          },
        ],
      },
      normalizedSaved,
    );

    expect(merged.planOverrides?.[0]).toEqual(
      expect.objectContaining({
        id: "hobby",
        displayName: "Free from keyed CMS row",
        descriptionLabel:
          "For users getting started with AI Pine Script generation.",
      }),
    );
  });

  it("does not let an older preview draft override newer published content", () => {
    const published = {
      heroTitleLine1: "Latest published headline",
      updatedAtMs: 2000,
    };
    const draft = {
      heroTitleLine1: "Old draft headline",
      updatedAtMs: 1000,
    };

    expect(selectFreshCmsDraft(published, draft)).toBeNull();
    expect(selectFreshCmsDraft(draft, published)).toBe(published);
  });

  it("uses database row timestamps when they are newer than payload metadata", () => {
    const published = {
      heroTitleLine1: "Direct database update",
      updatedAtMs: 1000,
      updatedAt: "2026-01-01T00:00:05.000Z",
    };
    const draft = {
      heroTitleLine1: "Older draft",
      updatedAtMs: 2000,
      updatedAt: "2026-01-01T00:00:02.000Z",
    };

    expect(selectFreshCmsDraft(published, draft)).toBeNull();
  });

  it("builds partial CMS update payloads with explicit clears", () => {
    expect(
      diffCmsPayload(
        {
          heroTitleLine1: "Old title",
          heroDescription: "Keep this",
          contactSectionTitle: "Old contact title",
          features: [{ title: "Old", description: "Old description" }],
        },
        {
          heroTitleLine1: "New title",
          heroDescription: "Keep this",
          contactSectionTitle: "",
          features: [],
        },
      ),
    ).toEqual({
      heroTitleLine1: "New title",
      contactSectionTitle: "",
      features: [],
    });
  });

  it("loads SEO editor fields from saved draft over published/default values", () => {
    const merged = mergeRouteSeoForEditor(
      {
        metaTitle: "Default title",
        metaDescription: "Default description",
      },
      {
        metaTitle: "Published title",
        metaDescription: "Published description",
        updatedAtMs: 1000,
      },
      {
        metaTitle: "Draft title",
        metaDescription: "Draft description",
        updatedAtMs: 2000,
      },
    );

    expect(merged.published).toEqual({
      metaTitle: "Published title",
      metaDescription: "Published description",
    });
    expect(merged.editor).toEqual({
      metaTitle: "Draft title",
      metaDescription: "Draft description",
    });
  });

  it("ignores stale SEO editor drafts older than published values", () => {
    const merged = mergeRouteSeoForEditor(
      {
        metaTitle: "Default title",
        metaDescription: "Default description",
      },
      {
        metaTitle: "Published title",
        metaDescription: "Published description",
        updatedAtMs: 3000,
      },
      {
        metaTitle: "Old draft title",
        metaDescription: "Old draft description",
        updatedAtMs: 2000,
      },
    );

    expect(merged.editor).toEqual({
      metaTitle: "Published title",
      metaDescription: "Published description",
    });
  });

  it("maps CMS pages to route SEO paths for snippet synchronization", () => {
    expect(cmsRoutePathForPage("home", "en")).toBe("/");
    expect(cmsRoutePathForPage("home", "us")).toBe("/us");
    expect(cmsRoutePathForPage("home", "ar")).toBe("/ar");
    expect(cmsPreviewPath("home", "ar")).toBe("/ar");
    expect(cmsRoutePathForPage("pricing", "fr")).toBe("/fr/pricing");
    expect(cmsRoutePathForPage("contact", "en")).toBe("/help-center/contact-us");
    expect(cmsPageFromRoutePath("/ar")).toEqual({
      page: "home",
      locale: "ar",
    });
    expect(cmsPageFromRoutePath("/fr/pricing")).toEqual({
      page: "pricing",
      locale: "fr",
    });
    expect(cmsPageFromRoutePath("/help-center/contact-us")).toEqual({
      page: "contact",
      locale: "en",
    });
  });

  it("extracts only Google snippet fields for route SEO synchronization", () => {
    expect(
      seoPayloadFromCmsMeta({
        metaTitle: "Updated title",
        metaDescription: "",
        heroTitleLine1: "Not SEO",
      }),
    ).toEqual({
      metaTitle: "Updated title",
      metaDescription: "",
    });
    expect(seoPayloadFromCmsMeta({ heroTitleLine1: "Not SEO" })).toBeNull();
  });

  it("accepts all editable home content sections", () => {
    const parsed = homeCmsPayloadSchema.safeParse({
      heroTitleLine1: "Best Pine Script AI Code",
      heroTitleLine2: "Editor and Generator",
      heroDescription: "Generate Pine Script strategies with AI.",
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
      features: [
        {
          title: "Instant Code Generation",
          description: "Turn an idea into Pine Script.",
          bullets: ["Plain-English prompts", "Compiler-friendly output"],
        },
      ],
      startBuildingSectionTitle: "Start building",
      startBuildingSectionDescription: "Create a strategy faster.",
      startBuildingSectionCtaText: "Get started",
      contactSectionTitle: "Need help?",
      contactSectionDescription: "Talk to us any time.",
      contactSectionCtaText: "Contact us",
      productOverviewTitle: "PineGen AI helps traders build faster.",
      productOverviewSubtitle: "Team PineGen AI",
      productOverviewCtaText: "View Case Study",
      tradingStrategyTitlePart1: "Write a",
      tradingStrategyTitlePart2: "strategy",
      tradingStrategySubtitle: "Describe, generate, validate.",
      tradingStrategySteps: [
        { title: "Describe the idea", description: "Explain the setup." },
      ],
      whyChooseTitlePart1: "Why choose",
      whyChooseTitlePart2: "PineGen AI",
      whyChooseItems: [
        { title: "No coding needed", description: "Use plain English." },
      ],
      planOverrides: [
        {
          id: "pro",
          displayName: "Pro",
          subtitleLabel: "For active traders",
          descriptionLabel: "Build more strategies every month.",
          featureLines: ["50 credits / month", "5 chat threads"],
        },
      ],
      faqs: [{ question: "Can I update homepage content?", answer: "Yes." }],
      metaTitle: "PineGen AI",
      metaDescription: "AI Pine Script generator.",
    });

    expect(parsed.success).toBe(true);
  });

  it("seeds editable homepage section headings from relevant message keys", () => {
    const home = seedCmsPageFromMessages("home", "en");

    expect(home.heroLabel).toBe("Built for traders. Backed by results.");
    expect(home.heroBadgeText).toBe("Best Pine Script Generator for 2026");
    expect(home.keyFeaturesTitle).toBe("PineGen AI Features for TradingView ");
    expect(home.keyFeaturesTitleHighlight).toBe(" Pine Script");
    expect(home.keyFeaturesDescription).toBe(
      " Generate, Debug, and backtest Trading View-ready Pine Script strategies with clearer testing support ",
    );
    expect(home.tradingStrategyTitlePart1).toBe(
      "How to write a Pine Script strategy",
    );
    expect(home.tradingStrategyTitlePart2).toBe("in Three Simple Steps");
    expect(home.tradingStrategySubtitle).toBe(
      "No code. No setup. PineGen AI generates the Pine Script",
    );
    expect(home.tradingStrategySteps).toHaveLength(3);
    expect(home.whyChooseTitlePart1).toBe("Why Choose PineGen AI");
    expect(home.whyChooseTitlePart2).toBe("for Pine Script Automation");
    expect(home.whyChooseItems).toHaveLength(6);
    expect(home.contactSectionTitle).toBe(
      "Your success with PineGen AI matters !",
    );
    expect(home.contactSectionDescription).toBe(
      "Whether you have questions about PineGen AI, need support along the way or want to share your feedback, our team is always ready to listen and help you move forward.",
    );
    expect(home.contactSectionCtaText).toBe("Contact Us");
    expect(home.productOverviewTitle).toBe(
      "PineGen AI is a Pine Script Code Generator built even for traders with no coding knowledge, helps turn trading ideas into compiler-validated strategies that can be refined, tested, and improved faster.",
    );
    expect(home.productOverviewSubtitle).toBe("Team PineGen AI");
    expect(home.productOverviewCtaText).toBe("View Case Study");
  });

  it("seeds the contact help topics dropdown", () => {
    const contact = seedCmsPageFromMessages("contact", "en");

    expect(contact.helpTopicsTitle).toBe("What We Can Help You With");
    expect(contact.helpTopicsDescription).toBe(
      "You can contact PineGen AI for support with a wide range of topics related to the platform.",
    );
    expect(contact.helpTopics).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          question: "Technical Issues",
          answer: expect.stringContaining(
            "Sharing a short explanation of the issue",
          ),
        }),
        expect.objectContaining({
          question: "Feedback and Suggestions",
          answer: expect.stringContaining(
            "Your input can help us understand what users need",
          ),
        }),
      ]),
    );
    expect(contact.contactOptionsTitle).toBe(
      "Which Contact Option Should You Choose?",
    );
    expect(contact.contactOptionsDescription).toBe(
      "If you are not sure which option is best, this quick guide can help.",
    );
    expect(contact.contactOptions).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          label: "Use the contact form",
          description: expect.stringContaining("new support request"),
        }),
        expect.objectContaining({
          label: "Use a meeting",
          description: expect.stringContaining("real time"),
        }),
      ]),
    );
    expect(contact.messageDetailsTitle).toBe(
      "What to Include in Your Message",
    );
    expect(contact.messageDetailsBody).toEqual(
      expect.stringContaining("To help us support you faster"),
    );
    expect(contact.messageDetailsListTitle).toBe(
      "Helpful details to include:",
    );
    expect(contact.messageDetailsItems).toEqual(
      expect.arrayContaining([
        "What you were trying to do",
        "A screenshot if available",
      ]),
    );
    expect(contact.feedbackTitle).toBe("Send Feedback or Share an Idea");
    expect(contact.feedbackBody).toEqual(
      expect.stringContaining("share ideas that may help improve PineGen AI"),
    );
    expect(contact.beforeContactTitle).toBe("Before You Contact Us");
    expect(contact.beforeContactBody).toEqual(expect.stringContaining("[FAQ](/faq)"));
    expect(contact.beforeContactBody).toEqual(
      expect.stringContaining("[YouTube channel](https://www.youtube.com/@pinegenai)"),
    );
    expect(contact.hereToHelpTitle).toBe("We're Here to Help");
    expect(contact.hereToHelpBody).toEqual(
      expect.stringContaining("Our goal is to make PineGen AI easier to use"),
    );
  });

  it("seeds FAQ bottom CTA sections for CMS inputs", () => {
    const faq = seedCmsPageFromMessages("faq", "en");

    expect(faq).toEqual(
      expect.objectContaining({
        contactCtaTitle: "Still have question?",
        contactCtaDescription:
          "If you have any questions or need further information, don't hesitate to contact us. We are here to help you!",
        contactCtaButtonLabel: "Get in Touch",
        introLinkLabel: "Chat to our friendly team!",
        introLinkHref: "/contact-us",
        startBuildingSectionTitle:
          "Start Building TradingView Strategies with PineGen AI Today",
        startBuildingSectionDescription:
          "Turn trading ideas into validated strategies with AI",
        startBuildingSectionCtaText: "Get Started",
      }),
    );
  });

  it("accepts explicit cleared values from CMS editor payloads", () => {
    expect(
      homeCmsPayloadSchema.safeParse({
        heroTitleLine1: "",
        heroBadgeText: "",
        heroLabel: "",
        keyFeaturesTitle: "",
        keyFeaturesTitleHighlight: "",
        keyFeaturesDescription: "",
        productOverviewTitle: "",
        productOverviewSubtitle: "",
        productOverviewCtaText: "",
        tradingStrategySteps: [],
        whyChooseItems: [],
        features: [],
        faqs: [],
      }).success,
    ).toBe(true);
    expect(
      pricingCmsPayloadSchema.safeParse({
        metaTitle: "",
        metaDescription: "",
        startBuildingSectionTitle: "",
        startBuildingSectionDescription: "",
        startBuildingSectionCtaText: "",
        pricingFaqs: [],
        planOverrides: [
          {
            id: "hobby",
            displayName: "",
            subtitleLabel: "",
            descriptionLabel: "",
            featureLines: [],
          },
        ],
      }).success,
    ).toBe(true);
    expect(
      faqCmsPayloadSchema.safeParse({
        metaTitle: "",
        metaDescription: "",
        h1: "",
        introText: "",
        introLinkLabel: "",
        introLinkHref: "",
        contactCtaTitle: "",
        contactCtaDescription: "",
        contactCtaButtonLabel: "",
        startBuildingSectionTitle: "",
        startBuildingSectionDescription: "",
        startBuildingSectionCtaText: "",
        categories: [],
        items: [],
      }).success,
    ).toBe(true);
    expect(
      contactCmsPayloadSchema.safeParse({
        metaTitle: "",
        metaDescription: "",
        heroTitle: "",
        heroSubtitle: "",
        helpTopicsTitle: "",
        helpTopicsDescription: "",
        helpTopics: [],
        contactOptionsTitle: "",
        contactOptionsDescription: "",
        contactOptions: [],
        messageDetailsTitle: "",
        messageDetailsBody: "",
        messageDetailsListTitle: "",
        messageDetailsItems: [],
        feedbackTitle: "",
        feedbackBody: "",
        beforeContactTitle: "",
        beforeContactBody: "",
        hereToHelpTitle: "",
        hereToHelpBody: "",
        faqTitle: "",
        faqItems: [],
        stillNeedHelpTitle: "",
        stillNeedHelpDescription: "",
        stillNeedHelpButtonLabel: "",
      }).success,
    ).toBe(true);
    expect(
      manualCmsPayloadSchema.safeParse({
        metaTitle: "",
        metaDescription: "",
        h1: "",
        headerSubtitle: "",
        navGroups: [],
        pages: [],
      }).success,
    ).toBe(true);
    expect(
      resourcesCmsPayloadSchema.safeParse({
        metaTitle: "",
        metaDescription: "",
        h1: "",
        heroHeadline: "",
        heroSubheadline: "",
      }).success,
    ).toBe(true);
  });
});
