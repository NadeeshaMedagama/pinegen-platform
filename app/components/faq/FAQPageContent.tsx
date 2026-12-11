"use client";

import React, { useState, useEffect, useRef } from "react";
import { sendGTMEvent } from "@next/third-parties/google";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import { useLocalizedRoute } from "@/app/lib/useLocalizedRoute";
import { getInitialFaqCategorySlug } from "@/lib/faq/initialFaqCategory";
import TradingStrategy from "../landing/tradingStrategy";
import StartBuilding from "../landing/startBuilding";
import FaqAccordionItem from "./FaqAccordionItem";

interface FAQCategory {
  id: number;
  name: string;
  slug: string;
  order?: number;
}

interface FAQItem {
  id: number;
  documentId?: string;
  question: string;
  answer: string;
  order?: number | null;
  category?: FAQCategory;
}

interface FAQData {
  categories: FAQCategory[];
  faqsByCategory: Record<string, FAQItem[]>;
}

function getInitialSelectedCategory(data: FAQData | null | undefined): string {
  return getInitialFaqCategorySlug(data) ?? "";
}

interface FAQPageContentProps {
  /** When provided (e.g. from SSR), used as initial data and no client fetch. */
  initialData?: FAQData | null;
  /** CMS locale for client-side refetch (e.g. us, uk, en). */
  cmsLocale?: string;
  pageTitle?: string;
  introText?: string;
  introLinkLabel?: string;
  introLinkHref?: string;
  contactHref?: string;
  contactCtaTitle?: string;
  contactCtaDescription?: string;
  contactCtaButtonLabel?: string;
  startBuildingSectionTitle?: string;
  startBuildingSectionDescription?: string;
  startBuildingSectionCtaText?: string;
}

const DEFAULT_INTRO =
  "These are the most commonly asked questions about PineGen AI. Can't find what you are looking for?";

function LinkedIntroText({
  text,
  linkLabel,
  href,
}: {
  text: string;
  linkLabel: string;
  href: string;
}) {
  const trimmedLabel = linkLabel.trim();
  const trimmedHref = href.trim();
  if (!trimmedLabel || !trimmedHref) return <>{text}</>;

  const index = text.indexOf(trimmedLabel);
  const isExternal = /^https?:\/\//i.test(trimmedHref);

  const linkProps = {
    href: trimmedHref,
    className:
      "underline text-[#F5F5F5] hover:text-[#5A63D4] transition-colors focus:outline-none focus:ring-2 focus:ring-[#767EF6] focus:ring-offset-2 focus:ring-offset-[#191919] rounded",
  };

  const link = isExternal ? (
    <a {...linkProps} target="_blank" rel="noopener noreferrer">
      {trimmedLabel}
    </a>
  ) : (
    <Link {...linkProps}>
      {trimmedLabel}
    </Link>
  );

  if (index === -1) {
    return (
      <>
        {text} {link}
      </>
    );
  }

  const before = text.slice(0, index);
  const after = text.slice(index + trimmedLabel.length);

  return (
    <>
      {before}
      {link}
      {after}
    </>
  );
}

export const FAQPageContent: React.FC<FAQPageContentProps> = ({
  initialData,
  cmsLocale = "en",
  pageTitle,
  introText,
  introLinkLabel,
  introLinkHref,
  contactHref = "/help-center/contact-us",
  contactCtaTitle,
  contactCtaDescription,
  contactCtaButtonLabel,
  startBuildingSectionTitle,
  startBuildingSectionDescription,
  startBuildingSectionCtaText,
}) => {
  useEffect(() => {
    // --- GOOGLE ANALYTICS: Event Tracking ---
    try {
      sendGTMEvent({
        event: "page_view_manual",
        page_name: "faq",
      });
    } catch (error) {
      console.debug("GTM event error:", error);
    }
  }, []);

  const [faqData, setFaqData] = useState<FAQData | null>(initialData ?? null);
  const [loading, setLoading] = useState(!initialData);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>(() =>
    getInitialSelectedCategory(initialData ?? null),
  );
  const [openItems, setOpenItems] = useState<Set<number>>(new Set());
  const hasFetchedRef = useRef(false);

  // Sync from initialData when it becomes available (e.g. after hydration)
  useEffect(() => {
    if (initialData) {
      setFaqData(initialData);
      setLoading(false);
      setError(null);
      setSelectedCategory(
        (prev) => prev || getInitialSelectedCategory(initialData),
      );
      return;
    }
  }, [initialData]);

  // Fetch only when we have no data at all (no initialData and no existing faqData)
  useEffect(() => {
    if (initialData) return;
    if (faqData && Object.keys(faqData.faqsByCategory || {}).length > 0) return;
    if (hasFetchedRef.current) return;

    hasFetchedRef.current = true;

    const fetchFAQs = async () => {
      try {
        setLoading(true);
        const response = await fetch(
          `/api/faq?locale=${encodeURIComponent(cmsLocale)}`,
          {
            cache: "no-store",
            headers: { "Cache-Control": "no-cache" },
          },
        );
        if (!response.ok) throw new Error("Failed to fetch FAQs");
        const data = await response.json();
        if (process.env.NODE_ENV === "development") {
          console.log("[FAQ Component] Received data:", {
            categories: data.categories?.length || 0,
            faqsByCategory: Object.keys(data.faqsByCategory || {}).map(
              (key) => ({
                category: key,
                count: data.faqsByCategory[key]?.length || 0,
              }),
            ),
          });
        }
        setFaqData(data);
        setError(null);
        if (data.categories?.length > 0) {
          let firstCategoryWithFaqs = data.categories.find(
            (cat: FAQCategory) => {
              const faqs = data.faqsByCategory?.[cat.slug];
              return faqs && faqs.length > 0;
            },
          );
          if (!firstCategoryWithFaqs)
            firstCategoryWithFaqs = data.categories[0];
          if (firstCategoryWithFaqs) {
            setSelectedCategory(firstCategoryWithFaqs.slug);
            setOpenItems(new Set());
          }
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to load FAQs");
        console.error("Error fetching FAQs:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchFAQs();
  }, [initialData, faqData, cmsLocale]);

  const toggleItem = (itemId: number) => {
    setOpenItems((prev) => {
      // If the clicked item is already open, close it
      if (prev.has(itemId)) {
        return new Set();
      }
      // Otherwise, close all others and open only this one
      return new Set([itemId]);
    });
  };

  const handleCategoryChange = (categorySlug: string) => {
    setSelectedCategory(categorySlug);
    // Close all items when switching categories (keep collapsed)
    setOpenItems(new Set());
  };

  const { getLocalizedRoute } = useLocalizedRoute();

  // Ensure we have a selected category if FAQs exist
  // This hook MUST be called before any conditional returns
  useEffect(() => {
    if (
      faqData &&
      !selectedCategory &&
      faqData.categories &&
      faqData.categories.length > 0
    ) {
      // Find first category that has FAQs
      const categoryWithFaqs = faqData.categories.find((cat) => {
        const faqs = faqData.faqsByCategory?.[cat.slug];
        return faqs && faqs.length > 0;
      });

      if (categoryWithFaqs) {
        setSelectedCategory(categoryWithFaqs.slug);
        // Keep all FAQs collapsed by default
        setOpenItems(new Set());
      } else if (faqData.categories.length > 0) {
        // If no category has FAQs, just select the first category
        setSelectedCategory(faqData.categories[0].slug);
        setOpenItems(new Set());
      }
    }
  }, [faqData, selectedCategory]);

  // Only show loading when we have no data (avoids flash when re-renders or hydration set loading briefly)
  if (loading && !faqData) {
    return (
      <div className="min-h-screen bg-[#191919] text-[#F5F5F5] flex items-center justify-center px-4">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#767EF6] mx-auto mb-4"></div>
          <p className="text-lg">Loading FAQs...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#191919] text-[#F5F5F5] flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <p className="text-red-400 text-lg mb-4">Error: {error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-2 bg-[#767EF6] text-white rounded-full hover:bg-[#5A63D4] transition-colors focus:outline-none focus:ring-2 focus:ring-[#767EF6] focus:ring-offset-2 focus:ring-offset-[#191919]"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!faqData) {
    return (
      <div className="min-h-screen bg-[#191919] text-[#F5F5F5] flex items-center justify-center px-4">
        <div className="text-center">
          <p className="text-lg">No FAQs available at the moment.</p>
        </div>
      </div>
    );
  }

  // If no FAQs at all
  if (
    !faqData.faqsByCategory ||
    Object.keys(faqData.faqsByCategory).length === 0
  ) {
    return (
      <div className="min-h-screen bg-[#191919] text-[#F5F5F5] flex items-center justify-center px-4">
        <div className="text-center">
          <p className="text-lg">No FAQs available at the moment.</p>
        </div>
      </div>
    );
  }


  const currentCategoryFaqs = faqData.faqsByCategory?.[selectedCategory] || [];
  const resolvedIntroLinkLabel =
    introLinkLabel?.trim() || "Chat to our friendly team!";

  let resolvedIntroLinkHref = introLinkHref?.trim() || contactHref;
  // Make the link geo-aware if it's an internal path
  if (resolvedIntroLinkHref && !/^https?:\/\//i.test(resolvedIntroLinkHref)) {
    resolvedIntroLinkHref = getLocalizedRoute(resolvedIntroLinkHref);
  }

  const resolvedIntroText = introText?.trim() || DEFAULT_INTRO;

  return (
    <div className="min-h-screen bg-[#191919] text-[#F5F5F5]">
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 md:py-16 lg:py-20 mt-20">
        {/* Title Section */}
        <section
          className="text-center mb-8 sm:mb-12"
          aria-labelledby="faq-title"
        >
          <h1
            id="faq-title"
            className="text-3xl sm:text-4xl md:text-4xl font-extrabold mb-4 sm:mb-6 text-white"
          >
            {pageTitle?.trim() || "FAQ"}
          </h1>
          <p className="text-base font-semibold sm:text-lg md:text-xl text-[#F5F5F5]/90 mb-6 sm:mb-8 max-w-2xl mx-auto px-2">
            <LinkedIntroText
              text={resolvedIntroText}
              linkLabel={resolvedIntroLinkLabel}
              href={resolvedIntroLinkHref}
            />
          </p>
        </section>

        {/* Category Filter Buttons */}
        {faqData.categories && faqData.categories.length > 0 && (
          <section className="mb-10 md:mb-28" aria-label="FAQ Categories">
            <div
              className="flex flex-wrap gap-3 sm:gap-4 justify-center"
              role="tablist"
            >
              {faqData.categories.map((category) => {
                const isSelected = selectedCategory === category.slug;
                return (
                  <button
                    key={category.id}
                    onClick={() => handleCategoryChange(category.slug)}
                    role="tab"
                    aria-selected={isSelected}
                    aria-controls={`faq-category-${category.slug}`}
                    className={`px-6 sm:px-8 py-2.5 sm:py-3 rounded-full text-sm sm:text-base font-semibold transition-all duration-200 min-w-[140px] sm:min-w-[160px] text-center ${isSelected
                      ? "bg-[#767EF6] text-black scale-105"
                      : "bg-transparent border-2 border-[#767EF6] text-[#767EF6] hover:bg-[#232325]"
                      }`}
                  >
                    {category.name}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* FAQ Accordion Section */}
        <section
          className="space-y-3 sm:space-y-4"
          aria-label="Frequently Asked Questions"
          id={`faq-category-${selectedCategory}`}
          role="tabpanel"
        >
          {currentCategoryFaqs.length === 0 ? (
            <div className="text-center py-12" role="status" aria-live="polite">
              <p className="text-[#F5F5F5]/70 text-base sm:text-lg">
                No FAQs available for this category.
              </p>
            </div>
          ) : (
            currentCategoryFaqs.map((faq) => {
              const isOpen = openItems.has(faq.id);
              const faqId = `faq-${faq.id}`;
              const answerId = `answer-${faq.id}`;
              return (
                <FaqAccordionItem
                  key={faq.id}
                  id={faqId}
                  isOpen={isOpen}
                  onToggle={() => toggleItem(faq.id)}
                  question={faq.question}
                  questionProps={{
                    "data-faq-question": true,
                    id: `${faqId}-question`,
                  }}
                >
                  {/* Answer content stays in DOM for crawlability; visibility is toggled via CSS */}
                  <div id={answerId}>
                    <FAQAnswerContent content={faq.answer || ""} />
                  </div>
                </FaqAccordionItem>
              );
            })
          )}
        </section>

        {/* Still Have Question Section */}
        <section className="mt-20  md:mt-40">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 md:gap-8">
            <div className="flex-1">
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4">
                {contactCtaTitle?.trim() || "Still have question?"}
              </h2>
              <p className="text-base sm:text-lg text-[#F5F5F5]/90 leading-relaxed">
                {contactCtaDescription?.trim() ||
                  "If you have any questions or need further information, don't hesitate to contact us. We are here to help you!"}
              </p>
            </div>
            <div className="flex-shrink-0">
              <Link
                href={contactHref}
                className="inline-block px-6 py-2 bg-[#3541ED] hover:bg-[#1d26a5] text-white font-semibold rounded-[50px] transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[#3B82F6] focus:ring-offset-2 focus:ring-offset-[#191919]"
              >
                {contactCtaButtonLabel?.trim() || "Get in Touch"}
              </Link>
            </div>
          </div>
        </section>
        <section className="mt-20 md:mt-32">
          <StartBuilding
            quoteKey="default"
            titleOverride={startBuildingSectionTitle}
            descriptionOverride={startBuildingSectionDescription}
            buttonTextOverride={startBuildingSectionCtaText}
          />
        </section>
      </main>
    </div>
  );
};

// Component to render FAQ answer with support for internal links and HTML
const FAQAnswerContent: React.FC<{ content: string }> = ({ content }) => {
  if (!content) return null;

  // Function to process HTML content and convert links
  const processContent = (htmlContent: string) => {
    let processed = htmlContent;

    // Convert HTML links to markdown format [text](url)
    processed = processed.replace(
      /<a\s+(?:[^>]*?\s+)?href=(["'])(.*?)\1[^>]*?>(.*?)<\/a>/gi,
      (match, quote, url, text) => {
        // Clean the text of any remaining HTML
        const cleanText = text.replace(/<[^>]*>/g, "").trim();
        return `[${cleanText}](${url})`;
      },
    );

    // Remove script tags and other dangerous HTML
    processed = processed.replace(
      /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
      "",
    );
    processed = processed.replace(
      /<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi,
      "",
    );
    processed = processed.replace(/<iframe\b[^>]*>.*?<\/iframe>/gi, "");

    // Replace HTML entities
    processed = processed
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&apos;/g, "'");

    return processed;
  };

  const processedContent = processContent(content);

  // Check if content is a URL (starts with http/https)
  const isUrl = /^https?:\/\//i.test(content.trim());

  // If content is just a URL, convert it to markdown link
  const markdownContent = isUrl ? `[${content}](${content})` : processedContent;

  return (
    <div className="text-[#F5F5F5]/90 leading-relaxed text-sm sm:text-base font-semibold">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw]}
        components={{
          p: (props) => (
            <p
              {...props}
              className="mb-3 text-[#F5F5F5]/90 font-semibold last:mb-0"
            />
          ),
          ul: (props) => (
            <ul
              {...props}
              className="list-disc ml-4 sm:ml-6 mb-3 text-[#F5F5F5]/90 font-semibold space-y-1"
            />
          ),
          ol: (props) => (
            <ol
              {...props}
              className="list-decimal ml-4 sm:ml-6 mb-3 text-[#F5F5F5]/90 font-semibold space-y-1"
            />
          ),
          li: (props) => (
            <li {...props} className="mb-1 text-[#F5F5F5]/90 font-semibold" />
          ),
          strong: (props) => (
            <strong {...props} className="font-semibold text-[#F5F5F5]" />
          ),
          em: (props) => <em {...props} className="italic text-[#F5F5F5]/90" />,
          a: ({ href, children, ...props }) => {
            if (!href) return <span {...props}>{children}</span>;

            // Check if it's an internal link (starts with / or is a relative path)
            const isInternalLink =
              href.startsWith("/") ||
              (!href.startsWith("http://") &&
                !href.startsWith("https://") &&
                !href.startsWith("mailto:") &&
                !href.startsWith("#"));

            // Handle internal links with Next.js Link
            if (isInternalLink) {
              // Remove leading slash if present for route matching
              const route = href.startsWith("/") ? href : `/${href}`;

              return (
                <Link
                  href={route}
                  className="text-[#767EF6] hover:text-[#5A63D4] hover:underline transition-colors"
                  {...props}
                >
                  {children}
                </Link>
              );
            }

            // Handle external links
            const safeHref =
              href && !/^https?:\/\//i.test(href) ? `https://${href}` : href;

            return (
              <a
                href={safeHref}
                className="text-[#767EF6] hover:text-[#5A63D4] hover:underline transition-colors"
                target="_blank"
                rel="noopener noreferrer"
                {...props}
              >
                {children}
              </a>
            );
          },
          code: ({ className, children, ...props }) => {
            const isInline = !className || !className.includes("language-");

            if (isInline) {
              return (
                <code
                  {...props}
                  className="bg-[#2D2C2C] px-2 py-1 rounded text-xs sm:text-sm font-mono text-[#F5F5F5] break-words"
                >
                  {children}
                </code>
              );
            }

            return (
              <code
                {...props}
                className="block bg-[#2D2C2C] p-3 sm:p-4 rounded text-xs sm:text-sm font-mono text-[#F5F5F5] overflow-x-auto my-3"
              >
                {children}
              </code>
            );
          },
          blockquote: (props) => (
            <blockquote
              {...props}
              className="border-l-4 border-[#767EF6]/50 pl-3 sm:pl-4 italic my-3 text-[#F5F5F5]/80"
            />
          ),
        }}
      >
        {markdownContent}
      </ReactMarkdown>
    </div>
  );
};

export default FAQPageContent;
