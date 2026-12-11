/**
 * FaqService: resolves each FAQ set once, converts answers to plain text via `toPlainText` (S25) and
 * questions via `toPlainQuestionText` (keeps a typed leading "1. ", like the visible question),
 * applies the FAQ hub initial-category rule (S1), and determines FAQ ownership (D3).
 * spec: A6.5 FaqService · A6.7 · D3 · S1 · S13 · S23 · S25
 */
import type { RegionCode } from "@/config/regions";
import type { CmsPayloadWithMeta } from "@/lib/cms/cms-loader-meta";
import { getContactCmsWithMeta } from "@/lib/cms/load-contact";
import { getHomeCmsWithMeta } from "@/lib/cms/load-home";
import { getPricingCmsWithMeta } from "@/lib/cms/load-pricing";
import { cmsArrayFromKeyedMap } from "@/lib/cms/normalize-cms-payload";
import type {
  ContactCmsPayload,
  HomeCmsPayload,
  PricingCmsPayload,
} from "@/lib/cms/types";
import { isValidFaqItem } from "@/lib/faq/buildFaqSchema";
import { fetchFaqFromCmsWithMeta } from "@/lib/faq/fetchFaqFromCms";
import { getInitialFaqCategorySlug } from "@/lib/faq/initialFaqCategory";
import {
  getReferralInlineFaqItems,
  resolveHomeInlineFaqItems,
  resolvePricingInlineFaqItems,
} from "@/lib/faq/inlineFaqDefaults";
import type { FAQData } from "@/lib/faq/types";
import { toPlainQuestionText, toPlainText } from "@/lib/schema/core/plainText";
import { requestMemo } from "@/lib/schema/core/requestMemo";
import { sanitizeQuestionIdKey } from "@/lib/schema/ids";
import type {
  FaqSetName,
  IFaqService,
  RawFaqInputItem,
  ResolveFaqParams,
  ResolvedFaq,
  ResolvedFaqItem,
} from "@/lib/schema/services/interfaces";

export interface FaqServiceDeps {
  readonly loadHomeWithMeta?: (
    locale: string,
  ) => Promise<CmsPayloadWithMeta<Partial<HomeCmsPayload> | null>>;
  readonly loadPricingWithMeta?: (
    locale: string,
  ) => Promise<CmsPayloadWithMeta<Partial<PricingCmsPayload> | null>>;
  readonly loadContactWithMeta?: (
    locale: string,
  ) => Promise<CmsPayloadWithMeta<Partial<ContactCmsPayload> | null>>;
  readonly loadHubWithMeta?: (
    locale: string,
  ) => Promise<CmsPayloadWithMeta<FAQData | null>>;
}

function normalizeLocaleForRegion(region: RegionCode | string | undefined): string {
  const trimmed = (region || "global").trim().toLowerCase();
  if (!trimmed || trimmed === "global") return "en";
  return trimmed;
}

/** Matches `FAQPageContent.tsx` initial selected category on load (spec: S1). */
function getInitialSelectedCategorySlug(
  data: FAQData | null | undefined,
): string | undefined {
  return getInitialFaqCategorySlug(data);
}

function normalizePair(item: ResolvedFaqItem): string {
  const q = toPlainText(item.question).toLowerCase();
  const a = toPlainText(item.answer).toLowerCase();
  return `${q}::${a}`;
}

function faqListsMatch(
  left: readonly ResolvedFaqItem[],
  right: readonly ResolvedFaqItem[],
): boolean {
  if (left.length !== right.length) return false;
  return left.every((item, index) => normalizePair(item) === normalizePair(right[index]));
}

export class FaqService implements IFaqService {
  private readonly loadHomeWithMeta: NonNullable<FaqServiceDeps["loadHomeWithMeta"]>;
  private readonly loadPricingWithMeta: NonNullable<FaqServiceDeps["loadPricingWithMeta"]>;
  private readonly loadContactWithMeta: NonNullable<FaqServiceDeps["loadContactWithMeta"]>;
  private readonly loadHubWithMeta: NonNullable<FaqServiceDeps["loadHubWithMeta"]>;
  private readonly resolveSetMemoized: (key: string) => Promise<ResolvedFaq>;

  constructor(deps: FaqServiceDeps = {}) {
    this.loadHomeWithMeta = deps.loadHomeWithMeta ?? getHomeCmsWithMeta;
    this.loadPricingWithMeta = deps.loadPricingWithMeta ?? getPricingCmsWithMeta;
    this.loadContactWithMeta = deps.loadContactWithMeta ?? getContactCmsWithMeta;
    this.loadHubWithMeta = deps.loadHubWithMeta ?? fetchFaqFromCmsWithMeta;
    this.resolveSetMemoized = requestMemo((key: string) => {
      const separator = key.indexOf(":");
      const set = key.slice(0, separator) as FaqSetName;
      const locale = key.slice(separator + 1);
      return this.loadAndResolveSet(set, locale);
    });
  }

  /**
   * Normalize raw FAQ items and strip HTML and Markdown from answers using the Phase 1
   * plain-text helper (`toPlainText` in `lib/faq/buildFaqSchema.ts`; spec: Answer.text · S25).
   * Questions use `toPlainQuestionText`, which keeps a number the writer typed at the start
   * ("1. Is Pine Script AI reliable?"), the same helper the FAQ UIs use, so Question.name equals
   * the visible question (DECISIONS PR-13).
   */
  normalizeItems(
    rawItems:
      | readonly RawFaqInputItem[]
      | Readonly<Record<string, unknown>>
      | null
      | undefined,
  ): readonly ResolvedFaqItem[] {
    const list = cmsArrayFromKeyedMap<RawFaqInputItem>(rawItems);
    const out: ResolvedFaqItem[] = [];

    for (const entry of list) {
      if (!entry || entry.isVisible === false) continue;
      const rawQuestion = String(entry.question ?? entry.Question ?? "").trim();
      const rawAnswer = String(entry.answer ?? entry.Answer ?? "").trim();
      const question = toPlainQuestionText(rawQuestion);
      const plainAnswer = toPlainText(rawAnswer);
      if (!isValidFaqItem({ question, answer: plainAnswer })) continue;

      const id = sanitizeQuestionIdKey(entry.id ?? entry.documentId);
      out.push({
        ...(id ? { id } : {}),
        question,
        answer: plainAnswer,
        ...(rawAnswer !== plainAnswer ? { rawAnswer } : {}),
      });
    }

    return out;
  }

  /**
   * Resolve an FAQ set once for a region and compute `ownsFaq` under the D3 owner rule
   * (spec: A6.5 · D3 · S1 · S13 · S23 · S25).
   */
  async resolve(params: ResolveFaqParams): Promise<ResolvedFaq> {
    const locale = normalizeLocaleForRegion(params.region);
    const isGlobal = locale === "en";

    if (params.set === "referral") {
      const items = this.normalizeItems(
        params.rawItems ?? getReferralInlineFaqItems(),
      );
      return {
        set: "referral",
        items,
        servedLocale: params.servedLocale ?? "en",
        ownsFaq: items.length > 0,
      };
    }

    if (params.set === "post") {
      const items = this.normalizeItems(params.rawItems ?? []);
      return {
        set: "post",
        items,
        servedLocale: params.servedLocale ?? "en",
        ownsFaq: items.length > 0,
      };
    }

    if (params.rawItems !== undefined || params.hubData !== undefined) {
      return this.resolveFromExplicitInput(
        params as ResolveFaqParams & {
          readonly set: Exclude<FaqSetName, "referral" | "post">;
        },
        locale,
        isGlobal,
      );
    }

    return this.resolveSetMemoized(`${params.set}:${locale}`);
  }

  private async resolveFromExplicitInput(
    params: ResolveFaqParams & {
      readonly set: Exclude<FaqSetName, "referral" | "post">;
    },
    locale: string,
    isGlobal: boolean,
  ): Promise<ResolvedFaq> {
    if (params.set === "hub") {
      const hubData = params.hubData ?? null;
      const initialCategorySlug = getInitialSelectedCategorySlug(hubData);
      const rawCategoryItems = initialCategorySlug
        ? (hubData?.faqsByCategory?.[initialCategorySlug] ?? [])
        : [];
      const items = this.normalizeItems(rawCategoryItems);
      const ownsFaq =
        items.length > 0 &&
        (isGlobal || !(await this.matchesGlobalSet("hub", items)));
      return {
        set: "hub",
        items,
        servedLocale: params.servedLocale ?? locale,
        ownsFaq,
        initialCategorySlug,
        hubData,
      };
    }

    const items = this.extractExplicitSetItems(params.set, locale, params.rawItems);
    const ownsFaq =
      items.length > 0 &&
      (isGlobal || !(await this.matchesGlobalSet(params.set, items)));

    return {
      set: params.set,
      items,
      servedLocale: params.servedLocale ?? locale,
      ownsFaq,
    };
  }

  private extractExplicitSetItems(
    set: Exclude<FaqSetName, "hub" | "referral" | "post">,
    locale: string,
    rawItems: ResolveFaqParams["rawItems"],
  ): readonly ResolvedFaqItem[] {
    const rawArray = cmsArrayFromKeyedMap<RawFaqInputItem>(rawItems);
    if (set === "home") {
      const normalized = this.normalizeItems(rawArray);
      const fallback = resolveHomeInlineFaqItems(
        locale,
        normalized.map((i) => ({ question: i.question, answer: i.rawAnswer ?? i.answer })),
      );
      return this.normalizeItems(fallback);
    }
    if (set === "pricing") {
      const normalized = this.normalizeItems(rawArray);
      const fallback = resolvePricingInlineFaqItems(
        normalized.map((i) => ({ question: i.question, answer: i.rawAnswer ?? i.answer })),
      );
      return this.normalizeItems(fallback);
    }
    return this.normalizeItems(rawArray);
  }

  private async loadAndResolveSet(
    set: FaqSetName,
    locale: string,
  ): Promise<ResolvedFaq> {
    const isGlobal = locale === "en";

    if (set === "home") {
      const { payload, meta } = await this.loadHomeWithMeta(locale);
      const cmsFaqs = cmsArrayFromKeyedMap<{ question: string; answer: string }>(
        payload?.faqs,
      );
      const resolved = resolveHomeInlineFaqItems(meta.servedLocale, cmsFaqs);
      const items = this.normalizeItems(resolved);
      const ownsFaq =
        items.length > 0 &&
        (isGlobal || !(await this.matchesGlobalSet("home", items)));
      return { set: "home", items, servedLocale: meta.servedLocale, ownsFaq };
    }

    if (set === "pricing") {
      const { payload, meta } = await this.loadPricingWithMeta(locale);
      const cmsFaqs = cmsArrayFromKeyedMap<{ question: string; answer: string }>(
        payload?.pricingFaqs,
      );
      const resolved = resolvePricingInlineFaqItems(cmsFaqs);
      const items = this.normalizeItems(resolved);
      const ownsFaq =
        items.length > 0 &&
        (isGlobal || !(await this.matchesGlobalSet("pricing", items)));
      return { set: "pricing", items, servedLocale: meta.servedLocale, ownsFaq };
    }

    if (set === "contact") {
      const { payload, meta } = await this.loadContactWithMeta(locale);
      const items = this.normalizeItems(payload?.faqItems ?? []);
      const ownsFaq =
        items.length > 0 &&
        (isGlobal || !(await this.matchesGlobalSet("contact", items)));
      return { set: "contact", items, servedLocale: meta.servedLocale, ownsFaq };
    }

    if (set === "hub") {
      const { payload: hubData, meta } = await this.loadHubWithMeta(locale);
      const initialCategorySlug = getInitialSelectedCategorySlug(hubData);
      const categoryItems = initialCategorySlug
        ? (hubData?.faqsByCategory?.[initialCategorySlug] ?? [])
        : [];
      const items = this.normalizeItems(categoryItems);
      const ownsFaq =
        items.length > 0 &&
        (isGlobal || !(await this.matchesGlobalSet("hub", items)));
      return {
        set: "hub",
        items,
        servedLocale: meta.servedLocale,
        ownsFaq,
        initialCategorySlug,
        hubData,
      };
    }

    if (set === "referral") {
      const items = this.normalizeItems(getReferralInlineFaqItems());
      return { set: "referral", items, servedLocale: "en", ownsFaq: items.length > 0 };
    }

    return { set: "post", items: [], servedLocale: "en", ownsFaq: false };
  }

  private async matchesGlobalSet(
    set: Extract<FaqSetName, "home" | "pricing" | "contact" | "hub">,
    regionalItems: readonly ResolvedFaqItem[],
  ): Promise<boolean> {
    const globalResolved = await this.resolveSetMemoized(`${set}:en`);
    if (globalResolved.items.length === 0) return false;
    return faqListsMatch(regionalItems, globalResolved.items);
  }
}
