"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import type {
  ContactDraft,
  FaqDraft,
  FaqItemRow,
  LegalPolicyDraft,
  ResourcesDraft,
} from "./cmsPageDrafts";
import { CmsCollapsibleSection } from "./CmsCollapsibleSection";
import {
  cmsAlertInfoClass,
  cmsCardClass,
  cmsEmptyStateClass,
  cmsFaqChevronClass,
  cmsFaqItemBtnClass,
  cmsLinkClass,
  cmsNestedPanelClass,
  cmsRemoveLinkClass,
  cmsTextMuted,
  cmsTextMutedXs,
  cmsTextPrimary,
} from "./cms-ui-classes";

type FormProps<T> = {
  draft: T;
  setDraft: React.Dispatch<React.SetStateAction<T>>;
  inputClass: string;
  labelClass: string;
};

function MetaFields({
  metaTitle,
  metaDescription,
  onMetaTitle,
  onMetaDescription,
  inputClass,
  labelClass,
}: {
  metaTitle: string;
  metaDescription: string;
  onMetaTitle: (v: string) => void;
  onMetaDescription: (v: string) => void;
  inputClass: string;
  labelClass: string;
}) {
  return (
    <CmsCollapsibleSection title="Google search snippet" defaultOpen>
      <label className={labelClass}>Page title</label>
      <input
        className={inputClass}
        value={metaTitle}
        onChange={(e) => onMetaTitle(e.target.value)}
      />
      <label className={`${labelClass} mt-3`}>Short description</label>
      <textarea
        className={`${inputClass} min-h-[80px]`}
        value={metaDescription}
        onChange={(e) => onMetaDescription(e.target.value)}
      />
    </CmsCollapsibleSection>
  );
}

function FaqQuestionEditor({
  row,
  itemIndex,
  labelClass,
  inputClass,
  onChange,
  onRemove,
}: {
  row: FaqItemRow;
  itemIndex: number;
  labelClass: string;
  inputClass: string;
  onChange: (patch: Partial<FaqItemRow>) => void;
  onRemove: () => void;
}) {
  const [open, setOpen] = useState(false);
  const preview =
    row.question.trim() || `Question ${itemIndex + 1} (empty - click to edit)`;

  return (
    <div className={cmsCardClass}>
      <div className="flex items-center gap-2 px-3 py-2.5">
        <button
          type="button"
          className={cmsFaqItemBtnClass}
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
        >
          <ChevronDown
            className={`${cmsFaqChevronClass} ${open ? "rotate-180" : ""}`}
            aria-hidden
          />
          <span className={`truncate text-sm font-medium ${cmsTextPrimary}`}>
            {preview}
          </span>
        </button>
        <button
          type="button"
          className={cmsRemoveLinkClass}
          onClick={onRemove}
        >
          Remove
        </button>
      </div>
      {open ? (
        <div className="space-y-3 border-t border-[var(--cms-border)] px-4 py-3">
          <div>
            <label className={labelClass}>Question</label>
            <input
              className={inputClass}
              value={row.question}
              onChange={(e) => onChange({ question: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Answer (Markdown OK)</label>
            <textarea
              className={`${inputClass} min-h-[120px] font-mono text-xs`}
              value={row.answer}
              onChange={(e) => onChange({ answer: e.target.value })}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}

function slugifyCategoryName(value: string, fallback: string): string {
  const slug = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return slug || fallback;
}

function uniqueCategorySlug(
  value: string,
  existingSlugs: string[],
  fallback: string,
): string {
  const base = slugifyCategoryName(value, fallback);
  const taken = new Set(existingSlugs.filter(Boolean));
  if (!taken.has(base)) return base;

  let i = 2;
  while (taken.has(`${base}-${i}`)) i += 1;
  return `${base}-${i}`;
}

export function FaqForm({
  draft,
  setDraft,
  inputClass,
  labelClass,
}: FormProps<FaqDraft>) {
  const set = (patch: Partial<FaqDraft>) =>
    setDraft((d) => ({ ...d, ...patch }));

  const sortedCategories = [...draft.categories].sort(
    (a, b) =>
      (Number.parseInt(a.order, 10) || 0) - (Number.parseInt(b.order, 10) || 0),
  );

  const updateItemAt = (index: number, patch: Partial<FaqItemRow>) => {
    const next = [...draft.items];
    next[index] = { ...next[index], ...patch };
    set({ items: next });
  };

  const addQuestionToCategory = (categorySlug: string) => {
    const countInCat = draft.items.filter(
      (i) => i.categorySlug === categorySlug,
    ).length;
    set({
      items: [
        ...draft.items,
        {
          question: "",
          answer: "",
          categorySlug,
          order: String(countInCat),
          isVisible: true,
        },
      ],
    });
  };

  return (
    <div className="space-y-6">
      <p className={`px-4 py-3 text-sm ${cmsAlertInfoClass}`}>
        FAQ sections match the three tabs on the live page. Expand a section to
        edit its tab label and questions - no long scrolling through all 42
        items at once.
      </p>
      <MetaFields
        metaTitle={draft.metaTitle}
        metaDescription={draft.metaDescription}
        onMetaTitle={(v) => set({ metaTitle: v })}
        onMetaDescription={(v) => set({ metaDescription: v })}
        inputClass={inputClass}
        labelClass={labelClass}
      />
      <CmsCollapsibleSection title="Page heading & intro" defaultOpen>
        <label className={labelClass}>Main heading (H1)</label>
        <input
          className={inputClass}
          value={draft.h1}
          onChange={(e) => set({ h1: e.target.value })}
        />
        <label className={`${labelClass} mt-3`}>Intro paragraph</label>
        <textarea
          className={`${inputClass} min-h-[80px]`}
          value={draft.introText}
          onChange={(e) => set({ introText: e.target.value })}
          placeholder="These are the most commonly asked questions about PineGen AI…"
        />
        <label className={`${labelClass} mt-3`}>Intro link text</label>
        <input
          className={inputClass}
          value={draft.introLinkLabel}
          onChange={(e) => set({ introLinkLabel: e.target.value })}
          placeholder="Chat to our friendly team!"
        />
        <label className={`${labelClass} mt-3`}>Intro link URL</label>
        <input
          className={inputClass}
          value={draft.introLinkHref}
          onChange={(e) => set({ introLinkHref: e.target.value })}
          placeholder="/help-center/contact-us"
        />
      </CmsCollapsibleSection>

      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className={`text-sm font-semibold uppercase tracking-wide ${cmsTextMutedXs}`}>
            FAQ sections (by category tab)
          </h3>
          <button
            type="button"
            className={cmsLinkClass}
            onClick={() =>
              set({
                categories: [
                  ...draft.categories,
                  {
                    name: "",
                    slug: uniqueCategorySlug(
                      `section-${draft.categories.length + 1}`,
                      draft.categories.map((cat) => cat.slug),
                      `section-${draft.categories.length + 1}`,
                    ),
                    order: String(draft.categories.length),
                    isVisible: true,
                  },
                ],
              })
            }
          >
            + Add category
          </button>
        </div>

        {sortedCategories.map((cat, catIndex) => {
          const catIdx = draft.categories.indexOf(cat);
          const slug = cat.slug.trim();
          const itemsInCategory = draft.items
            .map((item, index) => ({ item, index }))
            .filter(({ item }) => item.categorySlug === slug);

          return (
            <CmsCollapsibleSection
              key={slug || `cat-${catIdx}`}
              title={cat.name.trim() || `Section ${catIndex + 1}`}
              description={`${itemsInCategory.length} question${
                itemsInCategory.length === 1 ? "" : "s"
              }`}
              defaultOpen={catIndex === 0}
              actions={
                <button
                  type="button"
                  className={cmsLinkClass}
                  onClick={() => slug && addQuestionToCategory(slug)}
                  disabled={!slug}
                >
                  + Add question
                </button>
              }
            >
              <div className="mb-4">
                <div>
                  <label className={labelClass}>Tab label (on live page)</label>
                  <input
                    className={inputClass}
                    value={cat.name}
                    onChange={(e) => {
                      const oldSlug = cat.slug;
                      const nextSlug =
                        oldSlug.trim() ||
                        uniqueCategorySlug(
                          e.target.value,
                          draft.categories
                            .filter((_, j) => j !== catIdx)
                            .map((category) => category.slug),
                          `section-${catIdx + 1}`,
                        );
                      const next = [...draft.categories];
                      next[catIdx] = {
                        ...cat,
                        name: e.target.value,
                        slug: nextSlug,
                      };
                      const nextItems = draft.items.map((item) =>
                        item.categorySlug === oldSlug
                          ? { ...item, categorySlug: nextSlug }
                          : item,
                      );
                      set({ categories: next, items: nextItems });
                    }}
                  />
                </div>
              </div>

              {draft.categories.length > 1 ? (
                <div className="mb-4 flex justify-end">
                  <button
                    type="button"
                    className={cmsRemoveLinkClass}
                    onClick={() => {
                      set({
                        categories: draft.categories.filter(
                          (_, j) => j !== catIdx,
                        ),
                        items: draft.items.filter(
                          (item) => item.categorySlug !== slug,
                        ),
                      });
                    }}
                  >
                    Remove this category
                  </button>
                </div>
              ) : null}

              <div className="space-y-2">
                {itemsInCategory.length === 0 ? (
                  <p className={cmsEmptyStateClass}>
                    No questions in this section yet.
                  </p>
                ) : (
                  itemsInCategory.map(({ item, index }) => (
                    <FaqQuestionEditor
                      key={`${slug}-${index}`}
                      row={item}
                      itemIndex={index}
                      labelClass={labelClass}
                      inputClass={inputClass}
                      onChange={(patch) => updateItemAt(index, patch)}
                      onRemove={() =>
                        set({
                          items: draft.items.filter((_, j) => j !== index),
                        })
                      }
                    />
                  ))
                )}
              </div>
            </CmsCollapsibleSection>
          );
        })}
      </div>

      <CmsCollapsibleSection
        title="Still have question CTA"
        description="The contact banner shown below the FAQ accordion."
      >
        <label className={labelClass}>CTA title</label>
        <input
          className={inputClass}
          value={draft.contactCtaTitle}
          onChange={(e) => set({ contactCtaTitle: e.target.value })}
          placeholder="Still have question?"
        />
        <label className={`${labelClass} mt-3`}>CTA description</label>
        <textarea
          className={`${inputClass} min-h-[90px]`}
          value={draft.contactCtaDescription}
          onChange={(e) => set({ contactCtaDescription: e.target.value })}
          placeholder="If you have any questions or need further information, don't hesitate to contact us. We are here to help you!"
        />
        <label className={`${labelClass} mt-3`}>Button text</label>
        <input
          className={inputClass}
          value={draft.contactCtaButtonLabel}
          onChange={(e) => set({ contactCtaButtonLabel: e.target.value })}
          placeholder="Get in Touch"
        />
      </CmsCollapsibleSection>

      <CmsCollapsibleSection
        title="Start building banner"
        description="The large banner at the bottom of the FAQ page."
      >
        <label className={labelClass}>Banner title</label>
        <input
          className={inputClass}
          value={draft.startBuildingSectionTitle}
          onChange={(e) => set({ startBuildingSectionTitle: e.target.value })}
          placeholder="Start Building TradingView Strategies with PineGen AI Today"
        />
        <label className={`${labelClass} mt-3`}>Banner description</label>
        <textarea
          className={`${inputClass} min-h-[90px]`}
          value={draft.startBuildingSectionDescription}
          onChange={(e) =>
            set({ startBuildingSectionDescription: e.target.value })
          }
          placeholder="Turn trading ideas into validated strategies with AI"
        />
        <label className={`${labelClass} mt-3`}>Button text</label>
        <input
          className={inputClass}
          value={draft.startBuildingSectionCtaText}
          onChange={(e) => set({ startBuildingSectionCtaText: e.target.value })}
          placeholder="Get Started"
        />
      </CmsCollapsibleSection>
    </div>
  );
}

export function ContactForm({
  draft,
  setDraft,
  inputClass,
  labelClass,
}: FormProps<ContactDraft>) {
  const set = (patch: Partial<ContactDraft>) =>
    setDraft((d) => ({ ...d, ...patch }));

  return (
    <div className="space-y-6">
      <MetaFields
        metaTitle={draft.metaTitle}
        metaDescription={draft.metaDescription}
        onMetaTitle={(v) => set({ metaTitle: v })}
        onMetaDescription={(v) => set({ metaDescription: v })}
        inputClass={inputClass}
        labelClass={labelClass}
      />
      <p className={cmsTextMuted}>
        Hero background image, contact cards, form, and Follow Us use locale
        message files. Edit hero text, help topics, FAQ, and the bottom CTA
        here.
      </p>
      <CmsCollapsibleSection title="Hero banner" defaultOpen>
        <label className={labelClass}>Heading</label>
        <input
          className={inputClass}
          value={draft.heroTitle}
          onChange={(e) => set({ heroTitle: e.target.value })}
          placeholder="Contact Us"
        />
        <label className={`${labelClass} mt-3`}>Subtitle</label>
        <textarea
          className={`${inputClass} min-h-[80px]`}
          value={draft.heroSubtitle}
          onChange={(e) => set({ heroSubtitle: e.target.value })}
          placeholder="Having an issue with PineGen AI? Chat with us 24/7…"
        />
      </CmsCollapsibleSection>
      <CmsCollapsibleSection
        title="What We Can Help You With dropdown"
        description="Shown under Follow Us. Keep blank lines in answers to create separate paragraphs."
        defaultOpen
        actions={
          <button
            type="button"
            className={cmsLinkClass}
            onClick={() =>
              set({
                helpTopics: [
                  ...draft.helpTopics,
                  {
                    question: "",
                    answer: "",
                    order: String(draft.helpTopics.length),
                    isVisible: true,
                  },
                ],
              })
            }
          >
            + Add topic
          </button>
        }
      >
        <label className={labelClass}>Section heading</label>
        <input
          className={inputClass}
          value={draft.helpTopicsTitle}
          onChange={(e) => set({ helpTopicsTitle: e.target.value })}
          placeholder="What We Can Help You With"
        />
        <label className={`${labelClass} mt-3`}>Intro text</label>
        <textarea
          className={`${inputClass} mb-4 min-h-[80px]`}
          value={draft.helpTopicsDescription}
          onChange={(e) => set({ helpTopicsDescription: e.target.value })}
          placeholder="You can contact PineGen AI for support with a wide range of topics..."
        />
        <div className="space-y-3">
          {draft.helpTopics.map((row, i) => (
            <FaqQuestionEditor
              key={i}
              row={{
                question: row.question,
                answer: row.answer,
                categorySlug: "",
                order: row.order,
                isVisible: row.isVisible,
              }}
              itemIndex={i}
              labelClass={labelClass}
              inputClass={inputClass}
              onChange={(patch) => {
                const next = [...draft.helpTopics];
                next[i] = { ...row, ...patch };
                set({ helpTopics: next });
              }}
              onRemove={() =>
                set({
                  helpTopics: draft.helpTopics.filter((_, j) => j !== i),
                })
              }
            />
          ))}
        </div>
      </CmsCollapsibleSection>
      <CmsCollapsibleSection
        title="Which contact option guide"
        description="Shown below the help topics table. Each option uses a bold label and supporting text."
        defaultOpen
        actions={
          <button
            type="button"
            className={cmsLinkClass}
            onClick={() =>
              set({
                contactOptions: [
                  ...draft.contactOptions,
                  {
                    label: "",
                    description: "",
                    order: String(draft.contactOptions.length),
                    isVisible: true,
                  },
                ],
              })
            }
          >
            + Add option
          </button>
        }
      >
        <label className={labelClass}>Section heading</label>
        <input
          className={inputClass}
          value={draft.contactOptionsTitle}
          onChange={(e) => set({ contactOptionsTitle: e.target.value })}
          placeholder="Which Contact Option Should You Choose?"
        />
        <label className={`${labelClass} mt-3`}>Intro text</label>
        <textarea
          className={`${inputClass} mb-4 min-h-[80px]`}
          value={draft.contactOptionsDescription}
          onChange={(e) => set({ contactOptionsDescription: e.target.value })}
          placeholder="If you are not sure which option is best..."
        />
        <div className="space-y-3">
          {draft.contactOptions.map((row, i) => (
            <div key={i} className={cmsNestedPanelClass}>
              <div className="mb-2 flex justify-end">
                <button
                  type="button"
                  className={cmsRemoveLinkClass}
                  onClick={() =>
                    set({
                      contactOptions: draft.contactOptions.filter(
                        (_, j) => j !== i,
                      ),
                    })
                  }
                >
                  Remove
                </button>
              </div>
              <label className={labelClass}>Bold lead text</label>
              <input
                className={inputClass}
                value={row.label}
                onChange={(e) => {
                  const next = [...draft.contactOptions];
                  next[i] = { ...row, label: e.target.value };
                  set({ contactOptions: next });
                }}
                placeholder="Use the contact form"
              />
              <label className={`${labelClass} mt-3`}>Description</label>
              <textarea
                className={`${inputClass} min-h-[90px]`}
                value={row.description}
                onChange={(e) => {
                  const next = [...draft.contactOptions];
                  next[i] = { ...row, description: e.target.value };
                  set({ contactOptions: next });
                }}
              />
            </div>
          ))}
        </div>
      </CmsCollapsibleSection>
      <CmsCollapsibleSection
        title="What to include in your message"
        description="Shown below the contact option guide. Blank lines in body text create separate paragraphs; bullet items are one per line."
        defaultOpen
      >
        <label className={labelClass}>Section heading</label>
        <input
          className={inputClass}
          value={draft.messageDetailsTitle}
          onChange={(e) => set({ messageDetailsTitle: e.target.value })}
          placeholder="What to Include in Your Message"
        />
        <label className={`${labelClass} mt-3`}>Body text</label>
        <textarea
          className={`${inputClass} min-h-[150px]`}
          value={draft.messageDetailsBody}
          onChange={(e) => set({ messageDetailsBody: e.target.value })}
        />
        <label className={`${labelClass} mt-3`}>Bullet list heading</label>
        <input
          className={inputClass}
          value={draft.messageDetailsListTitle}
          onChange={(e) => set({ messageDetailsListTitle: e.target.value })}
          placeholder="Helpful details to include:"
        />
        <label className={`${labelClass} mt-3`}>Bullet items (one per line)</label>
        <textarea
          className={`${inputClass} min-h-[110px]`}
          value={draft.messageDetailsItemsText}
          onChange={(e) => set({ messageDetailsItemsText: e.target.value })}
        />
      </CmsCollapsibleSection>
      <CmsCollapsibleSection
        title="Send feedback or share an idea"
        description="Shown below the message details section. Blank lines create separate paragraphs."
        defaultOpen
      >
        <label className={labelClass}>Section heading</label>
        <input
          className={inputClass}
          value={draft.feedbackTitle}
          onChange={(e) => set({ feedbackTitle: e.target.value })}
          placeholder="Send Feedback or Share an Idea"
        />
        <label className={`${labelClass} mt-3`}>Body text</label>
        <textarea
          className={`${inputClass} min-h-[130px]`}
          value={draft.feedbackBody}
          onChange={(e) => set({ feedbackBody: e.target.value })}
        />
      </CmsCollapsibleSection>
      <CmsCollapsibleSection
        title="Before you contact us"
        description="Shown below the feedback section. Supports markdown links like [FAQ](/help-center/frequently-asked-questions)."
        defaultOpen
      >
        <label className={labelClass}>Section heading</label>
        <input
          className={inputClass}
          value={draft.beforeContactTitle}
          onChange={(e) => set({ beforeContactTitle: e.target.value })}
          placeholder="Before You Contact Us"
        />
        <label className={`${labelClass} mt-3`}>Body text</label>
        <textarea
          className={`${inputClass} min-h-[180px] font-mono text-xs`}
          value={draft.beforeContactBody}
          onChange={(e) => set({ beforeContactBody: e.target.value })}
        />
      </CmsCollapsibleSection>
      <CmsCollapsibleSection
        title="We're here to help"
        description="Shown below the Before You Contact Us section. Blank lines create separate paragraphs."
        defaultOpen
      >
        <label className={labelClass}>Section heading</label>
        <input
          className={inputClass}
          value={draft.hereToHelpTitle}
          onChange={(e) => set({ hereToHelpTitle: e.target.value })}
          placeholder="We're Here to Help"
        />
        <label className={`${labelClass} mt-3`}>Body text</label>
        <textarea
          className={`${inputClass} min-h-[130px]`}
          value={draft.hereToHelpBody}
          onChange={(e) => set({ hereToHelpBody: e.target.value })}
        />
      </CmsCollapsibleSection>
      <CmsCollapsibleSection
        title="FAQ accordion"
        defaultOpen
        actions={
          <button
            type="button"
            className={cmsLinkClass}
            onClick={() =>
              set({
                faqItems: [
                  ...draft.faqItems,
                  {
                    question: "",
                    answer: "",
                    order: String(draft.faqItems.length),
                    isVisible: true,
                  },
                ],
              })
            }
          >
            + Add FAQ
          </button>
        }
      >
        <label className={labelClass}>FAQ section heading</label>
        <input
          className={`${inputClass} mb-4`}
          value={draft.faqTitle}
          onChange={(e) => set({ faqTitle: e.target.value })}
          placeholder="Frequently Asked Questions"
        />
        <div className="space-y-3">
          {draft.faqItems.map((row, i) => (
            <FaqQuestionEditor
              key={i}
              row={{
                question: row.question,
                answer: row.answer,
                categorySlug: "",
                order: row.order,
                isVisible: row.isVisible,
              }}
              itemIndex={i}
              labelClass={labelClass}
              inputClass={inputClass}
              onChange={(patch) => {
                const next = [...draft.faqItems];
                next[i] = { ...row, ...patch };
                set({ faqItems: next });
              }}
              onRemove={() =>
                set({ faqItems: draft.faqItems.filter((_, j) => j !== i) })
              }
            />
          ))}
        </div>
      </CmsCollapsibleSection>
      <CmsCollapsibleSection title="Still need help? (bottom CTA)" defaultOpen>
        <label className={labelClass}>Heading</label>
        <input
          className={inputClass}
          value={draft.stillNeedHelpTitle}
          onChange={(e) => set({ stillNeedHelpTitle: e.target.value })}
        />
        <label className={`${labelClass} mt-3`}>Description</label>
        <textarea
          className={`${inputClass} min-h-[80px]`}
          value={draft.stillNeedHelpDescription}
          onChange={(e) => set({ stillNeedHelpDescription: e.target.value })}
        />
        <label className={`${labelClass} mt-3`}>Button label</label>
        <input
          className={inputClass}
          value={draft.stillNeedHelpButtonLabel}
          onChange={(e) => set({ stillNeedHelpButtonLabel: e.target.value })}
        />
        <label className={`${labelClass} mt-3`}>Button link (optional)</label>
        <input
          className={inputClass}
          value={draft.stillNeedHelpButtonLink}
          onChange={(e) => set({ stillNeedHelpButtonLink: e.target.value })}
          placeholder="e.g. /support or https://..."
        />
      </CmsCollapsibleSection>
    </div>
  );
}

export { ManualForm } from "./ManualCmsEditor";

export function ResourcesForm({
  draft,
  setDraft,
  inputClass,
  labelClass,
}: FormProps<ResourcesDraft>) {
  const set = (patch: Partial<ResourcesDraft>) =>
    setDraft((d) => ({ ...d, ...patch }));

  return (
    <div className="space-y-6">
      <MetaFields
        metaTitle={draft.metaTitle}
        metaDescription={draft.metaDescription}
        onMetaTitle={(v) => set({ metaTitle: v })}
        onMetaDescription={(v) => set({ metaDescription: v })}
        inputClass={inputClass}
        labelClass={labelClass}
      />
      <CmsCollapsibleSection title="Resources hero" defaultOpen>
        <label className={labelClass}>Page heading (H1)</label>
        <input
          className={inputClass}
          value={draft.h1}
          onChange={(e) => set({ h1: e.target.value })}
        />
        <label className={`${labelClass} mt-3`}>Hero headline</label>
        <input
          className={inputClass}
          value={draft.heroHeadline}
          onChange={(e) => set({ heroHeadline: e.target.value })}
        />
        <label className={`${labelClass} mt-3`}>Hero subheadline</label>
        <textarea
          className={`${inputClass} min-h-[80px]`}
          value={draft.heroSubheadline}
          onChange={(e) => set({ heroSubheadline: e.target.value })}
        />
      </CmsCollapsibleSection>
    </div>
  );
}

export function LegalPolicyForm({
  draft,
  setDraft,
  inputClass,
  labelClass,
}: FormProps<LegalPolicyDraft>) {
  const set = (patch: Partial<LegalPolicyDraft>) =>
    setDraft((d) => ({ ...d, ...patch }));

  const setSection = (
    sectionIndex: number,
    patch: Partial<LegalPolicyDraft["sections"][number]>,
  ) => {
    setDraft((d) => {
      const sections = [...d.sections];
      sections[sectionIndex] = { ...sections[sectionIndex], ...patch };
      return { ...d, sections };
    });
  };

  const setSubsection = (
    sectionIndex: number,
    subsectionIndex: number,
    patch: Partial<LegalPolicyDraft["sections"][number]["subsections"][number]>,
  ) => {
    setDraft((d) => {
      const sections = [...d.sections];
      const section = sections[sectionIndex];
      const subsections = [...section.subsections];
      subsections[subsectionIndex] = {
        ...subsections[subsectionIndex],
        ...patch,
      };
      sections[sectionIndex] = { ...section, subsections };
      return { ...d, sections };
    });
  };

  return (
    <div className="space-y-6">
      <MetaFields
        metaTitle={draft.metaTitle}
        metaDescription={draft.metaDescription}
        onMetaTitle={(v) => set({ metaTitle: v })}
        onMetaDescription={(v) => set({ metaDescription: v })}
        inputClass={inputClass}
        labelClass={labelClass}
      />

      <CmsCollapsibleSection title="Policy header" defaultOpen>
        <label className={labelClass}>Policy title</label>
        <input
          className={inputClass}
          value={draft.title}
          onChange={(e) => set({ title: e.target.value })}
          placeholder="Privacy Policy"
        />
        <label className={`${labelClass} mt-3`}>Last updated</label>
        <input
          className={inputClass}
          value={draft.lastUpdated}
          onChange={(e) => set({ lastUpdated: e.target.value })}
          placeholder="2026-06-30"
        />
        <label className={`${labelClass} mt-3`}>Introduction (Markdown OK)</label>
        <textarea
          className={`${inputClass} min-h-[160px] font-mono text-xs`}
          value={draft.introduction}
          onChange={(e) => set({ introduction: e.target.value })}
        />
      </CmsCollapsibleSection>

      <CmsCollapsibleSection
        title="Policy sections"
        actions={
          <button
            type="button"
            className={cmsLinkClass}
            onClick={() =>
              setDraft((d) => ({
                ...d,
                sections: [
                  ...d.sections,
                  {
                    heading: "",
                    content: "",
                    order: String(d.sections.length),
                    subsections: [],
                  },
                ],
              }))
            }
          >
            + Add section
          </button>
        }
        defaultOpen
      >
        <div className="space-y-4">
          {draft.sections.length ? null : (
            <div className={cmsEmptyStateClass}>No sections yet.</div>
          )}
          {draft.sections.map((section, sectionIndex) => (
            <div key={sectionIndex} className={cmsNestedPanelClass}>
              <div className="mb-3 flex justify-end">
                <button
                  type="button"
                  className={cmsRemoveLinkClass}
                  onClick={() =>
                    setDraft((d) => ({
                      ...d,
                      sections: d.sections.filter((_, i) => i !== sectionIndex),
                    }))
                  }
                >
                  Remove section
                </button>
              </div>
              <label className={labelClass}>Section heading</label>
              <input
                className={inputClass}
                value={section.heading}
                onChange={(e) =>
                  setSection(sectionIndex, { heading: e.target.value })
                }
              />
              <label className={`${labelClass} mt-3`}>Order</label>
              <input
                className={inputClass}
                value={section.order}
                onChange={(e) =>
                  setSection(sectionIndex, { order: e.target.value })
                }
              />
              <label className={`${labelClass} mt-3`}>
                Section content (Markdown OK)
              </label>
              <textarea
                className={`${inputClass} min-h-[180px] font-mono text-xs`}
                value={section.content}
                onChange={(e) =>
                  setSection(sectionIndex, { content: e.target.value })
                }
              />

              <div className="mt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className={`text-sm font-semibold ${cmsTextPrimary}`}>
                    Subsections
                  </p>
                  <button
                    type="button"
                    className={cmsLinkClass}
                    onClick={() =>
                      setSection(sectionIndex, {
                        subsections: [
                          ...section.subsections,
                          {
                            heading: "",
                            content: "",
                            order: String(section.subsections.length),
                          },
                        ],
                      })
                    }
                  >
                    + Add subsection
                  </button>
                </div>
                {section.subsections.map((subsection, subsectionIndex) => (
                  <div key={subsectionIndex} className={cmsNestedPanelClass}>
                    <div className="mb-3 flex justify-end">
                      <button
                        type="button"
                        className={cmsRemoveLinkClass}
                        onClick={() =>
                          setSection(sectionIndex, {
                            subsections: section.subsections.filter(
                              (_, i) => i !== subsectionIndex,
                            ),
                          })
                        }
                      >
                        Remove subsection
                      </button>
                    </div>
                    <label className={labelClass}>Subsection heading</label>
                    <input
                      className={inputClass}
                      value={subsection.heading}
                      onChange={(e) =>
                        setSubsection(sectionIndex, subsectionIndex, {
                          heading: e.target.value,
                        })
                      }
                    />
                    <label className={`${labelClass} mt-3`}>Order</label>
                    <input
                      className={inputClass}
                      value={subsection.order}
                      onChange={(e) =>
                        setSubsection(sectionIndex, subsectionIndex, {
                          order: e.target.value,
                        })
                      }
                    />
                    <label className={`${labelClass} mt-3`}>
                      Subsection content (Markdown OK)
                    </label>
                    <textarea
                      className={`${inputClass} min-h-[140px] font-mono text-xs`}
                      value={subsection.content}
                      onChange={(e) =>
                        setSubsection(sectionIndex, subsectionIndex, {
                          content: e.target.value,
                        })
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </CmsCollapsibleSection>
    </div>
  );
}

export function FeaturesForm({
  draft,
  setDraft,
  inputClass,
  labelClass,
}: FormProps<import("./cmsPageDrafts").FeaturesDraft>) {
  const set = (patch: Partial<import("./cmsPageDrafts").FeaturesDraft>) =>
    setDraft((d) => ({ ...d, ...patch }));

  const sections = draft.sections || [];

  const updateSection = (
    index: number,
    patch: Partial<import("@/lib/cms/types").FeaturesSectionItem>,
  ) => {
    const newSections = [...sections];
    newSections[index] = { ...newSections[index], ...patch };
    set({ sections: newSections });
  };

  const addSection = () => {
    set({
      sections: [
        ...sections,
        {
          id: `section-${Date.now()}`,
          title: "New Section",
        },
      ],
    });
  };

  return (
    <div className="space-y-6">
      <MetaFields
        metaTitle={draft.metaTitle}
        metaDescription={draft.metaDescription}
        onMetaTitle={(v) => set({ metaTitle: v })}
        onMetaDescription={(v) => set({ metaDescription: v })}
        inputClass={inputClass}
        labelClass={labelClass}
      />
      <CmsCollapsibleSection title="Page heading" defaultOpen>
        <label className={labelClass}>Main heading (H1)</label>
        <input
          className={inputClass}
          value={draft.h1}
          onChange={(e) => set({ h1: e.target.value })}
        />
        <label className={`${labelClass} mt-3`}>Intro Text</label>
        <textarea
          className={`${inputClass} min-h-[100px]`}
          value={draft.introText}
          onChange={(e) => set({ introText: e.target.value })}
        />
      </CmsCollapsibleSection>

      <CmsCollapsibleSection
        title="Feature Sections"
        defaultOpen
        actions={
          <button type="button" className={cmsLinkClass} onClick={addSection}>
            + Add section
          </button>
        }
      >
        <div className="space-y-6">
          {sections.length === 0 && (
            <div className={cmsEmptyStateClass}>No sections yet.</div>
          )}
          {sections.map((section, idx) => (
            <div key={idx} className={cmsNestedPanelClass}>
              <div className="mb-4 flex items-center justify-between border-b border-[var(--cms-border)] pb-2">
                <h4 className={`text-base font-semibold ${cmsTextPrimary}`}>
                  Section {idx + 1}: {section.title || "Untitled"}
                </h4>
                <button
                  type="button"
                  className={cmsRemoveLinkClass}
                  onClick={() =>
                    set({ sections: sections.filter((_, i) => i !== idx) })
                  }
                >
                  Remove section
                </button>
              </div>

              {/* Basic Fields */}
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className={labelClass}>Section ID (HTML anchor)</label>
                  <input
                    className={inputClass}
                    value={section.id || ""}
                    onChange={(e) => updateSection(idx, { id: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>Title</label>
                  <input
                    className={inputClass}
                    value={section.title || ""}
                    onChange={(e) => updateSection(idx, { title: e.target.value })}
                  />
                </div>
                <div className="md:col-span-2">
                  <label className={labelClass}>Subtitle</label>
                  <input
                    className={inputClass}
                    value={section.subtitle || ""}
                    onChange={(e) => updateSection(idx, { subtitle: e.target.value })}
                  />
                </div>
                <div className="md:col-span-2">
                  <label className={labelClass}>Body Text</label>
                  <textarea
                    className={`${inputClass} min-h-[100px]`}
                    value={section.body || ""}
                    onChange={(e) => updateSection(idx, { body: e.target.value })}
                  />
                </div>
                <div className="md:col-span-2">
                  <div className="flex items-center justify-between mb-1">
                    <label className={labelClass}>Highlight Box Text (Callout Box)</label>
                    {section.highlightText !== undefined && (
                      <button
                        type="button"
                        className={cmsRemoveLinkClass}
                        onClick={() => updateSection(idx, { highlightText: undefined })}
                      >
                        Remove Highlight Box
                      </button>
                    )}
                  </div>
                  {section.highlightText !== undefined ? (
                    <textarea
                      className={`${inputClass} min-h-[80px]`}
                      placeholder="e.g. This feature is especially useful for users who want to build a strategy..."
                      value={section.highlightText || ""}
                      onChange={(e) => updateSection(idx, { highlightText: e.target.value })}
                    />
                  ) : (
                    <button
                      type="button"
                      className="text-xs text-[#767EF6] hover:underline font-medium"
                      onClick={() => updateSection(idx, { highlightText: "" })}
                    >
                      + Add Highlight Box
                    </button>
                  )}
                </div>
                <div>
                  <label className={labelClass}>Image URL</label>
                  <input
                    className={inputClass}
                    value={section.imageUrl || ""}
                    onChange={(e) => updateSection(idx, { imageUrl: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>Video URL</label>
                  <input
                    className={inputClass}
                    value={section.videoUrl || ""}
                    onChange={(e) => updateSection(idx, { videoUrl: e.target.value })}
                  />
                </div>
              </div>

              {/* CTA Block 1 */}
              <div className="mt-6 border-t border-[var(--cms-border)] pt-4">
                <div className="flex items-center justify-between mb-3">
                  <h5 className={`font-semibold ${cmsTextPrimary}`}>Primary CTA Block</h5>
                  {section.ctaBlock && (
                    <button type="button" className={cmsRemoveLinkClass} onClick={() => updateSection(idx, { ctaBlock: undefined })}>Remove CTA</button>
                  )}
                </div>
                {section.ctaBlock ? (
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <label className={labelClass}>CTA Title</label>
                      <input
                        className={inputClass}
                        value={section.ctaBlock.title || ""}
                        onChange={(e) => updateSection(idx, { ctaBlock: { ...section.ctaBlock, title: e.target.value } })}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>CTA Subtitle</label>
                      <input
                        className={inputClass}
                        value={section.ctaBlock.subtitle || ""}
                        onChange={(e) => updateSection(idx, { ctaBlock: { ...section.ctaBlock, subtitle: e.target.value } })}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Button Label</label>
                      <input
                        className={inputClass}
                        value={section.ctaBlock.buttonLabel || ""}
                        onChange={(e) => updateSection(idx, { ctaBlock: { ...section.ctaBlock, buttonLabel: e.target.value } })}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Button Link</label>
                      <input
                        className={inputClass}
                        value={section.ctaBlock.buttonLink || ""}
                        onChange={(e) => updateSection(idx, { ctaBlock: { ...section.ctaBlock, buttonLink: e.target.value } })}
                      />
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="text-xs text-[#767EF6] hover:underline font-medium"
                    onClick={() => updateSection(idx, { ctaBlock: { title: "", subtitle: "", buttonLabel: "", buttonLink: "" } })}
                  >
                    + Add Primary CTA Block
                  </button>
                )}
              </div>

              {/* CTA Block 2 */}
              <div className="mt-6 border-t border-[var(--cms-border)] pt-4">
                <div className="flex items-center justify-between mb-3">
                  <h5 className={`font-semibold ${cmsTextPrimary}`}>Secondary CTA Block (Banner)</h5>
                  {section.ctaBlock2 && (
                    <button type="button" className={cmsRemoveLinkClass} onClick={() => updateSection(idx, { ctaBlock2: undefined })}>Remove Banner CTA</button>
                  )}
                </div>
                {section.ctaBlock2 ? (
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <label className={labelClass}>CTA Title</label>
                      <input
                        className={inputClass}
                        value={section.ctaBlock2.title || ""}
                        onChange={(e) => updateSection(idx, { ctaBlock2: { ...section.ctaBlock2, title: e.target.value } })}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>CTA Subtitle</label>
                      <input
                        className={inputClass}
                        value={section.ctaBlock2.subtitle || ""}
                        onChange={(e) => updateSection(idx, { ctaBlock2: { ...section.ctaBlock2, subtitle: e.target.value } })}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Button Label</label>
                      <input
                        className={inputClass}
                        value={section.ctaBlock2.buttonLabel || ""}
                        onChange={(e) => updateSection(idx, { ctaBlock2: { ...section.ctaBlock2, buttonLabel: e.target.value } })}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Button Link</label>
                      <input
                        className={inputClass}
                        value={section.ctaBlock2.buttonLink || ""}
                        onChange={(e) => updateSection(idx, { ctaBlock2: { ...section.ctaBlock2, buttonLink: e.target.value } })}
                      />
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="text-xs text-[#767EF6] hover:underline font-medium"
                    onClick={() => updateSection(idx, { ctaBlock2: { title: "", subtitle: "", buttonLabel: "", buttonLink: "" } })}
                  >
                    + Add Secondary CTA Block
                  </button>
                )}
              </div>

              {/* Dynamic Arrays Mapping */}
              <div className="mt-6 border-t border-[var(--cms-border)] pt-4 space-y-4">
                <h5 className={`mb-1 font-semibold ${cmsTextPrimary}`}>Layout Elements & Subheadings</h5>
                <p className={`text-xs ${cmsTextMuted} mb-4`}>
                  Customize, edit, or remove subheadings for this section. Empty or removed subheadings will not appear on the live site.
                </p>
                
                {/* Benefits Cards (What This Feature Does) */}
                <div className="p-3 rounded border border-[var(--cms-border)] bg-[var(--cms-surface-subtle)]">
                  <div className="flex items-center justify-between mb-2">
                    <label className={labelClass}>What This Feature Does (Benefits Cards)</label>
                    {(section.benefitsTitle !== undefined || section.benefitsSubtitle !== undefined || section.benefits !== undefined) && (
                      <button
                        type="button"
                        className={cmsRemoveLinkClass}
                        onClick={() => updateSection(idx, { benefitsTitle: undefined, benefitsSubtitle: undefined, benefits: undefined })}
                      >
                        Remove Subheading
                      </button>
                    )}
                  </div>
                  {(section.benefitsTitle !== undefined || section.benefitsSubtitle !== undefined || section.benefits !== undefined) ? (
                    <div className="space-y-3">
                      <div className="grid gap-2 md:grid-cols-2">
                        <div>
                          <label className="text-[11px] text-[var(--cms-text-muted)]">Subheading Title</label>
                          <input
                            className={inputClass}
                            placeholder="e.g. What This Feature Does"
                            value={section.benefitsTitle || ""}
                            onChange={(e) => updateSection(idx, { benefitsTitle: e.target.value })}
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-[var(--cms-text-muted)]">Subheading Subtitle</label>
                          <input
                            className={inputClass}
                            placeholder="Subtitle (optional)"
                            value={section.benefitsSubtitle || ""}
                            onChange={(e) => updateSection(idx, { benefitsSubtitle: e.target.value })}
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[11px] text-[var(--cms-text-muted)]">Benefit Cards</label>
                        {(section.benefits || []).map((card, cIdx) => (
                          <div key={cIdx} className="flex gap-2">
                            <input
                              className={inputClass}
                              placeholder="Card Title"
                              value={card.title}
                              onChange={(e) => {
                                const list = [...(section.benefits || [])];
                                list[cIdx] = { ...card, title: e.target.value };
                                updateSection(idx, { benefits: list });
                              }}
                            />
                            <input
                              className={inputClass}
                              placeholder="Card Description"
                              value={card.description}
                              onChange={(e) => {
                                const list = [...(section.benefits || [])];
                                list[cIdx] = { ...card, description: e.target.value };
                                updateSection(idx, { benefits: list });
                              }}
                            />
                            <button
                              type="button"
                              className={cmsRemoveLinkClass}
                              onClick={() => {
                                const list = [...(section.benefits || [])];
                                list.splice(cIdx, 1);
                                updateSection(idx, { benefits: list });
                              }}
                            >
                              X
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          className="text-xs text-[#767EF6] hover:underline font-medium"
                          onClick={() => {
                            const list = [...(section.benefits || []), { title: "", description: "" }];
                            updateSection(idx, { benefits: list });
                          }}
                        >
                          + Add Benefit Card
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="text-xs text-[#767EF6] hover:underline font-medium"
                      onClick={() => updateSection(idx, { benefitsTitle: "What This Feature Does", benefits: [{ title: "", description: "" }] })}
                    >
                      + Add "What This Feature Does" Cards
                    </button>
                  )}
                </div>

                {/* Cards Block */}
                <div className="p-3 rounded border border-[var(--cms-border)] bg-[var(--cms-surface-subtle)]">
                  <div className="flex items-center justify-between mb-2">
                    <label className={labelClass}>Cards Block (List Cards)</label>
                    {section.cardsBlock && (
                      <button
                        type="button"
                        className={cmsRemoveLinkClass}
                        onClick={() => updateSection(idx, { cardsBlock: undefined })}
                      >
                        Remove Subheading
                      </button>
                    )}
                  </div>
                  {section.cardsBlock ? (
                    <div className="space-y-3">
                      <div className="grid gap-2 md:grid-cols-2">
                        <div>
                          <label className="text-[11px] text-[var(--cms-text-muted)]">Subheading Title</label>
                          <input
                            className={inputClass}
                            placeholder="e.g. What This Feature Does"
                            value={section.cardsBlock?.title || ""}
                            onChange={(e) => updateSection(idx, { cardsBlock: { ...section.cardsBlock, title: e.target.value } })}
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-[var(--cms-text-muted)]">Subheading Subtitle</label>
                          <input
                            className={inputClass}
                            placeholder="Subtitle (optional)"
                            value={section.cardsBlock?.subtitle || ""}
                            onChange={(e) => updateSection(idx, { cardsBlock: { ...section.cardsBlock, subtitle: e.target.value } })}
                          />
                        </div>
                      </div>
                      <div>
                        <label className="text-[11px] text-[var(--cms-text-muted)]">Card items (one per line)</label>
                        <textarea
                          className={`${inputClass} min-h-[80px] text-xs`}
                          placeholder="Card items (one per line)"
                          value={section.cardsBlock?.items?.join("\n") || ""}
                          onChange={(e) => updateSection(idx, { cardsBlock: { ...section.cardsBlock, items: e.target.value.split("\n").filter(Boolean) } })}
                        />
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="text-xs text-[#767EF6] hover:underline font-medium"
                      onClick={() => updateSection(idx, { cardsBlock: { title: "What This Feature Does", items: [] } })}
                    >
                      + Add Cards Block
                    </button>
                  )}
                </div>

                {/* What Is It Box */}
                <div className="p-3 rounded border border-[var(--cms-border)] bg-[var(--cms-surface-subtle)]">
                  <div className="flex items-center justify-between mb-2">
                    <label className={labelClass}>"What Is It" Callout Box (What is a thread / Chat continuation memory / Prompt builder)</label>
                    {section.whatIsIt && (
                      <button
                        type="button"
                        className={cmsRemoveLinkClass}
                        onClick={() => updateSection(idx, { whatIsIt: undefined })}
                      >
                        Remove Subheading
                      </button>
                    )}
                  </div>
                  {section.whatIsIt ? (
                    <div className="space-y-3">
                      <div>
                        <label className="text-[11px] text-[var(--cms-text-muted)]">Subheading Title</label>
                        <input
                          className={inputClass}
                          placeholder="e.g. What is a thread in PineGen AI?"
                          value={section.whatIsIt?.title || ""}
                          onChange={(e) => updateSection(idx, { whatIsIt: { ...section.whatIsIt, title: e.target.value } })}
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-[var(--cms-text-muted)]">Paragraphs (one per line)</label>
                        <textarea
                          className={`${inputClass} min-h-[80px] text-xs`}
                          placeholder="Paragraphs (one per line)"
                          value={section.whatIsIt?.body?.join("\n") || ""}
                          onChange={(e) => updateSection(idx, { whatIsIt: { ...section.whatIsIt, body: e.target.value.split("\n").filter(Boolean) } })}
                        />
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="text-xs text-[#767EF6] hover:underline font-medium"
                      onClick={() => updateSection(idx, { whatIsIt: { title: "What Is It?", body: [] } })}
                    >
                      + Add "What Is It" Callout Box
                    </button>
                  )}
                </div>

                {/* Who This Feature Is For */}
                <div className="p-3 rounded border border-[var(--cms-border)] bg-[var(--cms-surface-subtle)]">
                  <div className="flex items-center justify-between mb-2">
                    <label className={labelClass}>Who This Feature Is For</label>
                    {section.whoIsItFor && (
                      <button
                        type="button"
                        className={cmsRemoveLinkClass}
                        onClick={() => updateSection(idx, { whoIsItFor: undefined })}
                      >
                        Remove Subheading
                      </button>
                    )}
                  </div>
                  {section.whoIsItFor ? (
                    <div className="space-y-3">
                      <div>
                        <label className="text-[11px] text-[var(--cms-text-muted)]">Subheading Title</label>
                        <input
                          className={inputClass}
                          placeholder="e.g. Who This Feature Is For"
                          value={section.whoIsItFor?.title || ""}
                          onChange={(e) => updateSection(idx, { whoIsItFor: { ...section.whoIsItFor, title: e.target.value } })}
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-[var(--cms-text-muted)]">Target audience items (one per line)</label>
                        <textarea
                          className={`${inputClass} min-h-[80px] text-xs`}
                          placeholder="Target audience items (one per line)"
                          value={section.whoIsItFor?.items?.join("\n") || ""}
                          onChange={(e) => updateSection(idx, { whoIsItFor: { ...section.whoIsItFor, items: e.target.value.split("\n").filter(Boolean) } })}
                        />
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="text-xs text-[#767EF6] hover:underline font-medium"
                      onClick={() => updateSection(idx, { whoIsItFor: { title: "Who This Feature Is For", items: [] } })}
                    >
                      + Add "Who This Feature Is For"
                    </button>
                  )}
                </div>

                {/* Rename and Delete / FAQ List */}
                <div className="p-3 rounded border border-[var(--cms-border)] bg-[var(--cms-surface-subtle)]">
                  <div className="flex items-center justify-between mb-2">
                    <label className={labelClass}>Rename and Delete / Q&A Guide List</label>
                    {section.faqLikeList && (
                      <button
                        type="button"
                        className={cmsRemoveLinkClass}
                        onClick={() => updateSection(idx, { faqLikeList: undefined })}
                      >
                        Remove Subheading
                      </button>
                    )}
                  </div>
                  {section.faqLikeList ? (
                    <div className="space-y-3">
                      <div>
                        <label className="text-[11px] text-[var(--cms-text-muted)]">Subheading Title</label>
                        <input
                          className={inputClass}
                          placeholder="e.g. Rename and Delete"
                          value={section.faqLikeList?.title || ""}
                          onChange={(e) => updateSection(idx, { faqLikeList: { ...section.faqLikeList, title: e.target.value } })}
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[11px] text-[var(--cms-text-muted)]">Items</label>
                        {(section.faqLikeList?.items || []).map((faq, fIdx) => (
                          <div key={fIdx} className="p-2 border border-[var(--cms-border)] rounded space-y-2">
                            <div className="flex gap-2">
                              <input
                                className={inputClass}
                                placeholder="Topic / Question (e.g. How to rename a thread)"
                                value={faq.question}
                                onChange={(e) => {
                                  const list = [...(section.faqLikeList?.items || [])];
                                  list[fIdx] = { ...faq, question: e.target.value };
                                  updateSection(idx, { faqLikeList: { ...section.faqLikeList, items: list } });
                                }}
                              />
                              <button
                                type="button"
                                className={cmsRemoveLinkClass}
                                onClick={() => {
                                  const list = [...(section.faqLikeList?.items || [])];
                                  list.splice(fIdx, 1);
                                  updateSection(idx, { faqLikeList: { ...section.faqLikeList, items: list } });
                                }}
                              >
                                X
                              </button>
                            </div>
                            <textarea
                              className={`${inputClass} min-h-[60px] text-xs`}
                              placeholder="Answers / steps (one per line)"
                              value={faq.answers.join("\n")}
                              onChange={(e) => {
                                const list = [...(section.faqLikeList?.items || [])];
                                list[fIdx] = { ...faq, answers: e.target.value.split("\n").filter(Boolean) };
                                updateSection(idx, { faqLikeList: { ...section.faqLikeList, items: list } });
                              }}
                            />
                          </div>
                        ))}
                        <button
                          type="button"
                          className="text-xs text-[#767EF6] hover:underline font-medium"
                          onClick={() => {
                            const list = [...(section.faqLikeList?.items || []), { question: "", answers: [] }];
                            updateSection(idx, { faqLikeList: { ...section.faqLikeList, items: list } });
                          }}
                        >
                          + Add Q&A Item
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="text-xs text-[#767EF6] hover:underline font-medium"
                      onClick={() => updateSection(idx, { faqLikeList: { title: "Rename and Delete", items: [{ question: "", answers: [] }] } })}
                    >
                      + Add Rename and Delete / Guide List
                    </button>
                  )}
                </div>

                {/* Best Way To Use */}
                <div className="p-3 rounded border border-[var(--cms-border)] bg-[var(--cms-surface-subtle)]">
                  <div className="flex items-center justify-between mb-2">
                    <label className={labelClass}>Best Way To Use (Real Workflows)</label>
                    {section.bestWayToUse && (
                      <button
                        type="button"
                        className={cmsRemoveLinkClass}
                        onClick={() => updateSection(idx, { bestWayToUse: undefined })}
                      >
                        Remove Subheading
                      </button>
                    )}
                  </div>
                  {section.bestWayToUse ? (
                    <div className="space-y-3">
                      <div>
                        <label className="text-[11px] text-[var(--cms-text-muted)]">Subheading Title</label>
                        <input
                          className={inputClass}
                          placeholder="e.g. Best way to use threads in real workflows"
                          value={section.bestWayToUse?.title || ""}
                          onChange={(e) => updateSection(idx, { bestWayToUse: { ...section.bestWayToUse, title: e.target.value } })}
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-[var(--cms-text-muted)]">Paragraphs (one per line)</label>
                        <textarea
                          className={`${inputClass} min-h-[80px] text-xs`}
                          placeholder="Paragraphs (one per line)"
                          value={section.bestWayToUse?.body?.join("\n") || ""}
                          onChange={(e) => updateSection(idx, { bestWayToUse: { ...section.bestWayToUse, body: e.target.value.split("\n").filter(Boolean) } })}
                        />
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="text-xs text-[#767EF6] hover:underline font-medium"
                      onClick={() => updateSection(idx, { bestWayToUse: { title: "Best way to use threads in real workflows", body: [] } })}
                    >
                      + Add "Best Way To Use" Box
                    </button>
                  )}
                </div>

                {/* Trust / Performance Positioning */}
                <div className="p-3 rounded border border-[var(--cms-border)] bg-[var(--cms-surface-subtle)]">
                  <div className="flex items-center justify-between mb-2">
                    <label className={labelClass}>Trust & Performance Positioning</label>
                    {section.trustPositioning && (
                      <button
                        type="button"
                        className={cmsRemoveLinkClass}
                        onClick={() => updateSection(idx, { trustPositioning: undefined })}
                      >
                        Remove Subheading
                      </button>
                    )}
                  </div>
                  {section.trustPositioning ? (
                    <div className="space-y-3">
                      <div className="grid gap-2 md:grid-cols-2">
                        <div>
                          <label className="text-[11px] text-[var(--cms-text-muted)]">Subheading Title</label>
                          <input
                            className={inputClass}
                            placeholder="e.g. Trust and Performance Positioning"
                            value={section.trustPositioning?.title || ""}
                            onChange={(e) => updateSection(idx, { trustPositioning: { ...section.trustPositioning, title: e.target.value } })}
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-[var(--cms-text-muted)]">Subtitle (optional)</label>
                          <input
                            className={inputClass}
                            placeholder="Subtitle (optional)"
                            value={section.trustPositioning?.subtitle || ""}
                            onChange={(e) => updateSection(idx, { trustPositioning: { ...section.trustPositioning, subtitle: e.target.value } })}
                          />
                        </div>
                      </div>
                      <div>
                        <label className="text-[11px] text-[var(--cms-text-muted)]">Paragraphs (one per line)</label>
                        <textarea
                          className={`${inputClass} min-h-[80px] text-xs`}
                          placeholder="Paragraphs (one per line)"
                          value={section.trustPositioning?.body?.join("\n") || ""}
                          onChange={(e) => updateSection(idx, { trustPositioning: { ...section.trustPositioning, body: e.target.value.split("\n").filter(Boolean) } })}
                        />
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="text-xs text-[#767EF6] hover:underline font-medium"
                      onClick={() => updateSection(idx, { trustPositioning: { title: "Trust and Performance Positioning", body: [] } })}
                    >
                      + Add Trust & Performance Positioning
                    </button>
                  )}
                </div>

                {/* Metrics List */}
                <div className="p-3 rounded border border-[var(--cms-border)] bg-[var(--cms-surface-subtle)]">
                  <div className="flex items-center justify-between mb-2">
                    <label className={labelClass}>Metrics List (What Each Metric Tells You)</label>
                    {section.metricsList && (
                      <button
                        type="button"
                        className={cmsRemoveLinkClass}
                        onClick={() => updateSection(idx, { metricsList: undefined })}
                      >
                        Remove Subheading
                      </button>
                    )}
                  </div>
                  {section.metricsList ? (
                    <div className="space-y-3">
                      <div>
                        <label className="text-[11px] text-[var(--cms-text-muted)]">Subheading Title</label>
                        <input
                          className={inputClass}
                          placeholder="e.g. What Each Metric Tells You and Why It Matters"
                          value={section.metricsList?.title || ""}
                          onChange={(e) => updateSection(idx, { metricsList: { ...section.metricsList, title: e.target.value } })}
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[11px] text-[var(--cms-text-muted)]">Metrics</label>
                        {(section.metricsList?.items || []).map((m, mIdx) => (
                          <div key={mIdx} className="p-2 border border-[var(--cms-border)] rounded space-y-2">
                            <div className="flex gap-2">
                              <input
                                className={inputClass}
                                placeholder="Metric Title (e.g. Net Profit)"
                                value={m.title}
                                onChange={(e) => {
                                  const list = [...(section.metricsList?.items || [])];
                                  list[mIdx] = { ...m, title: e.target.value };
                                  updateSection(idx, { metricsList: { ...section.metricsList, items: list } });
                                }}
                              />
                              <button
                                type="button"
                                className={cmsRemoveLinkClass}
                                onClick={() => {
                                  const list = [...(section.metricsList?.items || [])];
                                  list.splice(mIdx, 1);
                                  updateSection(idx, { metricsList: { ...section.metricsList, items: list } });
                                }}
                              >
                                X
                              </button>
                            </div>
                            <input
                              className={inputClass}
                              placeholder="Bullet description"
                              value={m.bullet}
                              onChange={(e) => {
                                const list = [...(section.metricsList?.items || [])];
                                list[mIdx] = { ...m, bullet: e.target.value };
                                updateSection(idx, { metricsList: { ...section.metricsList, items: list } });
                              }}
                            />
                            <textarea
                              className={`${inputClass} min-h-[50px] text-xs`}
                              placeholder="Why it matters description"
                              value={m.whyItMatters}
                              onChange={(e) => {
                                const list = [...(section.metricsList?.items || [])];
                                list[mIdx] = { ...m, whyItMatters: e.target.value };
                                updateSection(idx, { metricsList: { ...section.metricsList, items: list } });
                              }}
                            />
                          </div>
                        ))}
                        <button
                          type="button"
                          className="text-xs text-[#767EF6] hover:underline font-medium"
                          onClick={() => {
                            const list = [...(section.metricsList?.items || []), { title: "", bullet: "", whyItMatters: "" }];
                            updateSection(idx, { metricsList: { ...section.metricsList, items: list } });
                          }}
                        >
                          + Add Metric Item
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="text-xs text-[#767EF6] hover:underline font-medium"
                      onClick={() => updateSection(idx, { metricsList: { title: "What Each Metric Tells You and Why It Matters", items: [{ title: "", bullet: "", whyItMatters: "" }] } })}
                    >
                      + Add Metrics List
                    </button>
                  )}
                </div>

                {/* User Types */}
                <div className="p-3 rounded border border-[var(--cms-border)] bg-[var(--cms-surface-subtle)]">
                  <div className="flex items-center justify-between mb-2">
                    <label className={labelClass}>User Types (Who Can Use)</label>
                    {section.userTypes && (
                      <button
                        type="button"
                        className={cmsRemoveLinkClass}
                        onClick={() => updateSection(idx, { userTypes: undefined })}
                      >
                        Remove Subheading
                      </button>
                    )}
                  </div>
                  {section.userTypes ? (
                    <div className="space-y-3">
                      <div>
                        <label className="text-[11px] text-[var(--cms-text-muted)]">Subheading Title</label>
                        <input
                          className={inputClass}
                          placeholder="e.g. Type of Users Who Can Use PineGen AI"
                          value={section.userTypes?.title || ""}
                          onChange={(e) => updateSection(idx, { userTypes: { ...section.userTypes, title: e.target.value } })}
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[11px] text-[var(--cms-text-muted)]">User Type Cards</label>
                        {(section.userTypes?.items || []).map((ut, uIdx) => (
                          <div key={uIdx} className="flex gap-2">
                            <input
                              className={inputClass}
                              placeholder="Title (e.g. Beginners)"
                              value={ut.title}
                              onChange={(e) => {
                                const list = [...(section.userTypes?.items || [])];
                                list[uIdx] = { ...ut, title: e.target.value };
                                updateSection(idx, { userTypes: { ...section.userTypes, items: list } });
                              }}
                            />
                            <input
                              className={inputClass}
                              placeholder="Description"
                              value={ut.description}
                              onChange={(e) => {
                                const list = [...(section.userTypes?.items || [])];
                                list[uIdx] = { ...ut, description: e.target.value };
                                updateSection(idx, { userTypes: { ...section.userTypes, items: list } });
                              }}
                            />
                            <button
                              type="button"
                              className={cmsRemoveLinkClass}
                              onClick={() => {
                                const list = [...(section.userTypes?.items || [])];
                                list.splice(uIdx, 1);
                                updateSection(idx, { userTypes: { ...section.userTypes, items: list } });
                              }}
                            >
                              X
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          className="text-xs text-[#767EF6] hover:underline font-medium"
                          onClick={() => {
                            const list = [...(section.userTypes?.items || []), { title: "", description: "" }];
                            updateSection(idx, { userTypes: { ...section.userTypes, items: list } });
                          }}
                        >
                          + Add User Type
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="text-xs text-[#767EF6] hover:underline font-medium"
                      onClick={() => updateSection(idx, { userTypes: { title: "Type of Users Who Can Use PineGen AI", items: [{ title: "", description: "" }] } })}
                    >
                      + Add User Types Block
                    </button>
                  )}
                </div>

                {/* Core Benefits / Why Is It Useful */}
                <div className="p-3 rounded border border-[var(--cms-border)] bg-[var(--cms-surface-subtle)]">
                  <div className="flex items-center justify-between mb-2">
                    <label className={labelClass}>Why Is It Useful / Core Benefits (Checkmark List)</label>
                    {section.whyIsItUseful && (
                      <button
                        type="button"
                        className={cmsRemoveLinkClass}
                        onClick={() => updateSection(idx, { whyIsItUseful: undefined })}
                      >
                        Remove Subheading
                      </button>
                    )}
                  </div>
                  {section.whyIsItUseful ? (
                    <div className="space-y-3">
                      <div className="grid gap-2 md:grid-cols-2">
                        <div>
                          <label className="text-[11px] text-[var(--cms-text-muted)]">Subheading Title</label>
                          <input
                            className={inputClass}
                            placeholder="e.g. Core Benefits or Why thread management is useful"
                            value={section.whyIsItUseful?.title || ""}
                            onChange={(e) => updateSection(idx, { whyIsItUseful: { ...section.whyIsItUseful, title: e.target.value } })}
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-[var(--cms-text-muted)]">Subheading Subtitle</label>
                          <input
                            className={inputClass}
                            placeholder="Subtitle (optional)"
                            value={section.whyIsItUseful?.subtitle || ""}
                            onChange={(e) => updateSection(idx, { whyIsItUseful: { ...section.whyIsItUseful, subtitle: e.target.value } })}
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[11px] text-[var(--cms-text-muted)]">Benefit Items</label>
                        {(section.whyIsItUseful?.items || []).map((item, bIdx) => (
                          <div key={bIdx} className="flex gap-2">
                            <input
                              className={inputClass}
                              placeholder="Benefit Title"
                              value={item.title}
                              onChange={(e) => {
                                const items = [...(section.whyIsItUseful?.items || [])];
                                items[bIdx] = { ...item, title: e.target.value };
                                updateSection(idx, { whyIsItUseful: { ...section.whyIsItUseful, items } });
                              }}
                            />
                            <input
                              className={inputClass}
                              placeholder="Benefit Description"
                              value={item.description}
                              onChange={(e) => {
                                const items = [...(section.whyIsItUseful?.items || [])];
                                items[bIdx] = { ...item, description: e.target.value };
                                updateSection(idx, { whyIsItUseful: { ...section.whyIsItUseful, items } });
                              }}
                            />
                            <button
                              type="button"
                              className={cmsRemoveLinkClass}
                              onClick={() => {
                                const items = [...(section.whyIsItUseful?.items || [])];
                                items.splice(bIdx, 1);
                                updateSection(idx, { whyIsItUseful: { ...section.whyIsItUseful, items } });
                              }}
                            >
                              X
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          className="text-xs text-[#767EF6] hover:underline font-medium"
                          onClick={() => {
                            const items = [...(section.whyIsItUseful?.items || []), { title: "", description: "" }];
                            updateSection(idx, { whyIsItUseful: { ...section.whyIsItUseful, items } });
                          }}
                        >
                          + Add Benefit
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="text-xs text-[#767EF6] hover:underline font-medium"
                      onClick={() => updateSection(idx, { whyIsItUseful: { title: "Core Benefits", items: [{ title: "", description: "" }] } })}
                    >
                      + Add "Why Is It Useful" Block
                    </button>
                  )}
                </div>

                {/* Steps */}
                <div className="p-3 rounded border border-[var(--cms-border)] bg-[var(--cms-surface-subtle)]">
                  <div className="flex items-center justify-between mb-2">
                    <label className={labelClass}>Steps Timeline (How It Works)</label>
                    {(section.stepsTitle !== undefined || section.stepsSubtitle !== undefined || section.steps !== undefined) && (
                      <button
                        type="button"
                        className={cmsRemoveLinkClass}
                        onClick={() => updateSection(idx, { stepsTitle: undefined, stepsSubtitle: undefined, steps: undefined })}
                      >
                        Remove Subheading
                      </button>
                    )}
                  </div>
                  {(section.stepsTitle !== undefined || section.stepsSubtitle !== undefined || section.steps !== undefined) ? (
                    <div className="space-y-3">
                      <div className="grid gap-2 md:grid-cols-2">
                        <div>
                          <label className="text-[11px] text-[var(--cms-text-muted)]">Subheading Title</label>
                          <input
                            className={inputClass}
                            placeholder="e.g. How It Works"
                            value={section.stepsTitle || ""}
                            onChange={(e) => updateSection(idx, { stepsTitle: e.target.value })}
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-[var(--cms-text-muted)]">Subheading Subtitle</label>
                          <input
                            className={inputClass}
                            placeholder="Subtitle (optional)"
                            value={section.stepsSubtitle || ""}
                            onChange={(e) => updateSection(idx, { stepsSubtitle: e.target.value })}
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[11px] text-[var(--cms-text-muted)]">Steps</label>
                        {(section.steps || []).map((step, sIdx) => (
                          <div key={sIdx} className="grid gap-2 md:grid-cols-3 p-2 border border-[var(--cms-border)] rounded">
                            <input
                              className={inputClass}
                              placeholder="Step Title"
                              value={step.title}
                              onChange={(e) => {
                                const steps = [...(section.steps || [])];
                                steps[sIdx] = { ...step, title: e.target.value };
                                updateSection(idx, { steps });
                              }}
                            />
                            <input
                              className={inputClass}
                              placeholder="Step Description"
                              value={step.description}
                              onChange={(e) => {
                                const steps = [...(section.steps || [])];
                                steps[sIdx] = { ...step, description: e.target.value };
                                updateSection(idx, { steps });
                              }}
                            />
                            <div className="flex gap-2">
                              <input
                                className={inputClass}
                                placeholder="Image URL"
                                value={step.imageUrl || ""}
                                onChange={(e) => {
                                  const steps = [...(section.steps || [])];
                                  steps[sIdx] = { ...step, imageUrl: e.target.value };
                                  updateSection(idx, { steps });
                                }}
                              />
                              <button
                                type="button"
                                className={cmsRemoveLinkClass}
                                onClick={() => {
                                  const steps = [...(section.steps || [])];
                                  steps.splice(sIdx, 1);
                                  updateSection(idx, { steps });
                                }}
                              >
                                X
                              </button>
                            </div>
                          </div>
                        ))}
                        <button
                          type="button"
                          className="text-xs text-[#767EF6] hover:underline font-medium"
                          onClick={() => {
                            const steps = [...(section.steps || []), { title: "", description: "", imageUrl: "" }];
                            updateSection(idx, { steps });
                          }}
                        >
                          + Add Step
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="text-xs text-[#767EF6] hover:underline font-medium"
                      onClick={() => updateSection(idx, { stepsTitle: "How It Works", steps: [{ title: "", description: "", imageUrl: "" }] })}
                    >
                      + Add Steps Timeline
                    </button>
                  )}
                </div>
                
                {/* How To Use It */}
                <div className="p-3 rounded border border-[var(--cms-border)] bg-[var(--cms-surface-subtle)]">
                  <div className="flex items-center justify-between mb-2">
                    <label className={labelClass}>How To Use It (Text Layout)</label>
                    {section.howToUseIt && (
                      <button
                        type="button"
                        className={cmsRemoveLinkClass}
                        onClick={() => updateSection(idx, { howToUseIt: undefined })}
                      >
                        Remove Subheading
                      </button>
                    )}
                  </div>
                  {section.howToUseIt ? (
                    <div className="space-y-3">
                      <div>
                        <label className="text-[11px] text-[var(--cms-text-muted)]">Subheading Title</label>
                        <input
                          className={inputClass}
                          placeholder="e.g. How to Use It"
                          value={section.howToUseIt?.title || ""}
                          onChange={(e) => updateSection(idx, { howToUseIt: { ...section.howToUseIt, title: e.target.value } })}
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-[var(--cms-text-muted)]">Paragraphs (one per line)</label>
                        <textarea
                          className={`${inputClass} min-h-[80px] text-xs`}
                          placeholder="Paragraphs (one per line)"
                          value={section.howToUseIt?.body?.join("\n") || ""}
                          onChange={(e) => updateSection(idx, { howToUseIt: { ...section.howToUseIt, body: e.target.value.split("\n").filter(Boolean) } })}
                        />
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="text-xs text-[#767EF6] hover:underline font-medium"
                      onClick={() => updateSection(idx, { howToUseIt: { title: "How to Use It", body: [] } })}
                    >
                      + Add "How To Use It" Box
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </CmsCollapsibleSection>
    </div>
  );
}
