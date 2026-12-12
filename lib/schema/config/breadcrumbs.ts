/**
 * Localized breadcrumb labels for non-English geo regions (`/tr`, `/sa`, `/fr`, `/ar`)
 * when the page renders in that language (spec: v8 · Q5 · S22).
 *
 * Reads from the full translation catalogs `messages/en.json`, `messages/fr.json`, and
 * `messages/ar.json`. Turkish breadcrumb labels live inline here because no full
 * `messages/tr.json` catalog exists (avoiding a partial file in `messages/` that other
 * loaders could mistake for a complete translation catalog).
 */
import type { RegionCode } from "@/config/regions";
import arMessages from "@/messages/ar.json";
import enMessages from "@/messages/en.json";
import frMessages from "@/messages/fr.json";

export interface BreadcrumbLabels {
  readonly home: string;
  readonly pricing: string;
  readonly features: string;
  readonly faq: string;
  readonly contactUs: string;
  readonly userManual: string;
}

type MessageCatalog = {
  readonly Footer?: {
    readonly home?: string;
    readonly pricing?: string;
    readonly faq?: string;
    readonly contactUs?: string;
    readonly manual?: string;
  };
  readonly Header?: {
    readonly features?: string;
    readonly pricing?: string;
    readonly faq?: string;
    readonly contactUs?: string;
    readonly manual?: string;
  };
  readonly Features?: {
    readonly badge?: string;
  };
};

const LOCALIZED_BREADCRUMB_REGIONS = new Set<RegionCode>([
  "tr",
  "sa",
  "fr",
  "ar",
]);

function labelsFromCatalog(
  catalog: MessageCatalog,
  fallback: MessageCatalog = enMessages,
): BreadcrumbLabels {
  return {
    home: catalog.Footer?.home?.trim() || fallback.Footer?.home || "Home",
    pricing:
      catalog.Footer?.pricing?.trim() ||
      catalog.Header?.pricing?.trim() ||
      fallback.Footer?.pricing ||
      "Pricing",
    features:
      catalog.Header?.features?.trim() ||
      catalog.Features?.badge?.trim() ||
      fallback.Header?.features ||
      "Features",
    faq:
      catalog.Footer?.faq?.trim() ||
      catalog.Header?.faq?.trim() ||
      fallback.Footer?.faq ||
      "FAQ",
    contactUs:
      catalog.Footer?.contactUs?.trim() ||
      catalog.Header?.contactUs?.trim() ||
      fallback.Footer?.contactUs ||
      "Contact Us",
    userManual:
      catalog.Footer?.manual?.trim() ||
      catalog.Header?.manual?.trim() ||
      fallback.Footer?.manual ||
      "User Manual",
  };
}

const EN_LABELS: BreadcrumbLabels = {
  ...labelsFromCatalog(enMessages),
  contactUs: "Contact us",
};
const FR_LABELS: BreadcrumbLabels = labelsFromCatalog(frMessages, enMessages);
const AR_LABELS: BreadcrumbLabels = labelsFromCatalog(arMessages, enMessages);
const TR_LABELS: BreadcrumbLabels = {
  home: "Ana Sayfa",
  pricing: "Fiyatlandırma",
  features: "Özellikler",
  faq: "SSS",
  contactUs: "İletişim",
  userManual: "Kullanım Kılavuzu",
};

/**
 * Resolve breadcrumb labels for `(region, inLanguage)` on `/tr` (Turkish labels),
 * `/sa` (`messages/ar.json`), `/fr` (`messages/fr.json`), and `/ar` (`messages/ar.json`),
 * falling back to `messages/en.json` when the content language is English (e.g. English
 * manuals on `/tr/user-manual` and `/sa/user-manual`).
 */
export function resolveBreadcrumbLabels(
  region: RegionCode,
  inLanguage?: string,
): BreadcrumbLabels {
  if (!LOCALIZED_BREADCRUMB_REGIONS.has(region)) {
    return EN_LABELS;
  }

  const langBase = (inLanguage ?? "")
    .trim()
    .toLowerCase()
    .split("-")[0];

  if (langBase === "fr" || (!langBase && region === "fr")) {
    return FR_LABELS;
  }
  if (langBase === "ar" || (!langBase && (region === "ar" || region === "sa"))) {
    return AR_LABELS;
  }
  if (langBase === "tr" || (!langBase && region === "tr")) {
    return TR_LABELS;
  }

  return EN_LABELS;
}
