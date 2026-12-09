import {
  MESSAGE_SEEDED_LOCALES,
  loadCmsRowWithMeta,
  type CmsPayloadWithMeta,
  type CmsRowLookupDeps,
} from "@/lib/cms/cms-loader-meta";
import { seedContactFromMessages } from "@/lib/cms/seed-from-messages";
import type { ContactCmsPayload } from "./types";

function mergeContactPayload(
  defaults: Partial<ContactCmsPayload>,
  fromDb: Partial<ContactCmsPayload>,
): Partial<ContactCmsPayload> {
  const merged: Partial<ContactCmsPayload> = { ...defaults, ...fromDb };

  if (!merged.heroTitle?.trim() && defaults.heroTitle) {
    merged.heroTitle = defaults.heroTitle;
  }
  if (!merged.heroSubtitle?.trim() && defaults.heroSubtitle) {
    merged.heroSubtitle = defaults.heroSubtitle;
  }
  if (!merged.helpTopicsTitle?.trim() && defaults.helpTopicsTitle) {
    merged.helpTopicsTitle = defaults.helpTopicsTitle;
  }
  if (
    !merged.helpTopicsDescription?.trim() &&
    defaults.helpTopicsDescription
  ) {
    merged.helpTopicsDescription = defaults.helpTopicsDescription;
  }
  if (!merged.helpTopics?.length && defaults.helpTopics?.length) {
    merged.helpTopics = defaults.helpTopics;
  }
  if (!merged.contactOptionsTitle?.trim() && defaults.contactOptionsTitle) {
    merged.contactOptionsTitle = defaults.contactOptionsTitle;
  }
  if (
    !merged.contactOptionsDescription?.trim() &&
    defaults.contactOptionsDescription
  ) {
    merged.contactOptionsDescription = defaults.contactOptionsDescription;
  }
  if (!merged.contactOptions?.length && defaults.contactOptions?.length) {
    merged.contactOptions = defaults.contactOptions;
  }
  if (!merged.messageDetailsTitle?.trim() && defaults.messageDetailsTitle) {
    merged.messageDetailsTitle = defaults.messageDetailsTitle;
  }
  if (!merged.messageDetailsBody?.trim() && defaults.messageDetailsBody) {
    merged.messageDetailsBody = defaults.messageDetailsBody;
  }
  if (
    !merged.messageDetailsListTitle?.trim() &&
    defaults.messageDetailsListTitle
  ) {
    merged.messageDetailsListTitle = defaults.messageDetailsListTitle;
  }
  if (!merged.messageDetailsItems?.length && defaults.messageDetailsItems?.length) {
    merged.messageDetailsItems = defaults.messageDetailsItems;
  }
  if (!merged.feedbackTitle?.trim() && defaults.feedbackTitle) {
    merged.feedbackTitle = defaults.feedbackTitle;
  }
  if (!merged.feedbackBody?.trim() && defaults.feedbackBody) {
    merged.feedbackBody = defaults.feedbackBody;
  }
  if (!merged.beforeContactTitle?.trim() && defaults.beforeContactTitle) {
    merged.beforeContactTitle = defaults.beforeContactTitle;
  }
  if (!merged.beforeContactBody?.trim() && defaults.beforeContactBody) {
    merged.beforeContactBody = defaults.beforeContactBody;
  }
  if (!merged.hereToHelpTitle?.trim() && defaults.hereToHelpTitle) {
    merged.hereToHelpTitle = defaults.hereToHelpTitle;
  }
  if (!merged.hereToHelpBody?.trim() && defaults.hereToHelpBody) {
    merged.hereToHelpBody = defaults.hereToHelpBody;
  }
  if (!merged.faqItems?.length && defaults.faqItems?.length) {
    merged.faqItems = defaults.faqItems;
  }
  if (!merged.faqTitle?.trim() && defaults.faqTitle) {
    merged.faqTitle = defaults.faqTitle;
  }
  if (!merged.stillNeedHelpTitle?.trim() && defaults.stillNeedHelpTitle) {
    merged.stillNeedHelpTitle = defaults.stillNeedHelpTitle;
  }
  if (
    !merged.stillNeedHelpDescription?.trim() &&
    defaults.stillNeedHelpDescription
  ) {
    merged.stillNeedHelpDescription = defaults.stillNeedHelpDescription;
  }
  if (
    !merged.stillNeedHelpButtonLabel?.trim() &&
    defaults.stillNeedHelpButtonLabel
  ) {
    merged.stillNeedHelpButtonLabel = defaults.stillNeedHelpButtonLabel;
  }

  return merged;
}

/**
 * Fetch Contact page CMS content along with storage metadata (`requestedLocale`, `servedLocale`,
 * `updatedAt`, `isFallback`) (spec: N23).
 */
export async function getContactCmsWithMeta(
  locale: string,
  deps: CmsRowLookupDeps = {},
): Promise<CmsPayloadWithMeta<Partial<ContactCmsPayload> | null>> {
  const result = await loadCmsRowWithMeta<Partial<ContactCmsPayload> & Record<string, unknown>>(
    "contact",
    locale,
    ["en"],
    deps,
  );
  const loc = result.meta.requestedLocale;
  const defaults = seedContactFromMessages(loc) as Partial<ContactCmsPayload>;

  if (!result.payload) {
    const servedLocale = MESSAGE_SEEDED_LOCALES.has(loc) ? loc : "en";
    return {
      payload: defaults,
      meta: {
        requestedLocale: loc,
        servedLocale,
        updatedAt: undefined,
        isFallback: servedLocale !== loc,
      },
    };
  }

  return {
    payload: mergeContactPayload(defaults, result.payload),
    meta: result.meta,
  };
}

/**
 * Fetch Contact page CMS content for the visitor's locale/region.
 * Hero text, help topics, FAQ, and bottom CTA come from CMS (with defaults).
 * Contact cards, form, and Follow Us still use i18n messages.
 */
export async function getContactCms(
  locale: string,
): Promise<Partial<ContactCmsPayload> | null> {
  return (await getContactCmsWithMeta(locale)).payload;
}
