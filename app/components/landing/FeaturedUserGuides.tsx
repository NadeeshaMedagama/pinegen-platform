"use client";

import getConfig from "@/app/utils/config";
import {
  getPostModifiedDate,
  getPostPublishDate,
} from "@/app/lib/resourceDates";
import { LazyMotion, domAnimation, m } from "framer-motion";
import { useTranslations } from "next-intl";
import React, { useEffect, useRef, useState, useCallback, use } from "react";
import BlogCard from "../BlogCard";
import { ChevronLeft, ChevronRight } from "lucide-react";
import GhostBtn from "../GhostBtn";
import ROUTES from "@/lib/routes";
import { usePathname } from "next/navigation";
import { useLocalizedRoute } from "@/app/lib/useLocalizedRoute";

interface BlogPost {
  id: number | string;
  isSkeleton?: boolean;
  attributes: {
    title: string;
    slug: string | null;
    phoneView?: { data: { attributes: { url: string } } };
    phoneViewAlt?: string;
    description: string;
    publishedAt: string;
    createdAt?: string;
    updatedAt?: string;
    metaauthor?: string;
    Types?: string | string[];
    category?: string | { name: string };
  };
}



const DEFAULT_FEATURE_GUIDES: BlogPost[] = [
  {
    id: "1",
    isSkeleton: false,
    attributes: {
      title: "Visualizing Custom Data in TradingView with Pine Script",
      slug: "visualizing-custom-data-in-tradingview",
      description: "Learn how to visualize external and custom datasets in TradingView using Pine Script v6 to build dynamic trading charts.",
      publishedAt: "2026-01-15",
      metaauthor: "PineGen AI",
      phoneViewAlt: "Visualizing Custom Data in TradingView with Pine Script",
      Types: "pinegen-ai-blogs",
      category: "pinegen-ai-blogs",
    },
  },
  {
    id: "2",
    isSkeleton: false,
    attributes: {
      title: "Best No-Code Pine Script Generation Tool: A Real-User In-Depth Perspective",
      slug: "best-no-code-pine-script-generation-tool-a-real-user-In-depth-perspective",
      description: "An honest and comprehensive review of the best no-code Pine Script generators for building TradingView strategies without writing code.",
      publishedAt: "2026-02-01",
      metaauthor: "PineGen AI",
      phoneViewAlt: "Best No-Code Pine Script Generation Tool",
      Types: "pinegen-ai-blogs",
      category: "pinegen-ai-blogs",
    },
  },
  {
    id: "3",
    isSkeleton: false,
    attributes: {
      title: "What is the Best AI for Pine Script? Complete Comparison & Guide",
      slug: "what-is-the-best-ai-for-pine-script",
      description: "Compare the leading AI tools for writing Pine Script code and see why specialized AI generators outperform general LLMs for TradingView.",
      publishedAt: "2026-02-15",
      metaauthor: "PineGen AI",
      phoneViewAlt: "What is the Best AI for Pine Script",
      Types: "pinegen-ai-blogs",
      category: "pinegen-ai-blogs",
    },
  },
];

const BlogCardSkeleton = () => {
  return (
    <div
      className="group rounded-2xl overflow-hidden flex flex-col h-full min-h-[400px] relative z-0"
      style={{
        background: "linear-gradient(to bottom left, #323339 0%, #000000 100%)",
      }}
    >
      {/* Image Container */}
      <div className="relative w-full h-[240px] md:h-[300px] bg-[#2a2a2a] overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-gray-800 via-gray-700 to-gray-800 animate-pulse" />
      </div>

      {/* Content Container */}
      <div className="p-6 md:p-8 flex flex-col flex-grow">
        {/* Title */}
        <div className="h-7 bg-white/10 rounded-md mb-5 w-3/4 animate-pulse" />

        <div className="flex-grow" />

        {/* Author, Date, and Read Time */}
        <div className="text-sm space-y-2 mb-5">
          <div className="h-4 bg-white/10 rounded-md w-1/2 animate-pulse" />
          <div className="flex items-center justify-between">
            <div className="h-4 bg-white/10 rounded-md w-1/3 animate-pulse" />
            <div className="h-4 bg-white/10 rounded-md w-1/4 animate-pulse" />
          </div>
        </div>

        {/* Read more button line */}
        <div className="h-5 bg-white/10 rounded-md w-1/4 animate-pulse mt-4" />
      </div>
    </div>
  );
};



const FeaturedUserGuides = () => {
  const t = useTranslations("FeaturedUserGuides");
  const [hasIntersected, setHasIntersected] = useState(false);
  const [blogs, setBlogs] = useState<BlogPost[]>(DEFAULT_FEATURE_GUIDES);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [visibleCards, setVisibleCards] = useState(3);

  const pathname = usePathname();
  const { getLocalizedRoute } = useLocalizedRoute();

  const sectionRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const visibleCardsRef = useRef(3);

  const getTranslation = (key: string, fallback: string) => {
    const translated = t(key);
    if (translated.startsWith("FeaturedUserGuides.")) return fallback;
    return translated;
  };

  // IntersectionObserver to trigger loading when section is near viewport
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setHasIntersected(true);
          observer.unobserve(el);
        }
      },
      { rootMargin: "200px" }
    );

    observer.observe(el);
    return () => {
      if (el) observer.unobserve(el);
    };
  }, []);

  const fetchBlogs = useCallback(async (pageNumber: number) => {
    try {
      const strapiUrl = getConfig().STRAPI_URL;
      if (!strapiUrl) {
        return { normalized: [], hasMorePages: false };
      }
      const fields = [
        "title",
        "slug",
        "description",
        "publishedAt",
        "createdAt",
        "updatedAt",
        "metaauthor",
        "phoneViewAlt",
        "Types",
      ];
      const queryParams = new URLSearchParams({
        "filters[publishedAt][$notNull]": "true",
        "pagination[page]": pageNumber.toString(),
        "pagination[pageSize]": "3",
        "sort": "createdAt:desc",
        "populate[phoneView][fields][0]": "url",
        "populate[category][fields][0]": "name",
      });
      fields.forEach((f, i) => {
        queryParams.append(`fields[${i}]`, f);
      });

      const res = await fetch(
        `${strapiUrl}/api/pine-script-ais?${queryParams.toString()}`,
        {
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
        }
      );
      if (!res.ok) throw new Error("Failed to fetch");

      const data = await res.json();
      let normalized = (data?.data || [])
        .map(normalizePost)
        .filter(Boolean);

      const maxBlogs = 10;
      const blogsPerPage = 3;
      const blogsBeforeThisPage = (pageNumber - 1) * blogsPerPage;
      const remainingCapacity = maxBlogs - blogsBeforeThisPage;

      if (remainingCapacity <= 0) {
        return { normalized: [], hasMorePages: false };
      }

      if (normalized.length > remainingCapacity) {
        normalized = normalized.slice(0, remainingCapacity);
      }

      const pagination = data?.meta?.pagination;
      const totalPages = pagination?.pageCount || 1;
      const hasMorePages = (pageNumber < totalPages) && (blogsBeforeThisPage + normalized.length < maxBlogs);

      return { normalized, hasMorePages };
    } catch (err) {
      console.error("Error fetching blogs:", err);
      return { normalized: [], hasMorePages: false };
    }
  }, []);

  // Initial load once intersected
  useEffect(() => {
    if (!hasIntersected) return;

    const loadInitial = async () => {
      setIsLoading(true);
      const { normalized, hasMorePages } = await fetchBlogs(1);
      if (normalized.length > 0) {
        setBlogs(normalized);
      }
      setHasMore(hasMorePages);
      setPage(1);
      setIsLoading(false);
    };

    loadInitial();
  }, [hasIntersected, fetchBlogs]);

  const fetchMoreBlogs = useCallback(async () => {
    if (isFetchingMore || !hasMore) return false;

    setIsFetchingMore(true);
    const nextPage = page + 1;
    const { normalized, hasMorePages } = await fetchBlogs(nextPage);

    if (normalized.length > 0) {
      setBlogs((prev) => [...prev, ...normalized]);
      setPage(nextPage);
      setHasMore(hasMorePages);
      setIsFetchingMore(false);
      return true;
    } else {
      setHasMore(false);
      setIsFetchingMore(false);
      return false;
    }
  }, [page, hasMore, isFetchingMore, fetchBlogs]);

  const normalizePost = (post: any) => {
    if (!post) return null;

    const extractCategory = (p: any): string | null => {
      if (!p) return null;
      const attrs = p.attributes || p;
      const category = attrs.category;
      if (!category) return null;
      if (
        typeof category === "object" &&
        category !== null &&
        "name" in category
      ) {
        return category.name || null;
      }
      if (typeof category === "string") return category;
      return null;
    };

    if (post.attributes) {
      const pubDate = getPostPublishDate(post.attributes) ?? "";
      const modDate = getPostModifiedDate(post.attributes);
      return {
        ...post,
        attributes: {
          ...post.attributes,
          slug: post.attributes.slug || "",
          title: post.attributes.title || "",
          category: extractCategory(post),
          publishedAt: pubDate,
          createdAt: post.attributes.createdAt || undefined,
          updatedAt: modDate,
        },
      };
    }
    const { id, documentId, createdAt, updatedAt, publishedAt, ...attributes } =
      post;
    const pubDate = getPostPublishDate({ publishedAt, createdAt }) ?? "";
    const modDate = getPostModifiedDate({ updatedAt, publishedAt, createdAt });
    return {
      id: id || documentId,
      attributes: {
        ...attributes,
        slug: attributes.slug || "",
        title: attributes.title || "",
        category: extractCategory(post),
        publishedAt: pubDate,
        createdAt: createdAt || undefined,
        updatedAt: modDate,
      },
    };
  };

  const getCardWidth = useCallback(() => {
    if (!scrollRef.current) return 0;
    return scrollRef.current.offsetWidth / visibleCardsRef.current;
  }, []);

  // Resize handler
  useEffect(() => {
    let resizeTimer: ReturnType<typeof setTimeout>;

    const updateVisibleCards = () => {
      let next = 3;
      if (window.innerWidth < 768) next = 1;
      else if (window.innerWidth < 1024) next = 2;

      visibleCardsRef.current = next;
      setVisibleCards(next);
      setCurrentIndex(0);

      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        const el = scrollRef.current;
        if (el) {
          el.style.scrollBehavior = "auto";
          el.scrollLeft = 0;
          el.style.scrollBehavior = "";
        }
      }, 50);
    };

    updateVisibleCards();
    window.addEventListener("resize", updateVisibleCards);
    return () => {
      window.removeEventListener("resize", updateVisibleCards);
      clearTimeout(resizeTimer);
    };
  }, []);

  // Scroll effect on index change
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const cardWidth = getCardWidth();
    el.scrollTo({ left: currentIndex * cardWidth, behavior: "smooth" });
  }, [currentIndex, getCardWidth]);

  const nextSlide = useCallback(() => {
    const vc = visibleCards;
    if (currentIndex + vc >= blogs.length) {
      if (hasMore && !isFetchingMore) {
        fetchMoreBlogs();
        setCurrentIndex((prev) => prev + 1);
      }
    } else {
      setCurrentIndex((prev) => prev + 1);
    }
  }, [blogs.length, currentIndex, hasMore, isFetchingMore, fetchMoreBlogs, visibleCards]);

  const prevSlide = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  }, [currentIndex]);

  const nextSlideMobile = useCallback(() => {
    if (currentIndex + 1 >= blogs.length) {
      if (hasMore && !isFetchingMore) {
        fetchMoreBlogs();
        setCurrentIndex((prev) => prev + 1);
      }
    } else {
      setCurrentIndex((prev) => prev + 1);
    }
  }, [blogs.length, currentIndex, hasMore, isFetchingMore, fetchMoreBlogs]);

  const prevSlideMobile = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  }, [currentIndex]);

  const goToSlideMobile = useCallback((index: number) => {
    setCurrentIndex(index);
  }, []);

  const displayList = [...blogs];
  if (isFetchingMore) {
    const remaining = 10 - blogs.length;
    const skeletonCount = Math.min(3, remaining > 0 ? remaining : 0);
    if (skeletonCount > 0) {
      displayList.push(
        ...Array(skeletonCount)
          .fill(null)
          .map((_, i) => ({ id: `more-skeleton-${i}`, isSkeleton: true } as any))
      );
    }
  }

  const renderCards = () => {
    if (isLoading && blogs.length === 0) {
      return Array(3)
        .fill(null)
        .map((_, i) => (
          <div
            key={`initial-skeleton-${i}`}
            className="shrink-0 px-3"
            style={{ width: `${100 / visibleCards}%` }}
          >
            <BlogCardSkeleton />
          </div>
        ));
    }

    return displayList.map((post, index) => (
      <div
        key={post.isSkeleton ? post.id : post.id || index}
        className="shrink-0 px-3"
        style={{ width: `${100 / visibleCards}%` }}
      >
        {post.isSkeleton ? (
          <BlogCardSkeleton />
        ) : (
          <BlogCard post={post as any} isFeaturedUserGuide={true} />
        )}
      </div>
    ));
  };

  return (
    <LazyMotion features={domAnimation}>
      <section ref={sectionRef} className="relative w-full flex flex-col items-center justify-center overflow-hidden py-20 bg-[#191919]">
        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 md:px-8 lg:px-12 flex flex-col justify-center">
          <div className="text-center">
            <m.h2
              initial={{ opacity: 0, y: -20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="mb-3 sm:mb-4 md:mb-6 text-2xl md:text-3xl lg:text-[40px] !leading-8 md:!leading-10 lg:!leading-[55px] text-[#F5F5F5] text-center mx-auto max-w-2xl"
              style={{
                fontStyle: "normal",
                fontWeight: 800,
              }}
            >
              <span className="text-[#767EF6]">
                {getTranslation("title", "Featured PineGen AI Resources")}
              </span>
            </m.h2>
            <m.p
              initial={{ opacity: 0, y: -20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className={`text-center text-[#FCFAFA] mb-6 mx-auto px-4 md:text-lg lg:text-[24px] whitespace-pre-line !leading-6 md:!leading-7 lg:!leading-[40px]
            ${pathname.startsWith("/us") ? "max-w-5xl" : "max-w-[890px]"}`}
              style={{
                fontWeight: 600,
              }}
            >
              {getTranslation(
                "description",
                "Explore our PineGen AI resources and discover the tools, guides, and insights you need to build smarter Pine Script strategies with AI.",
              )}
            </m.p>
          </div>

          {/* Desktop view */}
          {visibleCards !== 1 && (
            <div className="relative">
              {currentIndex > 0 && (
                <button
                  type="button"
                  onClick={prevSlide}
                  aria-label="Previous blogs"
                  className="absolute left-0 top-1/2 z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-[#191919]/90 text-[#F5F5F5] transition hover:bg-[#232323]"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              )}
              {!isLoading && (currentIndex + visibleCards < blogs.length || hasMore) && (
                <button
                  type="button"
                  onClick={nextSlide}
                  disabled={isFetchingMore}
                  aria-label="Next blogs"
                  className="absolute right-0 top-1/2 z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-[#191919]/90 text-[#F5F5F5] transition hover:bg-[#232323] disabled:opacity-50"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              )}

              <m.div
                className="px-0 sm:px-10"
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                <div
                  ref={scrollRef}
                  className="overflow-x-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                  style={{ touchAction: "none", pointerEvents: "none" }}
                >
                  <div
                    className="flex text-[#F5F5F5] pt-12"
                    style={{ pointerEvents: "auto" }}
                  >
                    {renderCards()}
                  </div>
                </div>
              </m.div>
            </div>
          )}

          {/* Mobile view */}
          {visibleCards === 1 && (
            <div className="w-full flex flex-col items-center justify-center gap-3 flex-1 mt-8">
              <m.div
                key={currentIndex}
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -50 }}
                transition={{ duration: 0.3 }}
                className="relative w-full max-w-72 flex items-center justify-center flex-1"
              >
                {isLoading && blogs.length === 0 ? (
                  <BlogCardSkeleton />
                ) : (
                  displayList.length > 0 && (
                    displayList[currentIndex]?.isSkeleton ? (
                      <BlogCardSkeleton />
                    ) : (
                      <BlogCard
                        post={displayList[currentIndex] as any}
                        isFeaturedUserGuide={true}
                      />
                    )
                  )
                )}
              </m.div>

              <div className="flex items-center justify-center gap-4 pb-2 mt-10">
                <button
                  onClick={prevSlideMobile}
                  className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-all duration-200 active:scale-95"
                  aria-label="Previous feature"
                >
                  <ChevronLeft className="text-white size-7" />
                </button>

                <div className="flex items-center gap-2">
                  {blogs.map((_, index) => (
                    <button
                      key={index}
                      onClick={() => goToSlideMobile(index)}
                      className={`transition-all duration-200 rounded-full ${index === currentIndex
                        ? "w-3 h-3 bg-[#3541ed]"
                        : "w-2 h-2 bg-white/30 hover:bg-white/50"
                        }`}
                      aria-label={`Go to feature ${index + 1}`}
                    />
                  ))}
                </div>

                {(currentIndex + 1 < blogs.length || hasMore) && (
                  <button
                    onClick={nextSlideMobile}
                    disabled={isFetchingMore}
                    className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-all duration-200 active:scale-95 disabled:opacity-50"
                    aria-label="Next feature"
                  >
                    <ChevronRight className="size-7 text-white" />
                  </button>
                )}
              </div>
            </div>
          )}

          {!isLoading && !isFetchingMore && hasIntersected && blogs.length === 0 && (
            <p className="text-[#F5F5F5]/80 text-center md:text-lg text-sm">
              No blogs available right now
            </p>
          )}

          <m.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="w-full flex items-center justify-center mt-10"
          >
            <GhostBtn
              translationKey="viewMoreArticles"
              translationNamespace="FeaturedUserGuides"
              fallbackText="View More Articles"
              route={getLocalizedRoute(ROUTES.RESOURCES)}
            />
          </m.div>
        </div>
      </section>
    </LazyMotion>
  );
};

export default FeaturedUserGuides;
