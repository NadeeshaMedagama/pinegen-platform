"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Settings, X } from "lucide-react";
import type {
  ContactCmsPayload,
  FaqCmsPayload,
  HomeCmsPayload,
  LegalPolicyCmsPayload,
  ManualCmsPayload,
  PricingCmsPayload,
  PricingPlanCmsOverride,
  ResourcesCmsPayload,
  CmsPageKey,
} from "@/lib/cms/types";
import {
  buildContactPayload,
  buildFaqPayload,
  buildLegalPolicyPayload,
  buildManualPayload,
  buildResourcesPayload,
  buildFeaturesPayload,
  contactFromPartial,
  emptyContactDraft,
  emptyFaqDraft,
  emptyLegalPolicyDraft,
  emptyManualDraft,
  emptyResourcesDraft,
  emptyFeaturesDraft,
  faqFromPartial,
  legalPolicyFromPartial,
  manualFromPartial,
  resourcesFromPartial,
  featuresFromPartial,
  type ContactDraft,
  type FaqDraft,
  type LegalPolicyDraft,
  type ManualDraft,
  type ResourcesDraft,
  type FeaturesDraft,
} from "./cmsPageDrafts";
import {
  ContactForm,
  FaqForm,
  LegalPolicyForm,
  ManualForm,
  ResourcesForm,
  FeaturesForm,
} from "./CmsSecondaryPageForms";
import { cmsFieldFriendlyName } from "@/lib/cms/cms-field-labels";
import {
  CMS_PREVIEW_SITE_LABELS,
  CMS_PREVIEW_SITE_TARGET_ORDER,
  type CmsPreviewSiteTarget,
} from "@/lib/cms/preview-site-targets";
import { cmsPreviewPath } from "./lib/previewPath";
import {
  readCmsEditorStateFromUrl,
  writeCmsEditorStateToUrl,
} from "./lib/editorUrlState";
import {
  CMS_PUBLISH_CONFIRM_HEADER,
  CMS_PUBLISH_CONFIRM_VALUE,
} from "@/lib/cms/publish-constants";
import { diffCmsPayload, hasCmsPayloadChanges } from "@/lib/cms/payload-diff";
import { mergePricingCmsPayload } from "@/lib/cms/pricing-plan-merge";
import { normalizePricingCmsPayload } from "@/lib/cms/normalize-cms-payload";
import { pricingPlanDescriptionDefault } from "@/lib/cms/pricing-description-defaults";
import { getDefaultPricingComparisonRows } from "@/lib/cms/pricing-comparison-defaults";
import {
  ACTIVE_GEO_CMS_LOCALES,
  CMS_LOCALE_LABELS,
} from "@/lib/cms/cms-locales";
import {
  CMS_PAGE_LABELS,
  CMS_REGION_QUICK_NAV,
  cmsLocaleScopeHint,
  cmsPagesForLocale,
  coerceCmsPageForLocale,
  defaultCmsPageForLocale,
  isCmsPageAvailableForLocale,
  isGccCmsLocale,
} from "@/lib/cms/region-page-config";
import CmsEditorSeoTab from "./CmsEditorSeoTab";
import { CmsCollapsibleSection } from "./CmsCollapsibleSection";
import type { CmsPermission, CmsRole } from "@/lib/cms/rbac";
import {
  cmsActionDeleteClass,
  cmsActionRestoreClass,
  cmsAlertInfoClass,
  cmsAlertLockClass,
  cmsAlertWarningClass,
  cmsBtnIcon,
  cmsBtnPrimary,
  cmsBtnSecondary,
  cmsBtnSecondaryMuted,
  cmsCardClass,
  cmsChangedFieldBadgeClass,
  cmsChangedFieldsClass,
  cmsCodeInlineClass,
  cmsCopyBtnClass,
  cmsDividerClass,
  cmsEmptyStateClass,
  cmsEnvBadgeClass,
  cmsEnvBadgeValueClass,
  cmsHeadingLg,
  cmsHistoryProtectedClass,
  cmsIframeWrapClass,
  cmsInputClass,
  cmsLabelClass,
  cmsLinkClass,
  cmsModalClass,
  cmsNestedPanelClass,
  cmsPanelDividerClass,
  cmsPillSelectClass,
  cmsPreviewBannerClass,
  cmsPreviewSiteActiveClass,
  cmsPreviewSiteInactiveClass,
  cmsRemoveLinkClass,
  cmsBtnDanger,
  cmsSectionPanelClass,
  cmsShowPasswordBtnClass,
  cmsStatusBoxClass,
  cmsTabBadgeClass,
  cmsTabClass,
  cmsTabListBorder,
  cmsTableHeadClass,
  cmsTableRowBorderClass,
  cmsTextMuted,
  cmsTextMutedXs,
  cmsTextPrimary,
  cmsTextSecondary,
} from "./cms-ui-classes";

type PageKey = CmsPageKey;

type FeatureRow = { title: string; description: string; bulletsText: string };
type WhyChooseRow = { title: string; description: string };
type TradingStrategyRow = { title: string; description: string };
type FaqRow = { question: string; answer: string };

const WHY_CHOOSE_CARD_LABELS = [
  "Card 1 - No Coding Needed",
  "Card 2 - Error Free",
  "Card 3 - Real-time Code Compilation",
  "Card 4 - Cost Effective",
  "Card 5 - Safe & Cloud-Based",
  "Card 6 - Smart Debugging",
] as const;

function emptyWhyChooseRows(): WhyChooseRow[] {
  return Array.from({ length: 6 }, () => ({ title: "", description: "" }));
}

const TRADING_STRATEGY_STEP_LABELS = [
  "Step 1 - Describe the Idea",
  "Step 2 - Generate with AI",
  "Step 3 - Live Validate on Charts",
] as const;

function emptyTradingStrategyRows(): TradingStrategyRow[] {
  return Array.from({ length: 3 }, () => ({ title: "", description: "" }));
}

type HomeDraft = {
  heroTitleLine1: string;
  heroTitleLine2: string;
  heroDescription: string;
  primaryCtaLabel: string;
  heroBadgeText: string;
  heroLabel: string;
  statsUsersValue: string;
  statsStrategiesValue: string;
  statsSuccessRateValue: string;
  statsSupportValue: string;
  statsUsersLabel: string;
  statsStrategiesLabel: string;
  statsSuccessRateLabel: string;
  statsSupportLabel: string;
  keyFeaturesTitle: string;
  keyFeaturesTitleHighlight: string;
  keyFeaturesDescription: string;
  startBuildingSectionTitle: string;
  startBuildingSectionDescription: string;
  startBuildingSectionCtaText: string;
  contactSectionTitle: string;
  contactSectionDescription: string;
  contactSectionCtaText: string;
  productOverviewTitle: string;
  productOverviewSubtitle: string;
  productOverviewCtaText: string;
  tradingStrategyTitlePart1: string;
  tradingStrategyTitlePart2: string;
  tradingStrategySubtitle: string;
  tradingStrategySteps: TradingStrategyRow[];
  whyChooseTitlePart1: string;
  whyChooseTitlePart2: string;
  whyChooseItems: WhyChooseRow[];
  metaTitle: string;
  metaDescription: string;
  features: FeatureRow[];
  faqs: FaqRow[];
  pricing: PricingDraft;
};

type PlanId = "hobby" | "pro" | "business" | "enterprise";
type PlanDraft = {
  displayName: string;
  subtitleLabel: string;
  descriptionLabel: string;
  featureLinesText: string;
};

type PricingComparisonRowDraft = {
  label: string;
  hobby: string;
  pro: string;
  business: string;
  enterprise: string;
  sectionHeader: boolean;
  comingSoon: boolean;
};

type PricingDraft = {
  metaTitle: string;
  metaDescription: string;
  pricingSectionTitle: string;
  pricingSectionDescription: string;
  pricingComparisonTitle: string;
  pricingComparisonSubtitle: string;
  pricingComparisonUsageAccessLabel: string;
  startBuildingSectionTitle: string;
  startBuildingSectionDescription: string;
  startBuildingSectionCtaText: string;
  pricingFaqs: FaqRow[];
  plans: Record<PlanId, PlanDraft>;
  comparisonRows: PricingComparisonRowDraft[];
};

function emptyHomeDraft(): HomeDraft {
  return {
    heroTitleLine1: "",
    heroTitleLine2: "",
    heroDescription: "",
    primaryCtaLabel: "",
    heroBadgeText: "",
    heroLabel: "",
    statsUsersValue: "",
    statsStrategiesValue: "",
    statsSuccessRateValue: "",
    statsSupportValue: "",
    statsUsersLabel: "",
    statsStrategiesLabel: "",
    statsSuccessRateLabel: "",
    statsSupportLabel: "",
    keyFeaturesTitle: "",
    keyFeaturesTitleHighlight: "",
    keyFeaturesDescription: "",
    startBuildingSectionTitle: "",
    startBuildingSectionDescription: "",
    startBuildingSectionCtaText: "",
    contactSectionTitle: "",
    contactSectionDescription: "",
    contactSectionCtaText: "",
    productOverviewTitle: "",
    productOverviewSubtitle: "",
    productOverviewCtaText: "",
    tradingStrategyTitlePart1: "",
    tradingStrategyTitlePart2: "",
    tradingStrategySubtitle: "",
    tradingStrategySteps: emptyTradingStrategyRows(),
    whyChooseTitlePart1: "",
    whyChooseTitlePart2: "",
    whyChooseItems: emptyWhyChooseRows(),
    metaTitle: "",
    metaDescription: "",
    features: [],
    faqs: [],
    pricing: emptyPricingDraft(),
  };
}

function emptyPlanDraft(): PlanDraft {
  return {
    displayName: "",
    subtitleLabel: "",
    descriptionLabel: "",
    featureLinesText: "",
  };
}

function planSubtitleFromOverride(ov: PricingPlanCmsOverride): string {
  if (ov.subtitleLabel?.trim()) return ov.subtitleLabel.trim();
  return [ov.creditsLabel, ov.threadsLabel, ov.supportLabel]
    .filter((x): x is string => Boolean(x?.trim()))
    .join(" · ");
}

function emptyPricingDraft(): PricingDraft {
  return {
    metaTitle: "",
    metaDescription: "",
    pricingSectionTitle: "",
    pricingSectionDescription: "",
    pricingComparisonTitle: "",
    pricingComparisonSubtitle: "",
    pricingComparisonUsageAccessLabel: "",
    startBuildingSectionTitle: "",
    startBuildingSectionDescription: "",
    startBuildingSectionCtaText: "",
    pricingFaqs: [],
    plans: {
      hobby: emptyPlanDraft(),
      pro: emptyPlanDraft(),
      business: emptyPlanDraft(),
      enterprise: emptyPlanDraft(),
    },
    comparisonRows: [],
  };
}

function homeFromPartial(p: Partial<HomeCmsPayload>): HomeDraft {
  const f = (p.features ?? []).map((x) => ({
    title: x.title ?? "",
    description: x.description ?? "",
    bulletsText: (x.bullets ?? []).join("\n"),
  }));
  const q = (p.faqs ?? []).map((x) => ({
    question: x.question ?? "",
    answer: x.answer ?? "",
  }));
  const whyChooseItems = emptyWhyChooseRows().map((empty, i) => ({
    title: p.whyChooseItems?.[i]?.title ?? empty.title,
    description: p.whyChooseItems?.[i]?.description ?? empty.description,
  }));
  const tradingStrategySteps = emptyTradingStrategyRows().map((empty, i) => ({
    title: p.tradingStrategySteps?.[i]?.title ?? empty.title,
    description: p.tradingStrategySteps?.[i]?.description ?? empty.description,
  }));
  return {
    heroTitleLine1: p.heroTitleLine1 ?? "",
    heroTitleLine2: p.heroTitleLine2 ?? "",
    heroDescription: p.heroDescription ?? "",
    primaryCtaLabel: p.primaryCtaLabel ?? "",
    heroBadgeText: p.heroBadgeText ?? "",
    heroLabel: p.heroLabel ?? "",
    statsUsersValue: p.statsUsersValue ?? "",
    statsStrategiesValue: p.statsStrategiesValue ?? "",
    statsSuccessRateValue: p.statsSuccessRateValue ?? "",
    statsSupportValue: p.statsSupportValue ?? "",
    statsUsersLabel: p.statsUsersLabel ?? "",
    statsStrategiesLabel: p.statsStrategiesLabel ?? "",
    statsSuccessRateLabel: p.statsSuccessRateLabel ?? "",
    statsSupportLabel: p.statsSupportLabel ?? "",
    keyFeaturesTitle: p.keyFeaturesTitle ?? "",
    keyFeaturesTitleHighlight: p.keyFeaturesTitleHighlight ?? "",
    keyFeaturesDescription: p.keyFeaturesDescription ?? "",
    startBuildingSectionTitle: p.startBuildingSectionTitle ?? "",
    startBuildingSectionDescription: p.startBuildingSectionDescription ?? "",
    startBuildingSectionCtaText: p.startBuildingSectionCtaText ?? "",
    contactSectionTitle: p.contactSectionTitle ?? "",
    contactSectionDescription: p.contactSectionDescription ?? "",
    contactSectionCtaText: p.contactSectionCtaText ?? "",
    productOverviewTitle: p.productOverviewTitle ?? "",
    productOverviewSubtitle: p.productOverviewSubtitle ?? "",
    productOverviewCtaText: p.productOverviewCtaText ?? "",
    tradingStrategyTitlePart1: p.tradingStrategyTitlePart1 ?? "",
    tradingStrategyTitlePart2: p.tradingStrategyTitlePart2 ?? "",
    tradingStrategySubtitle: p.tradingStrategySubtitle ?? "",
    tradingStrategySteps,
    whyChooseTitlePart1: p.whyChooseTitlePart1 ?? "",
    whyChooseTitlePart2: p.whyChooseTitlePart2 ?? "",
    whyChooseItems,
    metaTitle: p.metaTitle ?? "",
    metaDescription: p.metaDescription ?? "",
    features: f.length ? f : [{ title: "", description: "", bulletsText: "" }],
    faqs: q.length ? q : [{ question: "", answer: "" }],
    pricing: pricingFromPartial(p as Partial<PricingCmsPayload>),
  };
}

function pricingFromPartial(p: Partial<PricingCmsPayload>): PricingDraft {
  const d = emptyPricingDraft();
  d.metaTitle = p.metaTitle ?? "";
  d.metaDescription = p.metaDescription ?? "";
  d.pricingSectionTitle = p.pricingSectionTitle ?? "";
  d.pricingSectionDescription = p.pricingSectionDescription ?? "";
  d.pricingComparisonTitle = p.pricingComparisonTitle ?? "";
  d.pricingComparisonSubtitle = p.pricingComparisonSubtitle ?? "";
  d.pricingComparisonUsageAccessLabel =
    p.pricingComparisonUsageAccessLabel ?? "";
  d.startBuildingSectionTitle = p.startBuildingSectionTitle ?? "";
  d.startBuildingSectionDescription = p.startBuildingSectionDescription ?? "";
  d.startBuildingSectionCtaText = p.startBuildingSectionCtaText ?? "";
  d.pricingFaqs = (p.pricingFaqs ?? []).map((x) => ({
    question: x.question ?? "",
    answer: x.answer ?? "",
  }));
  if (!d.pricingFaqs.length) d.pricingFaqs = [{ question: "", answer: "" }];
  for (const ov of p.planOverrides ?? []) {
    const id = ov.id as PlanId;
    if (d.plans[id]) {
      d.plans[id] = {
        displayName: ov.displayName ?? "",
        subtitleLabel: planSubtitleFromOverride(ov),
        descriptionLabel:
          ov.descriptionLabel?.trim() ||
          pricingPlanDescriptionDefault(id) ||
          "",
        featureLinesText: (ov.featureLines ?? []).join("\n"),
      };
    }
  }

  const rawComp = p.comparisonRows ?? getDefaultPricingComparisonRows();
  d.comparisonRows = rawComp.map((r) => {
    const vals = Array.isArray(r.values) ? r.values : [];
    return {
      label: r.label ?? "",
      hobby: (r.hobby !== undefined ? r.hobby : vals[0]) ?? "",
      pro: (r.pro !== undefined ? r.pro : vals[1]) ?? "",
      business: (r.business !== undefined ? r.business : vals[2]) ?? "",
      enterprise: (r.enterprise !== undefined ? r.enterprise : vals[3]) ?? "",
      sectionHeader: Boolean(r.sectionHeader),
      comingSoon: Boolean(r.comingSoon),
    };
  });

  return d;
}

function mergeRecord(
  server: Record<string, unknown>,
  defaults: Record<string, unknown>,
): Record<string, unknown> {
  return { ...defaults, ...server };
}

/** Draft rows include metadata keys - strip before merging onto published defaults. */
function stripDraftStorageMeta(
  row: Record<string, unknown>,
): Record<string, unknown> {
  const omit = new Set([
    "updatedAt",
    "updatedAtMs",
    "updatedBy",
    "revision",
    "draftOwnerId",
    "draftOwnerEmail",
    "page",
    "locale",
    "cmsEnv",
  ]);
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    if (omit.has(k)) continue;
    out[k] = v;
  }
  return out;
}

function buildHomePayload(
  h: HomeDraft,
  options: { includePricing?: boolean } = {},
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const str = (k: keyof HomeDraft, key: keyof HomeCmsPayload) => {
    const v = h[k];
    if (typeof v === "string") out[key as string] = v.trim();
  };
  str("heroTitleLine1", "heroTitleLine1");
  str("heroTitleLine2", "heroTitleLine2");
  str("heroDescription", "heroDescription");
  str("primaryCtaLabel", "primaryCtaLabel");
  str("heroBadgeText", "heroBadgeText");
  str("heroLabel", "heroLabel");
  str("statsUsersValue", "statsUsersValue");
  str("statsStrategiesValue", "statsStrategiesValue");
  str("statsSuccessRateValue", "statsSuccessRateValue");
  str("statsSupportValue", "statsSupportValue");
  str("statsUsersLabel", "statsUsersLabel");
  str("statsStrategiesLabel", "statsStrategiesLabel");
  str("statsSuccessRateLabel", "statsSuccessRateLabel");
  str("statsSupportLabel", "statsSupportLabel");
  str("keyFeaturesTitle", "keyFeaturesTitle");
  str("keyFeaturesTitleHighlight", "keyFeaturesTitleHighlight");
  str("keyFeaturesDescription", "keyFeaturesDescription");
  str("startBuildingSectionTitle", "startBuildingSectionTitle");
  str("startBuildingSectionDescription", "startBuildingSectionDescription");
  str("startBuildingSectionCtaText", "startBuildingSectionCtaText");
  str("contactSectionTitle", "contactSectionTitle");
  str("contactSectionDescription", "contactSectionDescription");
  str("contactSectionCtaText", "contactSectionCtaText");
  str("productOverviewTitle", "productOverviewTitle");
  str("productOverviewSubtitle", "productOverviewSubtitle");
  str("productOverviewCtaText", "productOverviewCtaText");
  str("tradingStrategyTitlePart1", "tradingStrategyTitlePart1");
  str("tradingStrategyTitlePart2", "tradingStrategyTitlePart2");
  str("tradingStrategySubtitle", "tradingStrategySubtitle");
  str("whyChooseTitlePart1", "whyChooseTitlePart1");
  str("whyChooseTitlePart2", "whyChooseTitlePart2");
  str("metaTitle", "metaTitle");
  str("metaDescription", "metaDescription");

  const tradingStrategySteps = h.tradingStrategySteps.map((row) => ({
    title: row.title.trim(),
    description: row.description.trim(),
  })).filter((x) => x.title && x.description);
  out.tradingStrategySteps = tradingStrategySteps;

  const whyChooseItems = h.whyChooseItems.map((row) => ({
    title: row.title.trim(),
    description: row.description.trim(),
  })).filter((x) => x.title && x.description);
  out.whyChooseItems = whyChooseItems;

  const features = h.features
    .map((row) => ({
      title: row.title.trim(),
      description: row.description.trim(),
      bullets: row.bulletsText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    }))
    .filter((x) => x.title && x.description);

  const faqs = h.faqs
    .map((row) => ({
      question: row.question.trim(),
      answer: row.answer.trim(),
    }))
    .filter((x) => x.question && x.answer);

  out.features = features;
  out.faqs = faqs;
  if (options.includePricing) {
    out.planOverrides = buildPricingPayload(h.pricing).planOverrides;
  }

  return out;
}

function buildPricingPayload(p: PricingDraft): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  out.metaTitle = p.metaTitle.trim();
  out.metaDescription = p.metaDescription.trim();
  out.pricingSectionTitle = p.pricingSectionTitle.trim();
  out.pricingSectionDescription = p.pricingSectionDescription.trim();
  out.pricingComparisonTitle = p.pricingComparisonTitle.trim();
  out.pricingComparisonSubtitle = p.pricingComparisonSubtitle.trim();
  out.pricingComparisonUsageAccessLabel =
    p.pricingComparisonUsageAccessLabel.trim();
  out.startBuildingSectionTitle = p.startBuildingSectionTitle.trim();
  out.startBuildingSectionDescription =
    p.startBuildingSectionDescription.trim();
  out.startBuildingSectionCtaText = p.startBuildingSectionCtaText.trim();
  const faqs = p.pricingFaqs
    .map((r) => ({ question: r.question.trim(), answer: r.answer.trim() }))
    .filter((x) => x.question && x.answer);
  out.pricingFaqs = faqs;

  const overrides: NonNullable<PricingCmsPayload["planOverrides"]> = [];
  const planIds: PlanId[] = ["hobby", "pro", "business", "enterprise"];
  for (const id of planIds) {
    const pl = p.plans[id];
    const lines = pl.featureLinesText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    const has =
      pl.displayName.trim() ||
      pl.subtitleLabel.trim() ||
      pl.descriptionLabel.trim() ||
      lines.length;
    if (has) {
      overrides.push({
        id,
        displayName: pl.displayName.trim() || undefined,
        subtitleLabel: pl.subtitleLabel.trim() || undefined,
        descriptionLabel: pl.descriptionLabel.trim() || undefined,
        featureLines: lines.length ? lines : undefined,
      });
    }
  }
  out.planOverrides = overrides;

  const comparisonRows = (p.comparisonRows ?? [])
    .map((r) => ({
      label: r.label.trim(),
      hobby: r.hobby.trim(),
      pro: r.pro.trim(),
      business: r.business.trim(),
      enterprise: r.enterprise.trim(),
      values: [
        r.hobby.trim(),
        r.pro.trim(),
        r.business.trim(),
        r.enterprise.trim(),
      ],
      ...(r.sectionHeader ? { sectionHeader: true } : {}),
      ...(r.comingSoon ? { comingSoon: true } : {}),
    }))
    .filter((r) => r.label.length > 0);

  if (p.comparisonRows && p.comparisonRows.length > 0) {
    out.comparisonRows = comparisonRows;
  }

  return out;
}

function friendlyChangeLines(
  before: Record<string, unknown>,
  after: Record<string, unknown>,
): string[] {
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  const lines: string[] = [];
  for (const k of keys) {
    if (JSON.stringify(before[k]) !== JSON.stringify(after[k])) {
      lines.push(`• ${cmsFieldFriendlyName(k)}`);
    }
  }
  return lines.length
    ? lines
    : ["• No text changes detected - you can still publish to confirm."];
}

type HistoryItem = {
  id: string;
  summary: string;
  updatedBy: string;
  createdAtMs: number | null;
  snapshot: Record<string, unknown>;
  deletable?: boolean;
};

type CmsManagedUser = {
  id: string;
  email: string;
  role: CmsRole;
  status: "active" | "disabled";
  createdBy?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  lastLoginAt?: string | null;
};

type PublishReviewItemStatus = "current" | "pending" | "stale-draft";

type PublishReviewItem = {
  id: string;
  kind: "page";
  section: string;
  page: PageKey;
  pageLabel: string;
  locale: string;
  countryLabel: string;
  routePath: string;
  status: PublishReviewItemStatus;
  publishedRevision: number;
  draftRevision: number;
  publishedUpdatedAt: string | null;
  publishedUpdatedBy: string | null;
  draftUpdatedAt: string | null;
  draftUpdatedBy: string | null;
  draftOwnerEmail: string | null;
  changedSections: Array<{ key: string; label: string }>;
  values: {
    published: Record<string, unknown>;
    draft: Record<string, unknown> | null;
    changes: Record<string, unknown>;
    staleDraft: Record<string, unknown> | null;
  };
};

function formatCmsDate(value: string | null): string {
  if (!value) return "Never";
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) return value;
  return new Date(parsed).toLocaleString();
}

function reviewValuePreview(value: unknown): string {
  if (value == null || value === "") return "(empty)";
  if (typeof value === "string") return value;
  return JSON.stringify(value, null, 2);
}

function cmsApiErrorMessage(body: unknown, fallback: string): string {
  if (typeof body === "object" && body && "error" in body) {
    const base = String((body as { error?: string }).error);
    const details = (body as {
      details?: { fieldErrors?: Record<string, string[]> };
    }).details;
    const firstFieldError = details?.fieldErrors
      ? Object.values(details.fieldErrors).flat()[0]
      : undefined;
    return firstFieldError ? `${base}: ${firstFieldError}` : base;
  }
  return fallback;
}

export default function CmsEditorDashboard({
  previewSiteOrigins,
  defaultPreviewSite,
  environmentLabel,
  productionCmsOrigin,
  readOnly = false,
  currentUser,
}: {
  previewSiteOrigins: Record<CmsPreviewSiteTarget, string>;
  defaultPreviewSite: CmsPreviewSiteTarget;
  environmentLabel: string;
  productionCmsOrigin: string;
  readOnly?: boolean;
  currentUser: {
    userId: string;
    email: string;
    role: CmsRole;
    permissions: CmsPermission[];
    previewToken: string;
  };
}) {
  const [page, setPage] = useState<PageKey>("home");
  const [locale, setLocale] = useState<string>("en");
  const [previewSite, setPreviewSite] =
    useState<CmsPreviewSiteTarget>(defaultPreviewSite);
  const [urlStateReady, setUrlStateReady] = useState(false);
  const [homeDraft, setHomeDraft] = useState<HomeDraft>(emptyHomeDraft());
  const [pricingDraft, setPricingDraft] =
    useState<PricingDraft>(emptyPricingDraft());
  const [faqDraft, setFaqDraft] = useState<FaqDraft>(emptyFaqDraft());
  const [contactDraft, setContactDraft] =
    useState<ContactDraft>(emptyContactDraft());
  const [manualDraft, setManualDraft] =
    useState<ManualDraft>(emptyManualDraft());
  const [resourcesDraft, setResourcesDraft] =
    useState<ResourcesDraft>(emptyResourcesDraft());
  const [featuresDraft, setFeaturesDraft] =
    useState<FeaturesDraft>(emptyFeaturesDraft());
  const [legalPolicyDraft, setLegalPolicyDraft] =
    useState<LegalPolicyDraft>(emptyLegalPolicyDraft());
  const [baseline, setBaseline] = useState<Record<string, unknown>>({});
  const [contentRevision, setContentRevision] = useState<number>(0);
  const [status, setStatus] = useState<string | null>(null);
  const [statusTone, setStatusTone] = useState<"info" | "ok" | "err">("info");
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [settingsUsers, setSettingsUsers] = useState<CmsManagedUser[]>([]);
  const [settingsBusy, setSettingsBusy] = useState(false);
  const [settingsStatus, setSettingsStatus] = useState<string | null>(null);
  const [settingsStatusTone, setSettingsStatusTone] = useState<
    "info" | "ok" | "err"
  >("info");
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserPassword, setNewUserPassword] = useState("");
  const [showNewUserPassword, setShowNewUserPassword] = useState(false);
  const [newUserRole, setNewUserRole] = useState<CmsRole>("editor");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewBusy, setPreviewBusy] = useState(false);
  const [publishBusy, setPublishBusy] = useState(false);
  const [iframeVersion, setIframeVersion] = useState<number>(0);
  const [mainTab, setMainTab] = useState<"editor" | "review" | "seo" | "history">(
    "editor",
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [draftSaveBusy, setDraftSaveBusy] = useState(false);
  const [lastDraftSavedAt, setLastDraftSavedAt] = useState<number | null>(null);
  const [lastPreviewedDraftSignature, setLastPreviewedDraftSignature] =
    useState<string | null>(null);
  const [contentReady, setContentReady] = useState(false);
  const [editLockMessage, setEditLockMessage] = useState<string | null>(null);
  const [editLockBusy, setEditLockBusy] = useState(false);
  const [deleteHistoryOpen, setDeleteHistoryOpen] = useState(false);
  const [deleteHistoryTarget, setDeleteHistoryTarget] =
    useState<HistoryItem | null>(null);
  const [deleteHistoryPassword, setDeleteHistoryPassword] = useState("");
  const [showDeleteHistoryPassword, setShowDeleteHistoryPassword] =
    useState(false);
  const [deleteHistoryBusy, setDeleteHistoryBusy] = useState(false);
  const [publishReviewItems, setPublishReviewItems] = useState<
    PublishReviewItem[]
  >([]);
  const [publishReviewBusy, setPublishReviewBusy] = useState(false);
  const [publishReviewStatus, setPublishReviewStatus] = useState<string | null>(
    null,
  );
  const [publishReviewStatusTone, setPublishReviewStatusTone] = useState<
    "info" | "ok" | "err"
  >("info");
  const [publishReviewSectionFilter, setPublishReviewSectionFilter] =
    useState("all");
  const [publishReviewPageFilter, setPublishReviewPageFilter] = useState("all");
  const [publishReviewCountryFilter, setPublishReviewCountryFilter] =
    useState("all");
  const [publishReviewSelected, setPublishReviewSelected] =
    useState<PublishReviewItem | null>(null);
  const [publishReviewConflictById, setPublishReviewConflictById] = useState<
    Record<string, string>
  >({});

  const isProductionSurface = !readOnly;
  const canManageSettings = currentUser.permissions.includes("settings:manage");
  const canDraft = currentUser.permissions.includes("content:draft");
  const canPublish = currentUser.permissions.includes("content:publish");
  const canDeleteHistory =
    currentUser.role === "admin" &&
    currentUser.permissions.includes("history:delete");
  const editLockedByOther = Boolean(editLockMessage);

  const undoStack = useRef<string[]>([]);
  const undoMode = useRef<"home" | "pricing">("home");
  const lastUndoSnap = useRef<string>("");

  async function logout() {
    await fetch("/api/cms-editor-space/logout", { method: "POST" });
    window.location.href = "/cms-editor-space/login";
  }

  const query = useMemo(
    () =>
      `?page=${encodeURIComponent(page)}&locale=${encodeURIComponent(locale)}`,
    [page, locale],
  );

  const availablePages = useMemo(() => cmsPagesForLocale(locale), [locale]);
  const localeScopeHint = useMemo(() => cmsLocaleScopeHint(locale), [locale]);
  const isGccLocale = isGccCmsLocale(locale);

  const selectPage = useCallback((nextPage: PageKey) => {
    setPage(nextPage);
  }, []);

  const selectCountry = useCallback((nextLocale: string) => {
    setLocale(nextLocale);
    setPage((current) => coerceCmsPageForLocale(current, nextLocale));
  }, []);

  const activePreviewOrigin = previewSiteOrigins[previewSite].replace(
    /\/+$/,
    "",
  );

  const iframeSrc = `${activePreviewOrigin}${cmsPreviewPath(page, locale)}?cms_preview=1&cms_preview_token=${encodeURIComponent(currentUser.previewToken)}&v=${iframeVersion}`;

  useEffect(() => {
    const next = readCmsEditorStateFromUrl();
    setLocale(next.locale);
    setPage(next.page);
    setPreviewSite(next.previewSite || defaultPreviewSite);
    setUrlStateReady(true);
  }, [defaultPreviewSite]);

  useEffect(() => {
    if (!urlStateReady) return;
    writeCmsEditorStateToUrl(page, locale, previewSite);
  }, [page, locale, previewSite, urlStateReady]);

  useEffect(() => {
    const onPopState = () => {
      const next = readCmsEditorStateFromUrl();
      setLocale(next.locale);
      setPage(next.page);
      setPreviewSite(next.previewSite);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    if (!isCmsPageAvailableForLocale(page, locale)) {
      setPage(defaultCmsPageForLocale(locale));
    }
  }, [locale, page]);

  useEffect(() => {
    setIframeVersion(Date.now());
  }, [page, locale, previewSite]);

  useEffect(() => {
    const mode =
      page === "home" ? "home" : page === "pricing" ? "pricing" : "home";
    const snap =
      mode === "home"
        ? JSON.stringify(homeDraft)
        : JSON.stringify(pricingDraft);
    const t = window.setTimeout(() => {
      if (undoMode.current !== mode) {
        undoStack.current = [];
        undoMode.current = mode;
        lastUndoSnap.current = snap;
        return;
      }
      if (snap !== lastUndoSnap.current) {
        if (lastUndoSnap.current) {
          undoStack.current = [
            ...undoStack.current.slice(-24),
            lastUndoSnap.current,
          ];
        }
        lastUndoSnap.current = snap;
      }
    }, 900);
    return () => window.clearTimeout(t);
  }, [homeDraft, pricingDraft, page]);

  function undoLast() {
    const mode =
      page === "home" ? "home" : page === "pricing" ? "pricing" : "home";
    if (undoMode.current !== mode) return;
    const prev = undoStack.current.pop();
    if (!prev) {
      setStatus("Nothing more to undo yet.");
      setStatusTone("info");
      return;
    }
    lastUndoSnap.current = prev;
    try {
      if (mode === "home") setHomeDraft(JSON.parse(prev) as HomeDraft);
      else setPricingDraft(JSON.parse(prev) as PricingDraft);
      setStatus("Undid your last change.");
      setStatusTone("ok");
    } catch {
      /* ignore */
    }
  }

  const loadAll = useCallback(async () => {
    setBusy(true);
    setContentReady(false);
    setStatus(null);
    let loaded = false;
    try {
      const [contentRes, defaultsRes, histRes] = await Promise.all([
        fetch(`/api/cms-editor-space/content${query}`),
        fetch(`/api/cms-editor-space/defaults${query}`),
        fetch(`/api/cms-editor-space/history${query}&limit=50`),
      ]);
      if (!contentRes.ok) {
        setStatus("Could not load your saved content. Try signing in again.");
        setStatusTone("err");
        return;
      }
      const contentJson = (await contentRes.json()) as {
        data: Record<string, unknown>;
        draft?: Record<string, unknown> | null;
        revision?: number;
      };
      const { data, draft } = contentJson;
      setContentRevision(
        typeof contentJson.revision === "number" ? contentJson.revision : 0,
      );
      const { defaults } = (await defaultsRes.json()) as {
        defaults: Record<string, unknown>;
      };
      const histJson = histRes.ok
        ? ((await histRes.json()) as { items?: HistoryItem[] })
        : { items: [] };
      setHistory(histJson.items ?? []);

      const hasDraft =
        draft &&
        typeof draft === "object" &&
        Object.keys(stripDraftStorageMeta(draft)).length > 0;
      const draftMerged = hasDraft
        ? stripDraftStorageMeta(draft as Record<string, unknown>)
        : null;

      if (page === "home") {
        const publishedMerged = mergeRecord(
          data,
          defaults,
        ) as unknown as Partial<HomeCmsPayload>;
        const baselineHd = homeFromPartial(publishedMerged);
        setBaseline(buildHomePayload(baselineHd, { includePricing: isGccLocale }));
        const formMerged = (draftMerged
          ? mergeRecord(
              publishedMerged as Record<string, unknown>,
              draftMerged,
            )
          : (publishedMerged as Record<string, unknown>)) as Partial<HomeCmsPayload>;
        const hd = homeFromPartial(formMerged);
        setHomeDraft(hd);
        lastUndoSnap.current = JSON.stringify(hd);
        undoStack.current = [];
        undoMode.current = "home";
      } else if (page === "pricing") {
        const pricingDefaults = normalizePricingCmsPayload(defaults);
        const pricingData = normalizePricingCmsPayload(data);
        const pricingDraft = draftMerged
          ? normalizePricingCmsPayload(draftMerged)
          : null;
        const publishedMerged = mergePricingCmsPayload(
          pricingDefaults,
          pricingData,
        );
        const baselinePd = pricingFromPartial(publishedMerged);
        setBaseline(buildPricingPayload(baselinePd));
        const formMerged = (draftMerged
          ? mergePricingCmsPayload(
              publishedMerged,
              pricingDraft as Partial<PricingCmsPayload>,
            )
          : (publishedMerged as Record<string, unknown>)) as Partial<PricingCmsPayload>;
        const pd = pricingFromPartial(formMerged);
        setPricingDraft(pd);
        lastUndoSnap.current = JSON.stringify(pd);
        undoStack.current = [];
        undoMode.current = "pricing";
      } else if (page === "faq") {
        const publishedMerged = mergeRecord(
          data,
          defaults,
        ) as unknown as Partial<FaqCmsPayload>;
        const baselineFd = faqFromPartial(publishedMerged);
        setBaseline(buildFaqPayload(baselineFd));
        const formMerged = (draftMerged
          ? mergeRecord(
              publishedMerged as Record<string, unknown>,
              draftMerged,
            )
          : (publishedMerged as Record<string, unknown>)) as Partial<FaqCmsPayload>;
        setFaqDraft(faqFromPartial(formMerged));
      } else if (page === "contact") {
        const publishedMerged = mergeRecord(
          data,
          defaults,
        ) as unknown as Partial<ContactCmsPayload>;
        const baselineCd = contactFromPartial(publishedMerged);
        setBaseline(buildContactPayload(baselineCd));
        const formMerged = (draftMerged
          ? mergeRecord(
              publishedMerged as Record<string, unknown>,
              draftMerged,
            )
          : (publishedMerged as Record<string, unknown>)) as Partial<ContactCmsPayload>;
        setContactDraft(contactFromPartial(formMerged));
      } else if (page === "manual") {
        const publishedMerged = mergeRecord(
          data,
          defaults,
        ) as unknown as Partial<ManualCmsPayload>;
        const baselineMd = manualFromPartial(publishedMerged);
        setBaseline(buildManualPayload(baselineMd));
        const formMerged = (draftMerged
          ? mergeRecord(
              publishedMerged as Record<string, unknown>,
              draftMerged,
            )
          : (publishedMerged as Record<string, unknown>)) as Partial<ManualCmsPayload>;
        setManualDraft(manualFromPartial(formMerged));
      } else if (page === "resources") {
        const publishedMerged = mergeRecord(
          data,
          defaults,
        ) as unknown as Partial<ResourcesCmsPayload>;
        const baselineRd = resourcesFromPartial(publishedMerged);
        setBaseline(buildResourcesPayload(baselineRd));
        const formMerged = (draftMerged
          ? mergeRecord(
              publishedMerged as Record<string, unknown>,
              draftMerged,
            )
          : (publishedMerged as Record<string, unknown>)) as Partial<ResourcesCmsPayload>;
        setResourcesDraft(resourcesFromPartial(formMerged));
      } else if (page === "features") {
        const publishedMerged = mergeRecord(
          data,
          defaults,
        ) as unknown as Partial<import("@/lib/cms/types").FeaturesCmsPayload>;
        const baselineFd = featuresFromPartial(publishedMerged);
        setBaseline(buildFeaturesPayload(baselineFd));
        const formMerged = (draftMerged
          ? mergeRecord(
              publishedMerged as Record<string, unknown>,
              draftMerged,
            )
          : (publishedMerged as Record<string, unknown>)) as Partial<import("@/lib/cms/types").FeaturesCmsPayload>;
        setFeaturesDraft(featuresFromPartial(formMerged));
      } else {
        const publishedMerged = mergeRecord(
          data,
          defaults,
        ) as unknown as Partial<LegalPolicyCmsPayload>;
        const baselineLd = legalPolicyFromPartial(publishedMerged);
        setBaseline(buildLegalPolicyPayload(baselineLd));
        const formMerged = (draftMerged
          ? mergeRecord(
              publishedMerged as Record<string, unknown>,
              draftMerged,
            )
          : (publishedMerged as Record<string, unknown>)) as Partial<LegalPolicyCmsPayload>;
        setLegalPolicyDraft(legalPolicyFromPartial(formMerged));
      }
      setStatus(
        draft &&
          typeof draft === "object" &&
          Object.keys(stripDraftStorageMeta(draft as Record<string, unknown>))
            .length > 0
          ? "Loaded published content and your saved draft (not live until you publish)."
          : "Loaded your page and starter text.",
      );
      if (
        draft &&
        typeof draft === "object" &&
        typeof (draft as { updatedAtMs?: unknown }).updatedAtMs === "number"
      ) {
        setLastDraftSavedAt((draft as { updatedAtMs: number }).updatedAtMs);
      } else {
        setLastDraftSavedAt(null);
      }
      setStatusTone("ok");
      loaded = true;
    } catch {
      setStatus("Something went wrong while loading.");
      setStatusTone("err");
    } finally {
      setBusy(false);
      setContentReady(loaded);
    }
  }, [isGccLocale, query, page]);

  const loadHistoryOnly = useCallback(async () => {
    try {
      const histRes = await fetch(
        `/api/cms-editor-space/history${query}&limit=50`,
      );
      const histJson = histRes.ok
        ? ((await histRes.json()) as { items?: HistoryItem[] })
        : { items: [] };
      setHistory(histJson.items ?? []);
    } catch {
      /* ignore */
    }
  }, [query]);

  const loadSettingsUsers = useCallback(async () => {
    if (!canManageSettings) return;
    setSettingsBusy(true);
    setSettingsStatus(null);
    try {
      const res = await fetch("/api/cms-editor-space/settings/users", {
        cache: "no-store",
      });
      const body = (await res.json()) as {
        users?: CmsManagedUser[];
        error?: string;
      };
      if (!res.ok) {
        throw new Error(body.error || "Could not load CMS users.");
      }
      setSettingsUsers(body.users ?? []);
      setSettingsStatus("Loaded CMS user accounts.");
      setSettingsStatusTone("ok");
    } catch (e) {
      setSettingsStatus(e instanceof Error ? e.message : "Settings load failed.");
      setSettingsStatusTone("err");
    } finally {
      setSettingsBusy(false);
    }
  }, [canManageSettings]);

  const loadPublishReview = useCallback(async () => {
    if (!canPublish) return;
    setPublishReviewBusy(true);
    setPublishReviewStatus(null);
    try {
      const res = await fetch("/api/cms-editor-space/publishable-content", {
        cache: "no-store",
      });
      const body = (await res.json().catch(() => ({}))) as {
        items?: PublishReviewItem[];
        error?: string;
      };
      if (!res.ok) {
        throw new Error(body.error || "Could not load publishable content.");
      }
      setPublishReviewItems(body.items ?? []);
      setPublishReviewStatus("Loaded publishable content and pending draft states.");
      setPublishReviewStatusTone("ok");
    } catch (e) {
      setPublishReviewStatus(
        e instanceof Error ? e.message : "Could not load publishable content.",
      );
      setPublishReviewStatusTone("err");
    } finally {
      setPublishReviewBusy(false);
    }
  }, [canPublish]);

  useEffect(() => {
    if (!urlStateReady) return;
    void loadAll();
  }, [loadAll, urlStateReady]);

  useEffect(() => {
    if (mainTab === "history") void loadHistoryOnly();
  }, [mainTab, loadHistoryOnly]);

  useEffect(() => {
    if (mainTab === "review") void loadPublishReview();
  }, [mainTab, loadPublishReview]);

  useEffect(() => {
    if (settingsOpen) void loadSettingsUsers();
  }, [settingsOpen, loadSettingsUsers]);

  useEffect(() => {
    if (!urlStateReady || readOnly || !canDraft) {
      setEditLockMessage(null);
      return;
    }

    let cancelled = false;
    const body = JSON.stringify({ page, locale });

    async function acquireLock() {
      setEditLockBusy(true);
      try {
        const res = await fetch("/api/cms-editor-space/locks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
        });
        const json = (await res.json().catch(() => ({}))) as {
          error?: string;
          lock?: { ownerEmail?: string; expiresAt?: string };
        };
        if (cancelled) return;
        if (!res.ok) {
          const owner = json.lock?.ownerEmail;
          setEditLockMessage(
            owner
              ? `${owner} is editing this page. Reload after they finish, or ask an admin to take over.`
              : json.error || "This page is locked by another editor.",
          );
          return;
        }
        setEditLockMessage(null);
      } catch {
        if (!cancelled) {
          setEditLockMessage("Could not acquire the edit lock. Try reloading.");
        }
      } finally {
        if (!cancelled) setEditLockBusy(false);
      }
    }

    void acquireLock();
    const timer = window.setInterval(() => void acquireLock(), 60_000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      void fetch("/api/cms-editor-space/locks", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body,
      });
    };
  }, [urlStateReady, readOnly, canDraft, mainTab, page, locale]);

  const publishPayload = useMemo(() => {
    switch (page) {
      case "home":
        return buildHomePayload(homeDraft, { includePricing: isGccLocale });
      case "pricing":
        return buildPricingPayload(pricingDraft);
      case "faq":
        return buildFaqPayload(faqDraft);
      case "contact":
        return buildContactPayload(contactDraft);
      case "manual":
        return buildManualPayload(manualDraft);
      case "resources":
        return buildResourcesPayload(resourcesDraft);
      case "features":
        return buildFeaturesPayload(featuresDraft);
      case "privacy":
      case "terms":
      case "refund":
        return buildLegalPolicyPayload(legalPolicyDraft);
      default:
        return {};
    }
  }, [
    page,
    homeDraft,
    pricingDraft,
    faqDraft,
    contactDraft,
    manualDraft,
    resourcesDraft,
    featuresDraft,
    legalPolicyDraft,
    isGccLocale,
  ]);

  const previewLines = useMemo(() => {
    return friendlyChangeLines(baseline, publishPayload);
  }, [baseline, publishPayload]);

  const changedPayload = useMemo(
    () => diffCmsPayload(baseline, publishPayload),
    [baseline, publishPayload],
  );
  const changedPayloadSignature = useMemo(
    () => JSON.stringify({ page, locale, payload: changedPayload }),
    [changedPayload, locale, page],
  );
  const changedFieldLabels = useMemo(
    () =>
      Object.keys(changedPayload)
        .sort((a, b) => cmsFieldFriendlyName(a).localeCompare(cmsFieldFriendlyName(b)))
        .map((key) => ({
          key,
          label: cmsFieldFriendlyName(key),
        })),
    [changedPayload],
  );

  const publishReviewSectionOptions = useMemo(() => {
    const labels = new Set<string>();
    for (const item of publishReviewItems) {
      labels.add(item.section);
      for (const section of item.changedSections) labels.add(section.label);
    }
    return [...labels].sort((a, b) => a.localeCompare(b));
  }, [publishReviewItems]);

  const publishReviewPageOptions = useMemo(() => {
    const seen = new Map<string, string>();
    for (const item of publishReviewItems) seen.set(item.page, item.pageLabel);
    return [...seen.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [publishReviewItems]);

  const publishReviewCountryOptions = useMemo(() => {
    return ACTIVE_GEO_CMS_LOCALES.map((loc) => [
      loc,
      CMS_LOCALE_LABELS[loc],
    ] as const).sort((a, b) => a[1].localeCompare(b[1]));
  }, []);

  const filteredPublishReviewItems = useMemo(() => {
    return publishReviewItems.filter((item) => {
      const sectionMatches =
        publishReviewSectionFilter === "all" ||
        item.section === publishReviewSectionFilter ||
        item.changedSections.some(
          (section) => section.label === publishReviewSectionFilter,
        );
      const pageMatches =
        publishReviewPageFilter === "all" || item.page === publishReviewPageFilter;
      const countryMatches =
        publishReviewCountryFilter === "all" ||
        item.locale === publishReviewCountryFilter;
      return sectionMatches && pageMatches && countryMatches;
    });
  }, [
    publishReviewCountryFilter,
    publishReviewItems,
    publishReviewPageFilter,
    publishReviewSectionFilter,
  ]);

  const pendingPublishReviewCount = useMemo(
    () => publishReviewItems.filter((item) => item.status === "pending").length,
    [publishReviewItems],
  );

  const savePreviewDraft = useCallback(
    async (payload: Record<string, unknown>) => {
      if (!hasCmsPayloadChanges(payload)) return true;
      setPreviewBusy(true);
      try {
        const res = await fetch(
          `/api/cms-editor-space/preview-session${query}`,
          {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          },
        );
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          setStatus(cmsApiErrorMessage(body, "Could not update preview draft."));
          setStatusTone("err");
          return false;
        }
        if (res.ok) {
          const savedAtMs =
            typeof body === "object" &&
            body &&
            typeof (body as { savedAtMs?: unknown }).savedAtMs === "number"
              ? (body as { savedAtMs: number }).savedAtMs
              : Date.now();
          setLastDraftSavedAt(savedAtMs);
          setIframeVersion(savedAtMs);
        }
        return true;
      } catch {
        setStatus("Network error while updating preview.");
        setStatusTone("err");
        return false;
      } finally {
        setPreviewBusy(false);
      }
    },
    [query],
  );

  useEffect(() => {
    if (isProductionSurface) return;
    if (mainTab !== "editor") return;
    if (!contentReady) return;
    const timer = window.setTimeout(() => {
      void savePreviewDraft(changedPayload);
    }, 900);
    return () => window.clearTimeout(timer);
  }, [
    changedPayload,
    savePreviewDraft,
    isProductionSurface,
    mainTab,
    contentReady,
  ]);

  async function previewNow() {
    if (editLockedByOther) {
      setStatus("This page is locked by another editor.");
      setStatusTone("err");
      return;
    }
    if (!hasCmsPayloadChanges(changedPayload)) {
      setStatus("No content changes to preview.");
      setStatusTone("info");
      return;
    }
    const saved = await savePreviewDraft(changedPayload);
    if (!saved) return;
    setLastPreviewedDraftSignature(changedPayloadSignature);
    setStatus(
      isProductionSurface
        ? "Preview updated (draft only). Public site is unchanged until you click Publish."
        : "Preview updated in the iframe. Draft only until you publish.",
    );
    setStatusTone("ok");
  }

  async function saveDraftForLater() {
    if (editLockedByOther) {
      setStatus("This page is locked by another editor.");
      setStatusTone("err");
      return;
    }
    setDraftSaveBusy(true);
    setStatus(null);
    try {
      if (!hasCmsPayloadChanges(changedPayload)) {
        setStatus("No content changes to save.");
        setStatusTone("info");
        return;
      }
      if (lastPreviewedDraftSignature !== changedPayloadSignature) {
        setStatus(
          "Preview is required before Save for later. Click Preview, review the draft, then Save for later.",
        );
        setStatusTone("err");
        return;
      }
      const res = await fetch(`/api/cms-editor-space/preview-session${query}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(changedPayload),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatus(
          cmsApiErrorMessage(body, "Could not save draft."),
        );
        setStatusTone("err");
        return;
      }
      const savedAtMs =
        typeof body === "object" &&
        body &&
        typeof (body as { savedAtMs?: unknown }).savedAtMs === "number"
          ? (body as { savedAtMs: number }).savedAtMs
          : Date.now();
      setLastDraftSavedAt(savedAtMs);
      setIframeVersion(savedAtMs);
      setStatus(
        "Draft saved securely. You can leave and come back - visitors still see the last published version until you Publish.",
      );
      setStatusTone("ok");
    } catch {
      setStatus("Network error while saving draft.");
      setStatusTone("err");
    } finally {
      setDraftSaveBusy(false);
    }
  }

  async function publishReviewItem(item: PublishReviewItem) {
    if (!hasCmsPayloadChanges(item.values.changes)) {
      setPublishReviewStatus("No pending changes to publish for this item.");
      setPublishReviewStatusTone("info");
      return;
    }

    setPublishReviewBusy(true);
    setPublishReviewStatus(null);
    setPublishReviewConflictById((prev) => {
      const next = { ...prev };
      delete next[item.id];
      return next;
    });

    let lockAcquired = false;
    try {
      const lockRes = await fetch("/api/cms-editor-space/locks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ page: item.page, locale: item.locale }),
      });
      const lockBody = await lockRes.json().catch(() => ({}));
      if (!lockRes.ok) {
        const message = cmsApiErrorMessage(
          lockBody,
          "This item is locked by another editor.",
        );
        setPublishReviewConflictById((prev) => ({ ...prev, [item.id]: message }));
        setPublishReviewStatus(message);
        setPublishReviewStatusTone("err");
        return;
      }
      lockAcquired = true;

      const publishQuery = `?page=${encodeURIComponent(
        item.page,
      )}&locale=${encodeURIComponent(item.locale)}`;
      const res = await fetch(`/api/cms-editor-space/content${publishQuery}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          [CMS_PUBLISH_CONFIRM_HEADER]: CMS_PUBLISH_CONFIRM_VALUE,
          "x-cms-base-revision": String(item.publishedRevision),
        },
        body: JSON.stringify(item.values.changes),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        const message =
          res.status === 409
            ? "Version mismatch: this content changed after the review list loaded. Reload the review list before publishing."
            : cmsApiErrorMessage(
                body,
                "Could not publish this review item.",
              );
        setPublishReviewConflictById((prev) => ({ ...prev, [item.id]: message }));
        setPublishReviewStatus(message);
        setPublishReviewStatusTone("err");
        void loadPublishReview();
        return;
      }

      setPublishReviewSelected(null);
      setPublishReviewStatus(
        `Published ${item.pageLabel} for ${item.countryLabel}.`,
      );
      setPublishReviewStatusTone("ok");
      await loadPublishReview();
      if (item.page === page && item.locale === locale) void loadAll();
    } catch {
      const message = "Network error while publishing this review item.";
      setPublishReviewConflictById((prev) => ({ ...prev, [item.id]: message }));
      setPublishReviewStatus(message);
      setPublishReviewStatusTone("err");
    } finally {
      if (lockAcquired) {
        void fetch("/api/cms-editor-space/locks", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ page: item.page, locale: item.locale }),
        });
      }
      setPublishReviewBusy(false);
    }
  }

  function openDeleteHistoryDialog(entry: HistoryItem) {
    if (!canDeleteHistory) return;
    if (!entry.deletable) return;
    setDeleteHistoryTarget(entry);
    setDeleteHistoryPassword("");
    setShowDeleteHistoryPassword(false);
    setDeleteHistoryOpen(true);
  }

  async function confirmDeleteHistory() {
    if (!canDeleteHistory) return;
    if (!deleteHistoryTarget) return;
    setDeleteHistoryBusy(true);
    setStatus(null);
    try {
      const res = await fetch(`/api/cms-editor-space/history${query}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          historyId: deleteHistoryTarget.id,
          password: deleteHistoryPassword,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatus(
          cmsApiErrorMessage(body, "Could not delete publish history entry."),
        );
        setStatusTone("err");
        return;
      }
      setHistory(
        Array.isArray((body as { items?: HistoryItem[] }).items)
          ? (body as { items: HistoryItem[] }).items
          : [],
      );
      setDeleteHistoryOpen(false);
      setDeleteHistoryTarget(null);
      setDeleteHistoryPassword("");
      setShowDeleteHistoryPassword(false);
      setStatus("Publish history entry deleted permanently.");
      setStatusTone("ok");
    } catch {
      setStatus("Network error while deleting history.");
      setStatusTone("err");
    } finally {
      setDeleteHistoryBusy(false);
    }
  }

  async function createCmsUser() {
    setSettingsBusy(true);
    setSettingsStatus(null);
    try {
      const res = await fetch("/api/cms-editor-space/settings/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: newUserEmail,
          password: newUserPassword,
          role: newUserRole,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          cmsApiErrorMessage(body, "Could not create CMS user."),
        );
      }
      setNewUserEmail("");
      setNewUserPassword("");
      setShowNewUserPassword(false);
      setNewUserRole("editor");
      setSettingsStatus("CMS user created.");
      setSettingsStatusTone("ok");
      await loadSettingsUsers();
    } catch (e) {
      setSettingsStatus(e instanceof Error ? e.message : "Could not create user.");
      setSettingsStatusTone("err");
    } finally {
      setSettingsBusy(false);
    }
  }

  async function updateCmsUser(
    user: CmsManagedUser,
    patch: Partial<Pick<CmsManagedUser, "role" | "status">> & {
      password?: string;
    },
  ) {
    setSettingsBusy(true);
    setSettingsStatus(null);
    try {
      const res = await fetch(
        `/api/cms-editor-space/settings/users/${encodeURIComponent(user.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        },
      );
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          cmsApiErrorMessage(body, "Could not update CMS user."),
        );
      }
      setSettingsStatus("CMS user updated.");
      setSettingsStatusTone("ok");
      await loadSettingsUsers();
    } catch (e) {
      setSettingsStatus(e instanceof Error ? e.message : "Could not update user.");
      setSettingsStatusTone("err");
    } finally {
      setSettingsBusy(false);
    }
  }

  async function copyNewUserPassword() {
    if (!newUserPassword) return;
    try {
      await navigator.clipboard.writeText(newUserPassword);
      setSettingsStatus("Temporary password copied.");
      setSettingsStatusTone("ok");
    } catch {
      setSettingsStatus("Could not copy password. Select and copy it manually.");
      setSettingsStatusTone("err");
    }
  }

  async function confirmPublish() {
    if (editLockedByOther) {
      setStatus("This page is locked by another editor.");
      setStatusTone("err");
      setPreviewOpen(false);
      return;
    }
    setPublishBusy(true);
    setStatus(null);
    try {
      if (!hasCmsPayloadChanges(changedPayload)) {
        setStatus("No content changes to publish.");
        setStatusTone("info");
        setPreviewOpen(false);
        return;
      }
      if (lastPreviewedDraftSignature !== changedPayloadSignature) {
        setStatus(
          "Preview is required before Publish. Click Preview, review the draft, then Publish.",
        );
        setStatusTone("err");
        setPreviewOpen(false);
        return;
      }
      const res = await fetch(`/api/cms-editor-space/content${query}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          [CMS_PUBLISH_CONFIRM_HEADER]: CMS_PUBLISH_CONFIRM_VALUE,
          "x-cms-base-revision": String(contentRevision),
        },
        body: JSON.stringify(changedPayload),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatus(
          typeof body === "object" && body && "error" in body
            ? String((body as { error?: string }).error)
            : "Could not publish. Please check the fields and try again.",
        );
        setStatusTone("err");
        setPreviewOpen(false);
        return;
      }
      setBaseline({ ...publishPayload });
      if (
        typeof body === "object" &&
        body &&
        typeof (body as { revision?: unknown }).revision === "number"
      ) {
        setContentRevision((body as { revision: number }).revision);
      }
      setPreviewOpen(false);
      setLastDraftSavedAt(null);
      setStatus("Published! Visitors will see this on the next page load.");
      setStatusTone("ok");
      void loadAll();
    } catch {
      setStatus("Network error while publishing.");
      setStatusTone("err");
      setPreviewOpen(false);
    } finally {
      setPublishBusy(false);
    }
  }

  function applyHistorySnapshot(snap: Record<string, unknown>) {
    if (page === "home") {
      setHomeDraft(homeFromPartial(snap as Partial<HomeCmsPayload>));
    } else if (page === "pricing") {
      setPricingDraft(pricingFromPartial(snap as Partial<PricingCmsPayload>));
    } else if (page === "faq") {
      setFaqDraft(faqFromPartial(snap as Partial<FaqCmsPayload>));
    } else if (page === "contact") {
      setContactDraft(contactFromPartial(snap as Partial<ContactCmsPayload>));
    } else if (page === "manual") {
      setManualDraft(manualFromPartial(snap as Partial<ManualCmsPayload>));
    } else if (page === "resources") {
      setResourcesDraft(
        resourcesFromPartial(snap as Partial<ResourcesCmsPayload>),
      );
    } else {
      setLegalPolicyDraft(
        legalPolicyFromPartial(snap as Partial<LegalPolicyCmsPayload>),
      );
    }
    setMainTab("editor");
    setStatus(
      "Loaded a past version into the editor. Review, then Preview or Publish.",
    );
    setStatusTone("info");
  }

  const statusBox = cmsStatusBoxClass(statusTone);

  const inputClass = cmsInputClass;
  const labelClass = cmsLabelClass;
  const editorInputsDisabled =
    readOnly || !canDraft || editLockedByOther || !contentReady;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <p className={`text-xs font-medium uppercase tracking-wider ${cmsTextMutedXs}`}>
            Operations
          </p>
          <h1 className={`mt-1 text-2xl font-semibold tracking-tight ${cmsTextPrimary}`}>
            CMS admin dashboard
          </h1>
          <p className={`mt-1 max-w-4xl ${cmsTextSecondary}`}>
            Edit marketing page copy with validation and audit history.
            Drafts and preview never replace the public site until you click{" "}
            <strong className={cmsTextPrimary}>Publish</strong> (confirmed in a
            modal). Use{" "}
            <strong className={cmsTextPrimary}>Save for later</strong> to
            persist a draft without going live.
          </p>
          {readOnly ? (
            <p className={`mt-2 max-w-4xl px-3 py-2 text-xs ${cmsAlertInfoClass}`}>
              <strong className="font-semibold">Read-only:</strong> this
              instance displays production content but cannot save drafts or
              publish. Use the hosted Production CMS
              {productionCmsOrigin ? (
                <>
                  {" "}
                  at{" "}
                  <strong className="font-semibold">{productionCmsOrigin}</strong>
                </>
              ) : null}{" "}
              to edit content.
            </p>
          ) : isProductionSurface ? (
            <p className={`mt-2 max-w-4xl px-3 py-2 text-xs ${cmsAlertWarningClass}`}>
              <strong className="font-semibold">Production:</strong> automatic
              preview sync while typing is off. Use Preview before Save for
              later, then Publish when ready - the live site updates only after
              Publish.
            </p>
          ) : null}
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <p className={cmsEnvBadgeClass}>
              Environment
              <span className={cmsEnvBadgeValueClass}>
                {environmentLabel}
              </span>
            </p>
            {lastDraftSavedAt ? (
              <p className={cmsTextMutedXs}>
                Draft saved{" "}
                <time dateTime={new Date(lastDraftSavedAt).toISOString()}>
                  {new Date(lastDraftSavedAt).toLocaleString()}
                </time>{" "}
                - not live until Publish
              </p>
            ) : null}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {canManageSettings ? (
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className={cmsBtnIcon}
              aria-label="Open CMS settings"
              title="CMS settings"
            >
              <Settings className="h-5 w-5" aria-hidden />
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => void logout()}
            className={cmsBtnSecondaryMuted}
          >
            Sign out
          </button>
          {mainTab === "editor" ? (
            <button
              type="button"
              onClick={() => undoLast()}
              className={cmsBtnSecondary}
            >
              Undo last edit
            </button>
          ) : null}
          <button
            type="button"
            disabled={busy}
            onClick={() => void loadAll()}
            className={cmsBtnSecondary}
          >
            Reload everything
          </button>
          {mainTab === "editor" && !readOnly && canDraft ? (
            <>
              <button
                type="button"
                disabled={busy || editLockedByOther}
                onClick={() => void previewNow()}
                className={`${cmsBtnSecondary} px-4 py-2 font-semibold`}
              >
                {previewBusy ? "Updating preview…" : "Preview"}
              </button>
              <button
                type="button"
                disabled={busy || draftSaveBusy || editLockedByOther}
                onClick={() => void saveDraftForLater()}
                className={cmsBtnSecondary}
                title="Stores draft in the database. Does not change the public website."
              >
                {draftSaveBusy ? "Saving draft…" : "Save for later"}
              </button>
              {canPublish ? (
                <button
                  type="button"
                  disabled={busy || editLockedByOther}
                  onClick={() => setPreviewOpen(true)}
                  className={cmsBtnPrimary}
                >
                  Publish
                </button>
              ) : null}
            </>
          ) : null}
        </div>
      </div>

      <section className={cmsSectionPanelClass}>
        <h2 className={`text-sm font-semibold uppercase tracking-wide ${cmsTextPrimary}`}>
          1. Select country (required)
        </h2>
        <p className={`mt-1 ${cmsTextMutedXs}`}>
          Country controls which pages and SEO routes you can edit. Switching
          country reloads only that region&apos;s content.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {CMS_REGION_QUICK_NAV.map(({ label, locale: l }) => (
            <button
              key={l}
              type="button"
              onClick={() => selectCountry(l)}
              className={`rounded-xl border px-3 py-3 text-left text-sm font-semibold transition-colors ${cmsPillSelectClass(locale === l)}`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="min-w-[220px] flex-1 sm:max-w-xs">
            <label className={labelClass} htmlFor="cms-locale-select">
              Country
            </label>
            <select
              id="cms-locale-select"
              value={locale}
              onChange={(e) => selectCountry(e.target.value)}
              className={inputClass}
            >
              {ACTIVE_GEO_CMS_LOCALES.map((l) => (
                <option key={l} value={l}>
                  {CMS_LOCALE_LABELS[l]}
                </option>
              ))}
            </select>
          </div>
          {localeScopeHint ? (
            <p className={`flex-1 rounded-md px-3 py-2 text-xs ${cmsAlertInfoClass}`}>
              {localeScopeHint}
            </p>
          ) : null}
        </div>
      </section>

      <section
        className={`p-5 ${cmsCardClass} ${
          mainTab === "seo" ? "hidden" : ""
        }`}
      >
        <h2 className={`text-sm font-semibold uppercase tracking-wide ${cmsTextMutedXs}`}>
          2. Select page for {CMS_LOCALE_LABELS[locale as keyof typeof CMS_LOCALE_LABELS] ?? locale}
        </h2>
        {isGccLocale ? (
          <div className="mt-4">
            <p className={`text-sm font-medium ${cmsTextPrimary}`}>Landing Page</p>
            <p className={`mt-1 ${cmsTextMutedXs}`}>
              GCC has no other pages. Pricing, FAQ, contact, and manual are not
              available for this region.
            </p>
          </div>
        ) : (
          <div className="mt-4 max-w-md">
            <label className={labelClass} htmlFor="cms-page-select">
              Page section
            </label>
            <select
              id="cms-page-select"
              value={page}
              onChange={(e) => selectPage(e.target.value as PageKey)}
              className={inputClass}
            >
              {availablePages.map((p) => (
                <option key={p} value={p}>
                  {CMS_PAGE_LABELS[p]}
                </option>
              ))}
            </select>
          </div>
        )}
      </section>

      <div
        className={cmsTabListBorder}
        role="tablist"
        aria-label="CMS sections"
      >
        <button
          type="button"
          role="tab"
          id="tab-editor"
          aria-selected={mainTab === "editor"}
          aria-controls="panel-editor"
          tabIndex={mainTab === "editor" ? 0 : -1}
          onClick={() => setMainTab("editor")}
          className={cmsTabClass(mainTab === "editor")}
        >
          Editor &amp; preview
        </button>
        {canPublish ? (
          <button
            type="button"
            role="tab"
            id="tab-review"
            aria-selected={mainTab === "review"}
            aria-controls="panel-review"
            tabIndex={mainTab === "review" ? 0 : -1}
            onClick={() => setMainTab("review")}
            className={cmsTabClass(mainTab === "review")}
          >
            Publishing review
            {pendingPublishReviewCount > 0 ? (
              <span className={cmsTabBadgeClass}>
                {pendingPublishReviewCount > 50 ? "50+" : pendingPublishReviewCount}
              </span>
            ) : null}
          </button>
        ) : null}
        <button
          type="button"
          role="tab"
          id="tab-seo"
          aria-selected={mainTab === "seo"}
          aria-controls="panel-seo"
          tabIndex={mainTab === "seo" ? 0 : -1}
          onClick={() => setMainTab("seo")}
          className={cmsTabClass(mainTab === "seo")}
        >
          Meta &amp; SEO
        </button>
        <button
          type="button"
          role="tab"
          id="tab-history"
          aria-selected={mainTab === "history"}
          aria-controls="panel-history"
          tabIndex={mainTab === "history" ? 0 : -1}
          onClick={() => setMainTab("history")}
          className={cmsTabClass(mainTab === "history")}
        >
          Publish history
          {history.length > 0 ? (
            <span className={cmsTabBadgeClass}>
              {history.length > 50 ? "50+" : history.length}
            </span>
          ) : null}
        </button>
      </div>

      <div
        id="panel-editor"
        role="tabpanel"
        aria-labelledby="tab-editor"
        hidden={mainTab !== "editor"}
        className={mainTab !== "editor" ? "hidden" : undefined}
      >
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(520px,38vw)] 2xl:grid-cols-[minmax(0,1fr)_minmax(560px,42vw)]">
          <div className="min-w-0 space-y-6 pb-4">
            {status ? (
              <div
                className={`rounded-xl border px-4 py-3 text-sm ${statusBox}`}
                aria-live="polite"
              >
                {status}
              </div>
            ) : null}
            {editLockMessage ? (
              <div className={`px-4 py-3 text-sm ${cmsAlertLockClass}`}>
                <strong className="font-semibold">Editing locked:</strong>{" "}
                {editLockMessage}
              </div>
            ) : editLockBusy ? (
              <div className={`rounded-md border px-4 py-3 text-sm ${cmsStatusBoxClass("info")}`}>
                Checking edit lock…
              </div>
            ) : null}
            {contentReady && changedFieldLabels.length ? (
              <div className={`px-4 py-3 text-sm ${cmsChangedFieldsClass}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">
                    Saved/changed draft fields:
                  </span>
                  {changedFieldLabels.map(({ key, label }) => (
                    <span
                      key={key}
                      className={cmsChangedFieldBadgeClass}
                    >
                      {label}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            <fieldset
              disabled={editorInputsDisabled}
              className={editorInputsDisabled ? "opacity-75" : undefined}
            >
              {page === "home" ? (
                <HomeForm
                  draft={homeDraft}
                  setDraft={setHomeDraft}
                  inputClass={inputClass}
                  labelClass={labelClass}
                  showHomepagePricing={isGccLocale}
                />
              ) : page === "pricing" ? (
                <PricingForm
                  draft={pricingDraft}
                  setDraft={setPricingDraft}
                  inputClass={inputClass}
                  labelClass={labelClass}
                />
              ) : page === "faq" ? (
                <FaqForm
                  draft={faqDraft}
                  setDraft={setFaqDraft}
                  inputClass={inputClass}
                  labelClass={labelClass}
                />
              ) : page === "contact" ? (
                <ContactForm
                  draft={contactDraft}
                  setDraft={setContactDraft}
                  inputClass={inputClass}
                  labelClass={labelClass}
                />
              ) : page === "manual" ? (
                <ManualForm
                  draft={manualDraft}
                  setDraft={setManualDraft}
                  inputClass={inputClass}
                  labelClass={labelClass}
                />
              ) : page === "resources" ? (
                <ResourcesForm
                  draft={resourcesDraft}
                  setDraft={setResourcesDraft}
                  inputClass={inputClass}
                  labelClass={labelClass}
                />
              ) : page === "features" ? (
                <FeaturesForm
                  draft={featuresDraft}
                  setDraft={setFeaturesDraft}
                  inputClass={inputClass}
                  labelClass={labelClass}
                />
              ) : (
                <LegalPolicyForm
                  draft={legalPolicyDraft}
                  setDraft={setLegalPolicyDraft}
                  inputClass={inputClass}
                  labelClass={labelClass}
                />
              )}
            </fieldset>
          </div>

          <aside className="min-w-0 xl:sticky xl:top-[4.5rem] xl:z-10 xl:max-h-[calc(100dvh-5.5rem)] xl:self-start xl:overflow-y-auto">
            <section className={`p-5 ${cmsCardClass}`}>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2 className={`text-sm font-semibold ${cmsTextPrimary}`}>
                    Live site preview
                  </h2>
                  <p className={`mt-1 ${cmsTextMutedXs}`}>
                    Draft preview on the selected marketing site. Publish to
                    update live content on both QA and production.
                  </p>
                </div>
              <div className="shrink-0 sm:min-w-[220px]">
                <p className={`text-[11px] font-medium uppercase tracking-wide ${cmsTextMutedXs}`}>
                  Preview on
                </p>
                <div
                  className="mt-2 grid grid-cols-2 gap-2"
                  role="group"
                  aria-label="Preview site"
                >
                  {CMS_PREVIEW_SITE_TARGET_ORDER.map((target) => (
                    <button
                      key={target}
                      type="button"
                      onClick={() => setPreviewSite(target)}
                      className={`px-3 py-2.5 text-left text-xs font-medium transition-colors sm:text-sm ${
                        previewSite === target
                          ? cmsPreviewSiteActiveClass
                          : cmsPreviewSiteInactiveClass
                      }`}
                      aria-pressed={previewSite === target}
                    >
                      {CMS_PREVIEW_SITE_LABELS[target]}
                    </button>
                  ))}
                </div>
              </div>
              </div>
              <p className={`mt-3 px-3 py-2 text-[11px] ${cmsPreviewBannerClass}`}>
                Previewing{" "}
                <span className="font-semibold">{activePreviewOrigin}</span>
              </p>
              <div className={`mt-3 ${cmsIframeWrapClass}`}>
                <iframe
                  key={`${previewSite}-${locale}-${page}-${iframeVersion}`}
                  title="Live preview"
                  src={iframeSrc}
                  className="h-[min(74vh,980px)] w-full bg-white"
                  sandbox="allow-scripts allow-same-origin allow-forms"
                />
              </div>
              <a
                href={iframeSrc}
                target="_blank"
                rel="noopener noreferrer"
                className={cmsLinkClass}
              >
                Open this page in a new tab →
              </a>
            </section>
          </aside>
        </div>
      </div>

      <div
        id="panel-review"
        role="tabpanel"
        aria-labelledby="tab-review"
        hidden={mainTab !== "review"}
        className={
          mainTab !== "review"
            ? "hidden"
            : `p-6 ${cmsCardClass}`
        }
      >
        <div className={`flex flex-col gap-3 pb-3 lg:flex-row lg:items-center lg:justify-between ${cmsPanelDividerClass}`}>
          <div>
            <h2 className={cmsHeadingLg}>Publishing review</h2>
            <p className={`mt-1 ${cmsTextMutedXs}`}>
              Review pending page drafts, conflicts, and publish status.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadPublishReview()}
            disabled={publishReviewBusy}
            className={`shrink-0 ${cmsBtnSecondary}`}
          >
            {publishReviewBusy ? "Refreshing…" : "Refresh review list"}
          </button>
        </div>

        {publishReviewStatus ? (
          <div
            className={`mt-4 rounded-xl border px-4 py-3 text-sm ${cmsStatusBoxClass(
              publishReviewStatusTone,
            )}`}
            aria-live="polite"
          >
            {publishReviewStatus}
          </div>
        ) : null}

        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <div>
            <label className={labelClass} htmlFor="review-section-filter">
              Section
            </label>
            <select
              id="review-section-filter"
              value={publishReviewSectionFilter}
              onChange={(e) => setPublishReviewSectionFilter(e.target.value)}
              className={inputClass}
            >
              <option value="all">All sections</option>
              {publishReviewSectionOptions.map((section) => (
                <option key={section} value={section}>
                  {section}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass} htmlFor="review-page-filter">
              Page
            </label>
            <select
              id="review-page-filter"
              value={publishReviewPageFilter}
              onChange={(e) => setPublishReviewPageFilter(e.target.value)}
              className={inputClass}
            >
              <option value="all">All pages</option>
              {publishReviewPageOptions.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass} htmlFor="review-country-filter">
              Country
            </label>
            <select
              id="review-country-filter"
              value={publishReviewCountryFilter}
              onChange={(e) => setPublishReviewCountryFilter(e.target.value)}
              className={inputClass}
            >
              <option value="all">All countries</option>
              {publishReviewCountryOptions.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto rounded-lg border border-[var(--cms-border)]">
          <table className="min-w-full border-collapse text-left text-sm">
            <thead className={cmsTableHeadClass}>
              <tr>
                <th className="px-3 py-2 font-semibold">Status</th>
                <th className="px-3 py-2 font-semibold">Content</th>
                <th className="px-3 py-2 font-semibold">Changes</th>
                <th className="px-3 py-2 font-semibold">Updated</th>
                <th className="px-3 py-2 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredPublishReviewItems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8">
                    <div className={cmsEmptyStateClass}>
                      No publishable content matches these filters.
                    </div>
                  </td>
                </tr>
              ) : (
                filteredPublishReviewItems.map((item) => {
                  const conflict = publishReviewConflictById[item.id];
                  return (
                    <tr key={item.id} className={cmsTableRowBorderClass}>
                      <td className="px-3 py-3">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                            item.status === "pending"
                              ? "bg-[var(--cms-accent)] text-[var(--cms-primary-fg)]"
                              : item.status === "stale-draft"
                                ? "bg-[var(--cms-panel)] text-[var(--cms-danger)]"
                                : "bg-[var(--cms-panel)] text-[var(--cms-text-muted)]"
                          }`}
                        >
                          {item.status === "pending"
                            ? "Pending"
                            : item.status === "stale-draft"
                              ? "Stale draft"
                              : "Current"}
                        </span>
                        {conflict ? (
                          <p className="mt-2 max-w-xs text-xs text-[var(--cms-danger)]">
                            {conflict}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-3 py-3">
                        <p className={`font-medium ${cmsTextPrimary}`}>
                          {item.countryLabel} · {item.pageLabel}
                        </p>
                        <p className={cmsTextMutedXs}>
                          {item.routePath} · live v{item.publishedRevision}
                          {item.draftRevision ? ` · draft v${item.draftRevision}` : ""}
                        </p>
                      </td>
                      <td className="px-3 py-3">
                        {item.changedSections.length ? (
                          <div className="flex max-w-md flex-wrap gap-1.5">
                            {item.changedSections.slice(0, 5).map((section) => (
                              <span
                                key={section.key}
                                className={cmsChangedFieldBadgeClass}
                              >
                                {section.label}
                              </span>
                            ))}
                            {item.changedSections.length > 5 ? (
                              <span className={cmsTextMutedXs}>
                                +{item.changedSections.length - 5} more
                              </span>
                            ) : null}
                          </div>
                        ) : (
                          <span className={cmsTextMutedXs}>No draft changes</span>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <p>{formatCmsDate(item.draftUpdatedAt)}</p>
                        <p className={cmsTextMutedXs}>
                          {item.draftOwnerEmail || item.draftUpdatedBy || "No draft owner"}
                        </p>
                      </td>
                      <td className="px-3 py-3">
                        <button
                          type="button"
                          className={cmsBtnSecondary}
                          onClick={() => setPublishReviewSelected(item)}
                        >
                          Review
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div
        id="panel-seo"
        role="tabpanel"
        aria-labelledby="tab-seo"
        hidden={mainTab !== "seo"}
        className={mainTab !== "seo" ? "hidden" : undefined}
      >
        <CmsEditorSeoTab
          environmentLabel={environmentLabel}
          locale={locale}
          readOnly={readOnly || !canDraft}
          canPublish={canPublish}
        />
      </div>

      <div
        id="panel-history"
        role="tabpanel"
        aria-labelledby="tab-history"
        hidden={mainTab !== "history"}
        className={
          mainTab !== "history"
            ? "hidden"
            : `p-6 ${cmsCardClass}`
        }
      >
        <div className={`flex flex-col gap-2 pb-4 sm:flex-row sm:items-end sm:justify-between ${cmsPanelDividerClass}`}>
          <div>
            <h2 className={cmsHeadingLg}>
              Publish history
            </h2>
            <p className={`mt-1 ${cmsTextMuted}`}>
              Audit trail for published saves on this environment. Newest first.
              Restoring loads into the editor without publishing. The two most
              recent entries are always kept and cannot be deleted.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadHistoryOnly()}
            className={`shrink-0 ${cmsBtnSecondary}`}
          >
            Refresh list
          </button>
        </div>
        <ul className={`mt-6 ${cmsDividerClass}`}>
          {history.length === 0 ? (
            <li className={`py-8 text-center ${cmsTextMuted}`}>
              No published versions yet for this page and language.
            </li>
          ) : (
            history.map((h) => (
              <li
                key={h.id}
                className="flex flex-col gap-2 py-4 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0">
                  <p className={`font-medium ${cmsTextPrimary}`}>{h.summary}</p>
                  <p className={`mt-1 ${cmsTextMutedXs}`}>
                    {h.createdAtMs
                      ? new Date(h.createdAtMs).toLocaleString()
                      : "Unknown time"}{" "}
                    · {h.updatedBy || "Editor"}
                    {!h.deletable ? (
                      <span className={cmsHistoryProtectedClass}>
                        Protected
                      </span>
                    ) : null}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <button
                    type="button"
                    className={cmsActionRestoreClass}
                    onClick={() => applyHistorySnapshot(h.snapshot)}
                  >
                    Restore in editor
                  </button>
                  {h.deletable && canDeleteHistory ? (
                    <button
                      type="button"
                      className={cmsActionDeleteClass}
                      onClick={() => openDeleteHistoryDialog(h)}
                    >
                      Delete history
                    </button>
                  ) : null}
                </div>
              </li>
            ))
          )}
        </ul>
      </div>

      {publishReviewSelected ? (
        <div className="fixed inset-0 z-[210] flex items-end justify-center bg-black/40 p-4 sm:items-center">
          <div
            className={`w-full max-w-5xl ${cmsModalClass}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="publish-review-modal-title"
          >
            <div className={`flex flex-col gap-3 pb-4 sm:flex-row sm:items-start sm:justify-between ${cmsPanelDividerClass}`}>
              <div>
                <h2 id="publish-review-modal-title" className={cmsHeadingLg}>
                  Publish review
                </h2>
                <p className={`mt-1 ${cmsTextMuted}`}>
                  {publishReviewSelected.countryLabel} ·{" "}
                  {publishReviewSelected.pageLabel} ·{" "}
                  <span className={cmsCodeInlineClass}>
                    {publishReviewSelected.routePath}
                  </span>
                </p>
                <p className={cmsTextMutedXs}>
                  Live v{publishReviewSelected.publishedRevision} · Draft v
                  {publishReviewSelected.draftRevision || 0} ·{" "}
                  {publishReviewSelected.draftOwnerEmail ||
                    publishReviewSelected.draftUpdatedBy ||
                    "No draft owner"}{" "}
                  · {formatCmsDate(publishReviewSelected.draftUpdatedAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPublishReviewSelected(null)}
                className={cmsBtnIcon}
                aria-label="Close publishing review"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>

            {publishReviewConflictById[publishReviewSelected.id] ? (
              <div className={`mt-4 rounded-xl border px-4 py-3 text-sm ${cmsStatusBoxClass("err")}`}>
                {publishReviewConflictById[publishReviewSelected.id]}
              </div>
            ) : null}

            <div className={`mt-4 rounded-md border px-3 py-2 text-sm ${cmsStatusBoxClass(
              publishReviewSelected.status === "stale-draft" ? "err" : "info",
            )}`}>
              {publishReviewSelected.status === "pending"
                ? "Ready to publish. Version mismatches are blocked automatically."
                : publishReviewSelected.status === "stale-draft"
                  ? "Stale draft: the live version changed after this draft."
                  : "No pending draft changes."}
            </div>

            <section className="mt-4">
              <h3 className={`text-sm font-semibold ${cmsTextPrimary}`}>
                Changed values
              </h3>
              <div className={`mt-3 overflow-hidden rounded-lg border border-[var(--cms-border)] ${cmsDividerClass}`}>
                {publishReviewSelected.changedSections.length ? (
                  publishReviewSelected.changedSections.map((section) => (
                    <div key={section.key} className="grid gap-3 p-4 lg:grid-cols-[220px_minmax(0,1fr)_minmax(0,1fr)]">
                      <div>
                        <p className={`font-medium ${cmsTextPrimary}`}>
                          {section.label}
                        </p>
                        <p className={cmsTextMutedXs}>{section.key}</p>
                      </div>
                      <div>
                        <p className={`mb-1 text-xs font-semibold uppercase tracking-wide ${cmsTextMutedXs}`}>
                          Currently active
                        </p>
                        <pre className="max-h-56 overflow-auto whitespace-pre-wrap rounded-md bg-[var(--cms-input-bg)] p-3 text-xs text-[var(--cms-text)]">
                          {reviewValuePreview(
                            publishReviewSelected.values.published[section.key],
                          )}
                        </pre>
                      </div>
                      <div>
                        <p className={`mb-1 text-xs font-semibold uppercase tracking-wide ${cmsTextMutedXs}`}>
                          Pending update
                        </p>
                        <pre className="max-h-56 overflow-auto whitespace-pre-wrap rounded-md bg-[var(--cms-input-bg)] p-3 text-xs text-[var(--cms-text)]">
                          {reviewValuePreview(
                            publishReviewSelected.values.draft?.[section.key],
                          )}
                        </pre>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-4">
                    <div className={cmsEmptyStateClass}>
                      There are no pending changed sections for this content item.
                    </div>
                  </div>
                )}
              </div>
            </section>

            <div className={`mt-6 flex flex-col gap-3 pt-4 sm:flex-row sm:justify-end ${cmsPanelDividerClass}`}>
              <button
                type="button"
                className={cmsBtnSecondary}
                onClick={() => setPublishReviewSelected(null)}
              >
                Close
              </button>
              <button
                type="button"
                className={cmsBtnPrimary}
                disabled={
                  publishReviewBusy || publishReviewSelected.status !== "pending"
                }
                onClick={() => void publishReviewItem(publishReviewSelected)}
              >
                {publishReviewBusy ? "Publishing…" : "Publish pending update"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {canManageSettings && settingsOpen ? (
        <div className="fixed inset-0 z-[220] flex items-end justify-center bg-black/40 p-4 sm:items-center">
          <div
            className={`w-full max-w-5xl ${cmsModalClass}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="cms-settings-title"
          >
          <div className={`flex flex-col gap-3 pb-4 sm:flex-row sm:items-start sm:justify-between ${cmsPanelDividerClass}`}>
            <div>
              <h2 id="cms-settings-title" className={cmsHeadingLg}>
                CMS settings
              </h2>
              <p className={`mt-1 ${cmsTextMuted}`}>
                Manage individual CMS accounts. The bootstrap admin comes from
                environment variables and is not stored in this list.
              </p>
              <p className={`mt-2 ${cmsTextMutedXs}`}>
                Signed in as {currentUser.email} ({currentUser.role}).
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void loadSettingsUsers()}
                disabled={settingsBusy}
                className={`${cmsBtnSecondary} disabled:opacity-50`}
              >
                Refresh users
              </button>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className={cmsBtnIcon}
                aria-label="Close CMS settings"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>
          </div>

          {settingsStatus ? (
            <div
              className={`mt-4 rounded-xl border px-4 py-3 text-sm ${cmsStatusBoxClass(
                settingsStatusTone === "ok"
                  ? "ok"
                  : settingsStatusTone === "err"
                    ? "err"
                    : "info",
              )}`}
            >
              {settingsStatus}
            </div>
          ) : null}

          <section className={`mt-6 p-4 ${cmsCardClass}`}>
            <h3 className={`text-sm font-semibold uppercase tracking-wide ${cmsTextMutedXs}`}>
              Add editor account
            </h3>
            <div className="mt-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(180px,220px)_160px_auto] md:items-end">
              <div>
                <label className={labelClass}>Email</label>
                <input
                  className={inputClass}
                  type="email"
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  placeholder="editor@example.com"
                />
              </div>
              <div>
                <label className={labelClass}>Temporary password</label>
                <p className={`mt-1 ${cmsTextMutedXs}`}>
                  12-512 characters.
                </p>
                <div className="relative">
                  <input
                    className={`${inputClass} pr-28`}
                    type={showNewUserPassword ? "text" : "password"}
                    value={newUserPassword}
                    onChange={(e) => setNewUserPassword(e.target.value)}
                    placeholder="12+ characters"
                  />
                  <button
                    type="button"
                    className={cmsCopyBtnClass}
                    onClick={() => void copyNewUserPassword()}
                    disabled={!newUserPassword}
                    aria-label="Copy temporary password"
                  >
                    Copy
                  </button>
                  <button
                    type="button"
                    className={cmsShowPasswordBtnClass}
                    onClick={() => setShowNewUserPassword((value) => !value)}
                    aria-label={
                      showNewUserPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showNewUserPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>
              <div>
                <label className={labelClass}>Role</label>
                <select
                  className={inputClass}
                  value={newUserRole}
                  onChange={(e) => setNewUserRole(e.target.value as CmsRole)}
                >
                  <option value="editor">Editor</option>
                  <option value="publisher">Publisher</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <button
                type="button"
                disabled={
                  settingsBusy ||
                  !newUserEmail.trim() ||
                  newUserPassword.length < 12
                }
                onClick={() => void createCmsUser()}
                className={cmsBtnPrimary}
              >
                Create user
              </button>
            </div>
          </section>

          <section className="mt-6">
            <h3 className={`text-sm font-semibold uppercase tracking-wide ${cmsTextMutedXs}`}>
              Managed accounts
            </h3>
            <div className={`mt-3 overflow-hidden rounded-lg ${cmsCardClass}`}>
              {settingsUsers.length === 0 ? (
                <p className={`px-4 py-8 text-center ${cmsTextMuted}`}>
                  No managed CMS users yet.
                </p>
              ) : (
                <ul className={cmsDividerClass}>
                  {settingsUsers.map((user) => (
                    <li
                      key={user.id}
                      className="grid gap-3 px-4 py-4 lg:grid-cols-[minmax(0,1fr)_150px_150px_auto]"
                    >
                      <div className="min-w-0">
                        <p className={`truncate font-medium ${cmsTextPrimary}`}>
                          {user.email}
                        </p>
                        <p className={`mt-1 ${cmsTextMutedXs}`}>
                          Created{" "}
                          {user.createdAt
                            ? new Date(user.createdAt).toLocaleString()
                            : "unknown"}
                          {user.lastLoginAt
                            ? ` · Last login ${new Date(user.lastLoginAt).toLocaleString()}`
                            : ""}
                        </p>
                      </div>
                      <select
                        className={inputClass}
                        value={user.role}
                        disabled={settingsBusy}
                        onChange={(e) =>
                          void updateCmsUser(user, {
                            role: e.target.value as CmsRole,
                          })
                        }
                      >
                        <option value="editor">Editor</option>
                        <option value="publisher">Publisher</option>
                        <option value="admin">Admin</option>
                      </select>
                      <select
                        className={inputClass}
                        value={user.status}
                        disabled={settingsBusy}
                        onChange={(e) =>
                          void updateCmsUser(user, {
                            status: e.target.value as "active" | "disabled",
                          })
                        }
                      >
                        <option value="active">Active</option>
                        <option value="disabled">Disabled</option>
                      </select>
                      <button
                        type="button"
                        disabled={settingsBusy}
                        onClick={() => {
                          const next = window.prompt(
                            `New temporary password for ${user.email} (12+ characters)`,
                          );
                          if (next && next.length >= 12) {
                            void updateCmsUser(user, { password: next });
                          }
                        }}
                        className={`${cmsBtnSecondary} disabled:opacity-50`}
                      >
                        Reset password
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
          </div>
        </div>
      ) : null}

      {previewOpen ? (
        <div className="fixed inset-0 z-[200] flex items-end justify-center bg-black/40 p-4 sm:items-center">
          <div
            className={`w-full max-w-lg ${cmsModalClass}`}
            role="dialog"
            aria-labelledby="preview-title"
          >
            <h2 id="preview-title" className={cmsHeadingLg}>
              Ready to publish?
            </h2>
            <p className={`mt-2 ${cmsTextMuted}`}>
              Here is a simple summary of what is different from the last
              published version. If this looks right, confirm below.
            </p>
            <ul className={`mt-4 space-y-1 text-sm ${cmsTextPrimary}`}>
              {previewLines.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                className={`${cmsBtnSecondary} px-4 py-2`}
                onClick={() => setPreviewOpen(false)}
                disabled={publishBusy}
              >
                Go back
              </button>
              <button
                type="button"
                className={cmsBtnPrimary}
                onClick={() => void confirmPublish()}
                disabled={publishBusy}
              >
                {publishBusy ? "Publishing…" : "Yes, publish to the website"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {deleteHistoryOpen && deleteHistoryTarget ? (
        <div className="fixed inset-0 z-[200] flex items-end justify-center bg-black/40 p-4 sm:items-center">
          <div
            className={`w-full max-w-lg ${cmsModalClass}`}
            role="dialog"
            aria-labelledby="delete-history-title"
          >
            <h2 id="delete-history-title" className={cmsHeadingLg}>
              Delete publish history?
            </h2>
            <p className={`mt-2 ${cmsTextMuted}`}>
              This permanently removes the selected history entry from the
              database. The two most recent entries for this page cannot be
              deleted.
            </p>
            <p className={`mt-3 px-3 py-2 text-sm ${cmsAlertInfoClass}`}>
              {deleteHistoryTarget.summary}
            </p>
            <label className={`${labelClass} mt-4`} htmlFor="delete-history-password">
              Confirm your CMS password
            </label>
            <div className="relative">
              <input
                id="delete-history-password"
                type={showDeleteHistoryPassword ? "text" : "password"}
                autoComplete="current-password"
                value={deleteHistoryPassword}
                onChange={(e) => setDeleteHistoryPassword(e.target.value)}
                className={`${inputClass} pr-16`}
                placeholder="Enter password to confirm"
              />
              <button
                type="button"
                className={cmsShowPasswordBtnClass}
                onClick={() =>
                  setShowDeleteHistoryPassword((value) => !value)
                }
                aria-label={
                  showDeleteHistoryPassword ? "Hide password" : "Show password"
                }
              >
                {showDeleteHistoryPassword ? "Hide" : "Show"}
              </button>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                className={`${cmsBtnSecondary} px-4 py-2`}
                onClick={() => {
                  setDeleteHistoryOpen(false);
                  setDeleteHistoryTarget(null);
                  setDeleteHistoryPassword("");
                  setShowDeleteHistoryPassword(false);
                }}
                disabled={deleteHistoryBusy}
              >
                Cancel
              </button>
              <button
                type="button"
                className={cmsBtnDanger}
                onClick={() => void confirmDeleteHistory()}
                disabled={deleteHistoryBusy || !deleteHistoryPassword.trim()}
              >
                {deleteHistoryBusy ? "Deleting…" : "Delete permanently"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function HomeForm({
  draft,
  setDraft,
  inputClass,
  labelClass,
  showHomepagePricing,
}: {
  draft: HomeDraft;
  setDraft: React.Dispatch<React.SetStateAction<HomeDraft>>;
  inputClass: string;
  labelClass: string;
  showHomepagePricing?: boolean;
}) {
  const set = (patch: Partial<HomeDraft>) =>
    setDraft((d) => ({ ...d, ...patch }));
  const setHomepagePricingDraft: React.Dispatch<
    React.SetStateAction<PricingDraft>
  > = (update) => {
    setDraft((d) => ({
      ...d,
      pricing:
        typeof update === "function"
          ? update(d.pricing)
          : update,
    }));
  };

  return (
    <div className="space-y-6">
      <CmsCollapsibleSection
        title="Hero (top of page)"
        description="The first thing visitors read."
        defaultOpen
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className={labelClass}>Top pill badge text</label>
            <input
              className={inputClass}
              value={draft.heroBadgeText}
              onChange={(e) => set({ heroBadgeText: e.target.value })}
              placeholder="Best Pine Script Generator for 2026"
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>Headline - first line</label>
            <input
              className={inputClass}
              value={draft.heroTitleLine1}
              onChange={(e) => set({ heroTitleLine1: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>
              Headline - second line (highlighted on the site)
            </label>
            <input
              className={inputClass}
              value={draft.heroTitleLine2}
              onChange={(e) => set({ heroTitleLine2: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>Supporting paragraph</label>
            <textarea
              className={`${inputClass} min-h-[100px] resize-y`}
              value={draft.heroDescription}
              onChange={(e) => set({ heroDescription: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Main button text</label>
            <input
              className={inputClass}
              value={draft.primaryCtaLabel}
              onChange={(e) => set({ primaryCtaLabel: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Label under CTA</label>
            <input
              className={inputClass}
              value={draft.heroLabel}
              onChange={(e) => set({ heroLabel: e.target.value })}
              placeholder="Built for traders. Backed by results."
            />
          </div>
        </div>
      </CmsCollapsibleSection>

      <CmsCollapsibleSection
        title="Trust numbers (stats row)"
        description="Numbers and small labels under them."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {(
            [
              ["statsUsersValue", "Users - number"],
              ["statsUsersLabel", "Users - label"],
              ["statsStrategiesValue", "Strategies - number"],
              ["statsStrategiesLabel", "Strategies - label"],
              ["statsSuccessRateValue", "Success rate - number"],
              ["statsSuccessRateLabel", "Success rate - label"],
              ["statsSupportValue", "Support - text"],
              ["statsSupportLabel", "Support - label"],
            ] as const
          ).map(([key, lab]) => (
            <div key={key}>
              <label className={labelClass}>{lab}</label>
              <input
                className={inputClass}
                value={draft[key]}
                onChange={(e) =>
                  set({ [key]: e.target.value } as Partial<HomeDraft>)
                }
              />
            </div>
          ))}
        </div>
      </CmsCollapsibleSection>

      <CmsCollapsibleSection
        title="Feature highlights"
        description="Section headline plus each feature block title, short description, and bullet lines."
        actions={
          <button
            type="button"
            className={`text-sm font-medium ${cmsLinkClass}`}
            onClick={() =>
              setDraft((d) => ({
                ...d,
                features: [
                  ...d.features,
                  { title: "", description: "", bulletsText: "" },
                ],
              }))
            }
          >
            + Add block
          </button>
        }
      >
        <div className="mb-6 grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Section headline line 1</label>
            <input
              className={inputClass}
              value={draft.keyFeaturesTitle}
              onChange={(e) => set({ keyFeaturesTitle: e.target.value })}
              placeholder="Key Features of PineGen AI for"
            />
          </div>
          <div>
            <label className={labelClass}>Section headline highlight</label>
            <input
              className={inputClass}
              value={draft.keyFeaturesTitleHighlight}
              onChange={(e) =>
                set({ keyFeaturesTitleHighlight: e.target.value })
              }
              placeholder="Pine Script"
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>Section description</label>
            <textarea
              className={`${inputClass} min-h-[80px]`}
              value={draft.keyFeaturesDescription}
              onChange={(e) =>
                set({ keyFeaturesDescription: e.target.value })
              }
              placeholder="Everything you need to generate, fix and backtest Pine Script strategies smarter"
            />
          </div>
        </div>
        <div className="space-y-4">
          {draft.features.map((row, i) => (
            <div
              key={i}
              className={cmsNestedPanelClass}
            >
              <div className="mb-2 flex justify-end">
                <button
                  type="button"
                  className={cmsRemoveLinkClass}
                  onClick={() =>
                    setDraft((d) => ({
                      ...d,
                      features: d.features.filter((_, j) => j !== i),
                    }))
                  }
                >
                  Remove
                </button>
              </div>
              <label className={labelClass}>Title</label>
              <input
                className={inputClass}
                value={row.title}
                onChange={(e) => {
                  const next = [...draft.features];
                  next[i] = { ...row, title: e.target.value };
                  set({ features: next });
                }}
              />
              <label className={`${labelClass} mt-3`}>Description</label>
              <textarea
                className={`${inputClass} min-h-[72px]`}
                value={row.description}
                onChange={(e) => {
                  const next = [...draft.features];
                  next[i] = { ...row, description: e.target.value };
                  set({ features: next });
                }}
              />
              <label className={`${labelClass} mt-3`}>
                Bullet lines (one per line)
              </label>
              <textarea
                className={`${inputClass} min-h-[88px] font-mono text-xs`}
                value={row.bulletsText}
                onChange={(e) => {
                  const next = [...draft.features];
                  next[i] = { ...row, bulletsText: e.target.value };
                  set({ features: next });
                }}
              />
            </div>
          ))}
        </div>
      </CmsCollapsibleSection>

      <CmsCollapsibleSection
        title="Three simple steps section (homepage)"
        description="Headline, subheading, and three step cards. Step images stay fixed on the site; leave fields blank to use default translations."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Headline line 1</label>
            <input
              className={inputClass}
              value={draft.tradingStrategyTitlePart1}
              onChange={(e) =>
                set({ tradingStrategyTitlePart1: e.target.value })
              }
              placeholder="How to write a Pine Script strategy"
            />
          </div>
          <div>
            <label className={labelClass}>Headline line 2 (purple)</label>
            <input
              className={inputClass}
              value={draft.tradingStrategyTitlePart2}
              onChange={(e) =>
                set({ tradingStrategyTitlePart2: e.target.value })
              }
              placeholder="in Three Simple Steps"
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>Subheading</label>
            <input
              className={inputClass}
              value={draft.tradingStrategySubtitle}
              onChange={(e) => set({ tradingStrategySubtitle: e.target.value })}
              placeholder="No code. No setup. PineGen AI generates the Pine Script"
            />
          </div>
        </div>
        <div className="mt-6 space-y-4">
          {draft.tradingStrategySteps.map((row, i) => (
            <div key={i} className={cmsNestedPanelClass}>
              <p className={`mb-3 ${cmsTextMutedXs}`}>
                {TRADING_STRATEGY_STEP_LABELS[i] ?? `Step ${i + 1}`}
              </p>
              <label className={labelClass}>Title</label>
              <input
                className={inputClass}
                value={row.title}
                onChange={(e) => {
                  const next = [...draft.tradingStrategySteps];
                  next[i] = { ...row, title: e.target.value };
                  set({ tradingStrategySteps: next });
                }}
              />
              <label className={`${labelClass} mt-2`}>Description</label>
              <textarea
                className={`${inputClass} min-h-[72px]`}
                value={row.description}
                onChange={(e) => {
                  const next = [...draft.tradingStrategySteps];
                  next[i] = { ...row, description: e.target.value };
                  set({ tradingStrategySteps: next });
                }}
              />
            </div>
          ))}
        </div>
      </CmsCollapsibleSection>

      <CmsCollapsibleSection
        title="Why choose section (homepage)"
        description="Two-line headline and six icon cards. Icons stay fixed on the site; leave fields blank to use default translations."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Headline line 1 (purple)</label>
            <input
              className={inputClass}
              value={draft.whyChooseTitlePart1}
              onChange={(e) => set({ whyChooseTitlePart1: e.target.value })}
              placeholder="Why Choose PineGen AI"
            />
          </div>
          <div>
            <label className={labelClass}>Headline line 2</label>
            <input
              className={inputClass}
              value={draft.whyChooseTitlePart2}
              onChange={(e) => set({ whyChooseTitlePart2: e.target.value })}
              placeholder="for Pine Script Automation"
            />
          </div>
        </div>
        <div className="mt-6 space-y-4">
          {draft.whyChooseItems.map((row, i) => (
            <div key={i} className={cmsNestedPanelClass}>
              <p className={`mb-3 ${cmsTextMutedXs}`}>
                {WHY_CHOOSE_CARD_LABELS[i] ?? `Card ${i + 1}`}
              </p>
              <label className={labelClass}>Title</label>
              <input
                className={inputClass}
                value={row.title}
                onChange={(e) => {
                  const next = [...draft.whyChooseItems];
                  next[i] = { ...row, title: e.target.value };
                  set({ whyChooseItems: next });
                }}
              />
              <label className={`${labelClass} mt-2`}>Description</label>
              <textarea
                className={`${inputClass} min-h-[72px]`}
                value={row.description}
                onChange={(e) => {
                  const next = [...draft.whyChooseItems];
                  next[i] = { ...row, description: e.target.value };
                  set({ whyChooseItems: next });
                }}
              />
            </div>
          ))}
        </div>
      </CmsCollapsibleSection>

      <CmsCollapsibleSection
        title="Questions & answers"
        actions={
          <button
            type="button"
            className={`text-sm font-medium ${cmsLinkClass}`}
            onClick={() =>
              setDraft((d) => ({
                ...d,
                faqs: [...d.faqs, { question: "", answer: "" }],
              }))
            }
          >
            + Add question
          </button>
        }
      >
        <div className="space-y-4">
          {draft.faqs.map((row, i) => (
            <div key={i} className={cmsNestedPanelClass}>
              <div className="mb-2 flex justify-end">
                <button
                  type="button"
                  className={cmsRemoveLinkClass}
                  onClick={() =>
                    setDraft((d) => ({
                      ...d,
                      faqs: d.faqs.filter((_, j) => j !== i),
                    }))
                  }
                >
                  Remove
                </button>
              </div>
              <label className={labelClass}>Question</label>
              <input
                className={inputClass}
                value={row.question}
                onChange={(e) => {
                  const next = [...draft.faqs];
                  next[i] = { ...row, question: e.target.value };
                  set({ faqs: next });
                }}
              />
              <label className={`${labelClass} mt-2`}>Answer</label>
              <textarea
                className={`${inputClass} min-h-[100px]`}
                value={row.answer}
                onChange={(e) => {
                  const next = [...draft.faqs];
                  next[i] = { ...row, answer: e.target.value };
                  set({ faqs: next });
                }}
              />
            </div>
          ))}
        </div>
      </CmsCollapsibleSection>

      {showHomepagePricing ? (
        <CmsCollapsibleSection
          title="Pricing section plan boxes (GCC homepage)"
          description="GCC has no separate pricing page. These plan box fields are saved with the homepage and appear in the pricing section on /pine-scripts-ai-ar."
        >
          <div className="space-y-4">
            <PricingPlanBoxesForm
              draft={draft.pricing}
              setDraft={setHomepagePricingDraft}
              inputClass={inputClass}
              labelClass={labelClass}
            />
          </div>
        </CmsCollapsibleSection>
      ) : null}

      <CmsCollapsibleSection
        title="Start building banner (homepage)"
        description="Gradient card with headline, subtext, and Get Started button. Leave blank to use default translations."
      >
        <div className="grid gap-4">
          <div>
            <label className={labelClass}>Title</label>
            <input
              className={inputClass}
              value={draft.startBuildingSectionTitle}
              onChange={(e) =>
                set({ startBuildingSectionTitle: e.target.value })
              }
              placeholder="Start Building TradingView Strategies with PineGen AI Today"
            />
          </div>
          <div>
            <label className={labelClass}>Description</label>
            <textarea
              className={`${inputClass} min-h-[100px] resize-y`}
              value={draft.startBuildingSectionDescription}
              onChange={(e) =>
                set({ startBuildingSectionDescription: e.target.value })
              }
              placeholder="Turn trading ideas into validated Pine Script Code"
            />
          </div>
          <div>
            <label className={labelClass}>Button text</label>
            <input
              className={inputClass}
              value={draft.startBuildingSectionCtaText}
              onChange={(e) =>
                set({ startBuildingSectionCtaText: e.target.value })
              }
              placeholder="Get Started"
            />
          </div>
        </div>
      </CmsCollapsibleSection>

      <CmsCollapsibleSection
        title="Contact us banner (homepage)"
        description="Purple section above the footer with title, description, and button. Leave blank to use default translations."
      >
        <div className="grid gap-4">
          <div>
            <label className={labelClass}>Title</label>
            <input
              className={inputClass}
              value={draft.contactSectionTitle}
              onChange={(e) => set({ contactSectionTitle: e.target.value })}
              placeholder="Your success with PineGen AI matters !"
            />
          </div>
          <div>
            <label className={labelClass}>Description</label>
            <textarea
              className={`${inputClass} min-h-[100px] resize-y`}
              value={draft.contactSectionDescription}
              onChange={(e) =>
                set({ contactSectionDescription: e.target.value })
              }
              placeholder="Whether you have questions about PineGen AI..."
            />
          </div>
          <div>
            <label className={labelClass}>Button text</label>
            <input
              className={inputClass}
              value={draft.contactSectionCtaText}
              onChange={(e) => set({ contactSectionCtaText: e.target.value })}
              placeholder="Contact Us"
            />
          </div>
        </div>
      </CmsCollapsibleSection>

      <CmsCollapsibleSection
        title="Product overview quote (homepage)"
        description="Quote section with attribution and case-study button above the FAQ."
      >
        <div className="grid gap-4">
          <div>
            <label className={labelClass}>Quote text</label>
            <textarea
              className={`${inputClass} min-h-[120px] resize-y`}
              value={draft.productOverviewTitle}
              onChange={(e) => set({ productOverviewTitle: e.target.value })}
              placeholder="PineGen AI is a Pine Script Code Generator built even for traders..."
            />
          </div>
          <div>
            <label className={labelClass}>Attribution</label>
            <input
              className={inputClass}
              value={draft.productOverviewSubtitle}
              onChange={(e) =>
                set({ productOverviewSubtitle: e.target.value })
              }
              placeholder="Team PineGen AI"
            />
          </div>
          <div>
            <label className={labelClass}>Button text</label>
            <input
              className={inputClass}
              value={draft.productOverviewCtaText}
              onChange={(e) => set({ productOverviewCtaText: e.target.value })}
              placeholder="View Case Study"
            />
          </div>
        </div>
      </CmsCollapsibleSection>

      <CmsCollapsibleSection
        title="Google search snippet"
        description="Title and short description in search results."
      >
        <label className={labelClass}>Page title</label>
        <input
          className={inputClass}
          value={draft.metaTitle}
          onChange={(e) => set({ metaTitle: e.target.value })}
        />
        <label className={`${labelClass} mt-3`}>Short description</label>
        <textarea
          className={`${inputClass} min-h-[80px]`}
          value={draft.metaDescription}
          onChange={(e) => set({ metaDescription: e.target.value })}
        />
      </CmsCollapsibleSection>
    </div>
  );
}

function PricingPlanBoxesForm({
  draft,
  setDraft,
  inputClass,
  labelClass,
}: {
  draft: PricingDraft;
  setDraft: React.Dispatch<React.SetStateAction<PricingDraft>>;
  inputClass: string;
  labelClass: string;
}) {
  const planTitle: Record<PlanId, string> = {
    hobby: "Basic",
    pro: "Pro",
    business: "Business",
    enterprise: "Enterprise",
  };

  const setPlan = (id: PlanId, patch: Partial<PlanDraft>) => {
    setDraft((d) => ({
      ...d,
      plans: { ...d.plans, [id]: { ...d.plans[id], ...patch } },
    }));
  };

  return (
    <>
      {(["hobby", "pro", "business", "enterprise"] as PlanId[]).map((id) => (
        <CmsCollapsibleSection
          key={id}
          title={`${planTitle[id]} plan box`}
          description="Leave fields empty to keep the website's automatic translation for that part."
        >
          <label className={labelClass}>Public name on the card</label>
          <input
            className={inputClass}
            value={draft.plans[id].displayName}
            onChange={(e) => setPlan(id, { displayName: e.target.value })}
          />
          <label className={`${labelClass} mt-3`}>
            Purple tagline (single line under plan name)
          </label>
          <input
            className={inputClass}
            value={draft.plans[id].subtitleLabel}
            onChange={(e) => setPlan(id, { subtitleLabel: e.target.value })}
            placeholder="e.g. For Beginners"
          />
          <label className={`${labelClass} mt-3`}>
            Description under price
          </label>
          <textarea
            className={`${inputClass} min-h-[80px]`}
            value={draft.plans[id].descriptionLabel}
            onChange={(e) => setPlan(id, { descriptionLabel: e.target.value })}
            placeholder="e.g. For users getting started with AI Pine Script generation."
          />
          <label className={`${labelClass} mt-3`}>
            Benefits (one per line)
          </label>
          <textarea
            className={`${inputClass} min-h-[120px] font-mono text-xs`}
            value={draft.plans[id].featureLinesText}
            onChange={(e) => setPlan(id, { featureLinesText: e.target.value })}
            placeholder={"e.g.\n50 credits / month\n5 chat threads"}
          />
        </CmsCollapsibleSection>
      ))}
    </>
  );
}

function PricingComparisonRowsForm({
  draft,
  setDraft,
  inputClass,
  labelClass,
}: {
  draft: PricingDraft;
  setDraft: React.Dispatch<React.SetStateAction<PricingDraft>>;
  inputClass: string;
  labelClass: string;
}) {
  const rows = draft.comparisonRows;

  const updateRow = (
    index: number,
    patch: Partial<PricingComparisonRowDraft>,
  ) => {
    setDraft((d) => {
      const next = [...d.comparisonRows];
      next[index] = { ...next[index], ...patch };
      return { ...d, comparisonRows: next };
    });
  };

  const removeRow = (index: number) => {
    setDraft((d) => ({
      ...d,
      comparisonRows: d.comparisonRows.filter((_, i) => i !== index),
    }));
  };

  const moveRow = (index: number, dir: "up" | "down") => {
    const target = dir === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= rows.length) return;
    setDraft((d) => {
      const next = [...d.comparisonRows];
      const tmp = next[index];
      next[index] = next[target];
      next[target] = tmp;
      return { ...d, comparisonRows: next };
    });
  };

  const addFeatureRow = () => {
    setDraft((d) => ({
      ...d,
      comparisonRows: [
        ...d.comparisonRows,
        {
          label: "",
          hobby: "",
          pro: "",
          business: "",
          enterprise: "",
          sectionHeader: false,
          comingSoon: false,
        },
      ],
    }));
  };

  const addSectionHeader = () => {
    setDraft((d) => ({
      ...d,
      comparisonRows: [
        ...d.comparisonRows,
        {
          label: "",
          hobby: "",
          pro: "",
          business: "",
          enterprise: "",
          sectionHeader: true,
          comingSoon: false,
        },
      ],
    }));
  };

  const resetToDefaults = () => {
    if (
      window.confirm(
        "Reset comparison rows to the default PineGen AI comparison table? Any unsaved edits will be replaced.",
      )
    ) {
      const defs = getDefaultPricingComparisonRows();
      setDraft((d) => ({
        ...d,
        comparisonRows: defs.map((r) => ({
          label: r.label,
          hobby: (r.hobby !== undefined ? r.hobby : r.values?.[0]) ?? "",
          pro: (r.pro !== undefined ? r.pro : r.values?.[1]) ?? "",
          business:
            (r.business !== undefined ? r.business : r.values?.[2]) ?? "",
          enterprise:
            (r.enterprise !== undefined ? r.enterprise : r.values?.[3]) ?? "",
          sectionHeader: Boolean(r.sectionHeader),
          comingSoon: Boolean(r.comingSoon),
        })),
      }));
    }
  };

  return (
    <CmsCollapsibleSection
      title={`Plan comparison table (${rows.length} items)`}
      description="Customize the comparison table features, section categories, plan allowances, and coming-soon indicators."
      defaultOpen
      actions={
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            className={`text-sm font-medium ${cmsLinkClass}`}
            onClick={addFeatureRow}
          >
            + Add feature
          </button>
          <button
            type="button"
            className={`text-sm font-medium ${cmsLinkClass}`}
            onClick={addSectionHeader}
          >
            + Add section header
          </button>
          <button
            type="button"
            className="text-xs text-stone-400 hover:text-white underline transition-colors"
            onClick={resetToDefaults}
          >
            Reset defaults
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {rows.length === 0 && (
          <div className="rounded-lg border border-dashed border-stone-700 p-6 text-center text-sm text-stone-400">
            <p>No comparison items yet.</p>
            <div className="mt-3 flex justify-center gap-4">
              <button
                type="button"
                className={`font-medium ${cmsLinkClass}`}
                onClick={addFeatureRow}
              >
                + Add first feature
              </button>
              <button
                type="button"
                className={`font-medium ${cmsLinkClass}`}
                onClick={resetToDefaults}
              >
                Load default table
              </button>
            </div>
          </div>
        )}

        {rows.map((row, i) => (
          <div
            key={i}
            className={`${cmsNestedPanelClass} ${
              row.sectionHeader
                ? "border-l-4 border-l-indigo-500 bg-indigo-950/20"
                : ""
            }`}
          >
            <div className="mb-3 flex items-center justify-between gap-2 border-b border-white/5 pb-2">
              <div className="flex items-center gap-2">
                <span className="text-xs text-stone-400 font-mono">#{i + 1}</span>
                {row.sectionHeader ? (
                  <span className="rounded bg-indigo-500/20 px-2 py-0.5 text-[11px] font-semibold text-indigo-300 border border-indigo-500/30">
                    Section Header
                  </span>
                ) : (
                  <span className="rounded bg-white/5 px-2 py-0.5 text-[11px] text-stone-300">
                    Feature Row
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  title="Move row up"
                  disabled={i === 0}
                  className="rounded px-1.5 py-0.5 text-xs text-stone-400 hover:text-white disabled:opacity-30 disabled:hover:text-stone-400"
                  onClick={() => moveRow(i, "up")}
                >
                  ↑
                </button>
                <button
                  type="button"
                  title="Move row down"
                  disabled={i === rows.length - 1}
                  className="rounded px-1.5 py-0.5 text-xs text-stone-400 hover:text-white disabled:opacity-30 disabled:hover:text-stone-400"
                  onClick={() => moveRow(i, "down")}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className={cmsRemoveLinkClass}
                  onClick={() => removeRow(i)}
                >
                  Remove
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-3">
              <div>
                <label className={labelClass}>
                  {row.sectionHeader ? "Section header title" : "Feature name"}
                </label>
                <input
                  className={inputClass}
                  value={row.label}
                  onChange={(e) => updateRow(i, { label: e.target.value })}
                  placeholder={
                    row.sectionHeader
                      ? "e.g. Usage & Access"
                      : "e.g. Credits / Month"
                  }
                />
              </div>

              <div className="flex flex-col justify-end gap-2 pt-1">
                <label className="inline-flex items-center gap-2 text-xs text-stone-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={row.sectionHeader}
                    onChange={(e) =>
                      updateRow(i, { sectionHeader: e.target.checked })
                    }
                    className="rounded border-stone-600 bg-stone-900 text-indigo-500 focus:ring-indigo-400"
                  />
                  <span>Treat as section header (groups following rows)</span>
                </label>
              </div>
            </div>

            {!row.sectionHeader && (
              <div>
                <label className={`${labelClass} mb-1 block`}>
                  Plan values &amp; availability
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <span className="block text-[11px] text-stone-400 mb-1 font-medium">
                      Basic (Hobby)
                    </span>
                    <input
                      className={inputClass}
                      value={row.hobby}
                      onChange={(e) => updateRow(i, { hobby: e.target.value })}
                      placeholder="e.g. 5, y, n, Limited"
                    />
                  </div>
                  <div>
                    <span className="block text-[11px] text-stone-400 mb-1 font-medium">
                      Pro
                    </span>
                    <input
                      className={inputClass}
                      value={row.pro}
                      onChange={(e) => updateRow(i, { pro: e.target.value })}
                      placeholder="e.g. 50, y, Unlimited"
                    />
                  </div>
                  <div>
                    <span className="block text-[11px] text-stone-400 mb-1 font-medium">
                      Business
                    </span>
                    <input
                      className={inputClass}
                      value={row.business}
                      onChange={(e) =>
                        updateRow(i, { business: e.target.value })
                      }
                      placeholder="e.g. 200, y, Unlimited"
                    />
                  </div>
                  <div>
                    <span className="block text-[11px] text-stone-400 mb-1 font-medium">
                      Enterprise
                    </span>
                    <input
                      className={inputClass}
                      value={row.enterprise}
                      onChange={(e) =>
                        updateRow(i, { enterprise: e.target.value })
                      }
                      placeholder="e.g. 2500, y, Unlimited"
                    />
                  </div>
                </div>
                <p className="text-[11px] text-stone-400 mt-2">
                  Tip: Use <code className="text-stone-300">y</code> for checkmark,{" "}
                  <code className="text-stone-300">n</code> or{" "}
                  <code className="text-stone-300">–</code> for dash, or enter numbers and text (e.g.{" "}
                  <code className="text-stone-300">Limited</code>,{" "}
                  <code className="text-stone-300">Unlimited</code>).
                </p>
              </div>
            )}
          </div>
        ))}
      </div>
    </CmsCollapsibleSection>
  );
}

function PricingForm({
  draft,
  setDraft,
  inputClass,
  labelClass,
}: {
  draft: PricingDraft;
  setDraft: React.Dispatch<React.SetStateAction<PricingDraft>>;
  inputClass: string;
  labelClass: string;
}) {
  return (
    <div className="space-y-6">
      <CmsCollapsibleSection title="Google search snippet" defaultOpen>
        <label className={labelClass}>Page title</label>
        <input
          className={inputClass}
          value={draft.metaTitle}
          onChange={(e) =>
            setDraft((d) => ({ ...d, metaTitle: e.target.value }))
          }
        />
        <label className={`${labelClass} mt-3`}>Short description</label>
        <textarea
          className={`${inputClass} min-h-[80px]`}
          value={draft.metaDescription}
          onChange={(e) =>
            setDraft((d) => ({ ...d, metaDescription: e.target.value }))
          }
        />
      </CmsCollapsibleSection>

      <CmsCollapsibleSection
        title="Pricing page header"
        description="The short description below the Pricing & Plans heading."
        defaultOpen
      >
        <label className={labelClass}>Header title</label>
        <input
          className={inputClass}
          value={draft.pricingSectionTitle}
          onChange={(e) =>
            setDraft((d) => ({
              ...d,
              pricingSectionTitle: e.target.value,
            }))
          }
          placeholder="Pricing & Plans"
        />
        <label className={labelClass}>Header description</label>
        <textarea
          className={`${inputClass} min-h-[90px]`}
          value={draft.pricingSectionDescription}
          onChange={(e) =>
            setDraft((d) => ({
              ...d,
              pricingSectionDescription: e.target.value,
            }))
          }
          placeholder="Start with the plan that matches your TradingView strategy building needs."
        />
      </CmsCollapsibleSection>

      <PricingPlanBoxesForm
        draft={draft}
        setDraft={setDraft}
        inputClass={inputClass}
        labelClass={labelClass}
      />

      <CmsCollapsibleSection
        title="Comparison table header"
        description="The heading, intro text, and first section label above the pricing comparison table."
      >
        <label className={labelClass}>Comparison title</label>
        <input
          className={inputClass}
          value={draft.pricingComparisonTitle}
          onChange={(e) =>
            setDraft((d) => ({
              ...d,
              pricingComparisonTitle: e.target.value,
            }))
          }
          placeholder="Compare Pricing Plans & Features"
        />
        <label className={`${labelClass} mt-3`}>Comparison subtitle</label>
        <textarea
          className={`${inputClass} min-h-[80px]`}
          value={draft.pricingComparisonSubtitle}
          onChange={(e) =>
            setDraft((d) => ({
              ...d,
              pricingComparisonSubtitle: e.target.value,
            }))
          }
          placeholder="See what's included in each PineGen AI pricing plan"
        />
        <label className={`${labelClass} mt-3`}>
          Usage/access section label
        </label>
        <input
          className={inputClass}
          value={draft.pricingComparisonUsageAccessLabel}
          onChange={(e) =>
            setDraft((d) => ({
              ...d,
              pricingComparisonUsageAccessLabel: e.target.value,
            }))
          }
          placeholder="Usage & Access"
        />
      </CmsCollapsibleSection>

      <PricingComparisonRowsForm
        draft={draft}
        setDraft={setDraft}
        inputClass={inputClass}
        labelClass={labelClass}
      />

      <CmsCollapsibleSection
        title="Pricing help questions"
        actions={
          <button
            type="button"
            className={`text-sm font-medium ${cmsLinkClass}`}
            onClick={() =>
              setDraft((d) => ({
                ...d,
                pricingFaqs: [...d.pricingFaqs, { question: "", answer: "" }],
              }))
            }
          >
            + Add question
          </button>
        }
      >
        <div className="space-y-4">
          {draft.pricingFaqs.map((row, i) => (
            <div key={i} className={cmsNestedPanelClass}>
              <div className="mb-2 flex justify-end">
                <button
                  type="button"
                  className={cmsRemoveLinkClass}
                  onClick={() =>
                    setDraft((d) => ({
                      ...d,
                      pricingFaqs: d.pricingFaqs.filter((_, j) => j !== i),
                    }))
                  }
                >
                  Remove
                </button>
              </div>
              <label className={labelClass}>Question</label>
              <input
                className={inputClass}
                value={row.question}
                onChange={(e) => {
                  const next = [...draft.pricingFaqs];
                  next[i] = { ...row, question: e.target.value };
                  setDraft((d) => ({ ...d, pricingFaqs: next }));
                }}
              />
              <label className={`${labelClass} mt-2`}>Answer</label>
              <textarea
                className={`${inputClass} min-h-[100px]`}
                value={row.answer}
                onChange={(e) => {
                  const next = [...draft.pricingFaqs];
                  next[i] = { ...row, answer: e.target.value };
                  setDraft((d) => ({ ...d, pricingFaqs: next }));
                }}
              />
            </div>
          ))}
        </div>
      </CmsCollapsibleSection>

      <CmsCollapsibleSection
        title="Start building CTA banner"
        description="The banner below the pricing FAQ and comparison table."
        defaultOpen
      >
        <label className={labelClass}>Banner title</label>
        <input
          className={inputClass}
          value={draft.startBuildingSectionTitle}
          onChange={(e) =>
            setDraft((d) => ({
              ...d,
              startBuildingSectionTitle: e.target.value,
            }))
          }
          placeholder="Start Building Your Strategy Today"
        />
        <label className={`${labelClass} mt-3`}>Banner description</label>
        <textarea
          className={`${inputClass} min-h-[90px]`}
          value={draft.startBuildingSectionDescription}
          onChange={(e) =>
            setDraft((d) => ({
              ...d,
              startBuildingSectionDescription: e.target.value,
            }))
          }
          placeholder="Convert complex natural language prompts into Error-free code. No coding. No confusion."
        />
        <label className={`${labelClass} mt-3`}>Button text</label>
        <input
          className={inputClass}
          value={draft.startBuildingSectionCtaText}
          onChange={(e) =>
            setDraft((d) => ({
              ...d,
              startBuildingSectionCtaText: e.target.value,
            }))
          }
          placeholder="Get Started"
        />
      </CmsCollapsibleSection>
    </div>
  );
}
