"use client";

import React, {
  Suspense,
  useEffect,
  useState,
  useMemo,
  useCallback,
  useRef,
} from "react";
import { sendGTMEvent } from "@next/third-parties/google";
import { motion } from "framer-motion";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { ChevronDown, Search, X } from "lucide-react";
import BlogCard from "../components/BlogCard";
import BlogPagination from "../components/BlogPagination";
import "./blog-styles.css";
import getConfig from "@/app/utils/config";
import { ROUTES } from "@/lib/routes";
import { RESOURCE_SECTIONS } from "@/app/lib/resourceSections";
import { getCategoryIdFromTitle } from "@/app/lib/resourceRouting";
import {
  buildHotPostsQueryParams,
  buildRegularPostsQueryParams,
  filterHotCollectionPosts,
  normalizeCollectionPost,
  RESOURCES_ITEMS_PER_PAGE,
  sortFirstPageCollectionPosts,
  type ResourceCollectionPost,
  type ResourcesInitialData,
} from "@/app/lib/resourceCollection";

type ResourcesPageClientProps = {
  initialCategorySlug?: string;
  initialData?: ResourcesInitialData;
};

const ResourcesPageContent = ({
  initialCategorySlug,
  initialData,
}: ResourcesPageClientProps) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const t = useTranslations("Header");
  const initialCategoryTitle = useMemo(() => {
    if (!initialCategorySlug) return "All";
    return (
      RESOURCE_SECTIONS.find((s) => s.id === initialCategorySlug)?.title ??
      "All"
    );
  }, [initialCategorySlug]);

  const hasMatchingInitialData = Boolean(
    initialData && initialData.initialCategoryTitle === initialCategoryTitle,
  );

  const [activeCategory, setActiveCategory] = useState(initialCategoryTitle);
  const [hotPosts, setHotPosts] = useState<ResourceCollectionPost[]>(() =>
    hasMatchingInitialData ? (initialData?.hotPosts ?? []) : [],
  );
  const [regularPosts, setRegularPosts] = useState<ResourceCollectionPost[]>(
    () => (hasMatchingInitialData ? (initialData?.regularPosts ?? []) : []),
  );
  const [loading, setLoading] = useState(!hasMatchingInitialData);
  const [error, setError] = useState("");
  const categoryFilters = useMemo(
    () => ["All", ...RESOURCE_SECTIONS.map((s) => s.title)],
    [],
  );
  const validCategoryTitles = useMemo(
    () => new Set(categoryFilters),
    [categoryFilters],
  );
  const [currentPage, setCurrentPage] = useState(1);
  const [totalRegularCount, setTotalRegularCount] = useState(() =>
    hasMatchingInitialData ? (initialData?.totalRegularCount ?? 0) : 0,
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [isCategoryMenuOpen, setIsCategoryMenuOpen] = useState(false);
  const categoryMenuRef = useRef<HTMLDivElement | null>(null);
  const hasLeftInitialViewRef = useRef(false);
  const itemsPerPage = RESOURCES_ITEMS_PER_PAGE;

  const setPageInUrl = useCallback(
    (page: number) => {
      const safePage = Math.max(1, Math.floor(page || 1));
      const params = new URLSearchParams(searchParams.toString());

      if (safePage <= 1) {
        params.delete("page");
      } else {
        params.set("page", String(safePage));
      }

      const newQueryString = params.toString();
      const currentQueryString = searchParams.toString();
      if (newQueryString !== currentQueryString) {
        const url = newQueryString ? `?${newQueryString}` : pathname;
        router.replace(url, { scroll: false });
      }
    },
    [router, searchParams, pathname],
  );

  // Sync active category and page from URL parameters reactively
  useEffect(() => {
    const fromSlug = initialCategorySlug
      ? (RESOURCE_SECTIONS.find((s) => s.id === initialCategorySlug)?.title ??
        "All")
      : null;

    const catFromQuery = searchParams.get("category");
    const fromQuery = catFromQuery ? decodeURIComponent(catFromQuery) : null;

    const desired = fromSlug ?? fromQuery ?? "All";
    setActiveCategory(validCategoryTitles.has(desired) ? desired : "All");

    const rawPage = searchParams.get("page");
    if (!rawPage) {
      setCurrentPage(1);
    } else {
      const parsed = Number.parseInt(rawPage, 10);
      setCurrentPage(Number.isFinite(parsed) && parsed > 0 ? parsed : 1);
    }
  }, [searchParams, initialCategorySlug, validCategoryTitles]);

  // When user selects a category in the sidebar, update URL so header and sidebar stay in sync
  const handleCategoryChange = useCallback(
    (category: string) => {
      setActiveCategory(category);
      setIsCategoryMenuOpen(false);
      setCurrentPage(1);

      if (category === "All") {
        router.replace(ROUTES.RESOURCES, { scroll: false });
        return;
      }

      const sectionId = getCategoryIdFromTitle(category);
      router.replace(
        sectionId ? `${ROUTES.RESOURCES}/${sectionId}` : ROUTES.RESOURCES,
        { scroll: false },
      );
    },
    [router],
  );

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (!categoryMenuRef.current) return;
      if (categoryMenuRef.current.contains(event.target as Node)) return;
      setIsCategoryMenuOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    try {
      sendGTMEvent({
        event: "page_view_manual",
        page_name: "all_resources",
      });
    } catch (err) {
      console.debug("GTM event error:", err);
    }
  }, []);

  const filteredHotPosts = useMemo(
    () => filterHotCollectionPosts(hotPosts, activeCategory, searchQuery),
    [hotPosts, activeCategory, searchQuery],
  );

  // Load hot posts once on mount when server initial data wasn't provided
  useEffect(() => {
    if (hasMatchingInitialData) {
      return;
    }

    const controller = new AbortController();
    const signal = controller.signal;

    const fetchHotPosts = async () => {
      const strapiUrl = getConfig().STRAPI_URL;
      if (!strapiUrl) return;

      try {
        const params = buildHotPostsQueryParams();
        const res = await fetch(
          `${strapiUrl}/api/pine-script-ai-hot-blogs?${params.toString()}`,
          {
            method: "GET",
            headers: { "Content-Type": "application/json" },
            cache: "no-store",
            signal,
          },
        );

        if (res.ok) {
          const json = await res.json();
          const posts = Array.isArray(json?.data) ? json.data : [];
          const normalized = posts
            .map(normalizeCollectionPost)
            .filter((post): post is ResourceCollectionPost => Boolean(post));
          setHotPosts(normalized);
        }
      } catch (err: any) {
        if (err.name === "AbortError") return;
        console.error("Error fetching hot posts:", err);
      }
    };

    fetchHotPosts();

    return () => controller.abort();
  }, [hasMatchingInitialData]);

  useEffect(() => {
    const isInitialView =
      currentPage === 1 &&
      activeCategory === initialCategoryTitle &&
      searchQuery.trim() === "";
    if (!isInitialView) {
      hasLeftInitialViewRef.current = true;
    }
    if (hasMatchingInitialData && isInitialView && !hasLeftInitialViewRef.current) {
      return;
    }

    const controller = new AbortController();
    const signal = controller.signal;

    const fetchData = async () => {
      setLoading(true);
      setError("");

      const strapiUrl = getConfig().STRAPI_URL;
      if (!strapiUrl) {
        setError("Strapi URL is not configured properly.");
        setLoading(false);
        return;
      }

      const start = Math.max(
        0,
        (currentPage - 1) * itemsPerPage - filteredHotPosts.length,
      );
      const limit =
        itemsPerPage - (currentPage === 1 ? filteredHotPosts.length : 0);

      if (limit <= 0) {
        setRegularPosts([]);
        setTotalRegularCount(0);
        setLoading(false);
        return;
      }

      try {
        const params = buildRegularPostsQueryParams({
          start,
          limit,
          activeCategory,
          searchQuery,
        });

        const res = await fetch(
          `${strapiUrl}/api/pine-script-ais?${params.toString()}`,
          {
            method: "GET",
            headers: { "Content-Type": "application/json" },
            cache: "no-store",
            signal,
          },
        );

        if (res.ok) {
          const json = await res.json();
          const posts = Array.isArray(json?.data) ? json.data : [];
          const normalized = posts
            .map(normalizeCollectionPost)
            .filter((post): post is ResourceCollectionPost => Boolean(post));
          setRegularPosts(normalized);

          const total = json?.meta?.pagination?.total ?? 0;
          setTotalRegularCount(total);
        } else {
          setError("Failed to load resources. Please try again later.");
        }
      } catch (err: any) {
        if (err.name === "AbortError") return;
        setError("Failed to load resources. Please try again later.");
        console.error("Error fetching regular posts:", err);
      } finally {
        if (!signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchData();

    return () => controller.abort();
  }, [
    currentPage,
    activeCategory,
    initialCategoryTitle,
    hasMatchingInitialData,
    searchQuery,
    filteredHotPosts.length,
    itemsPerPage,
  ]);

  const selectedSection = useMemo(() => {
    if (activeCategory === "All") return null;
    return RESOURCE_SECTIONS.find((s) => s.title === activeCategory) ?? null;
  }, [activeCategory]);

  const prevCategoryRef = useRef(activeCategory);
  const prevSearchRef = useRef(searchQuery);

  useEffect(() => {
    if (
      prevCategoryRef.current !== activeCategory ||
      prevSearchRef.current !== searchQuery
    ) {
      setCurrentPage(1);
      setPageInUrl(1);
      prevCategoryRef.current = activeCategory;
      prevSearchRef.current = searchQuery;
    }
  }, [activeCategory, searchQuery, setPageInUrl]);

  const isSearchActive = useMemo(
    () => (searchQuery || "").trim().length > 0,
    [searchQuery],
  );

  const totalPages = useMemo(() => {
    return Math.max(
      1,
      Math.ceil((filteredHotPosts.length + totalRegularCount) / itemsPerPage),
    );
  }, [filteredHotPosts.length, totalRegularCount, itemsPerPage]);

  const totalCount = useMemo(
    () => filteredHotPosts.length + totalRegularCount,
    [filteredHotPosts.length, totalRegularCount],
  );

  const currentPagePosts = useMemo(() => {
    if (currentPage === 1) {
      return sortFirstPageCollectionPosts(filteredHotPosts, regularPosts);
    }
    return regularPosts;
  }, [currentPage, filteredHotPosts, regularPosts]);

  useEffect(() => {
    if (loading) return;
    if (currentPage <= totalPages) return;
    setCurrentPage(totalPages);
    setPageInUrl(totalPages);
  }, [currentPage, totalPages, loading, setPageInUrl]);

  const handlePageChange = (page: number) => {
    const newPage = Math.max(1, Math.min(page, totalPages));
    setCurrentPage(newPage);
    setPageInUrl(newPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (error) {
    return (
      <div className="min-h-screen bg-[#191919] p-8">
        <div className="text-red-500 text-center">{error}</div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#191919] text-[#FCFAFA] mx-2 md:mx-0">
      <motion.div
        initial={false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="w-full bg-[#191919] py-12 lg:py-16 mb-8 lg:mb-12"
      >
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.h1
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-4xl sm:text-5xl lg:text-6xl font-bold text-[#FCFAFA] mb-4 mt-20"
          >
            {selectedSection?.title ?? `PineGen AI ${t("resources")}`}
          </motion.h1>
          <motion.p
            initial={false}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="text-[#FCFAFA]/70 text-base sm:text-lg"
          >
            {selectedSection?.description ?? "We Made It Easy, Just for You"}
          </motion.p>
        </div>
      </motion.div>

      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pb-8 lg:pb-12">
        <div className="mb-10 lg:mb-12 ">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between"
          >
            <div className="w-full md:w-auto ">
              <div className="flex items-center gap-4 text-[#C7C2C2]/85">
                <span className="text-[20px] leading-none">Filter</span>
                <label
                  htmlFor="resource-category-filter-button"
                  className="sr-only"
                >
                  Filter by category
                </label>
                <div className="relative  mt-1" ref={categoryMenuRef}>
                  <button
                    id="resource-category-filter-button"
                    type="button"
                    onClick={() => setIsCategoryMenuOpen((prev) => !prev)}
                    className="inline-flex items-center gap-2 rounded-md bg-transparent text-[20px] leading-none text-[#FCFAFA] focus:outline-none"
                    aria-haspopup="listbox"
                    aria-expanded={isCategoryMenuOpen}
                  >
                    <span>{activeCategory}</span>
                    <ChevronDown
                      className={`h-4 w-4 mt-1 text-[#FCFAFA]/75 transition-transform ${isCategoryMenuOpen ? "rotate-180" : ""}`}
                    />
                  </button>

                  {isCategoryMenuOpen && (
                    <div className="absolute left-0 top-full z-30 mt-3 min-w-[220px] rounded-xl border border-[#FCFAFA]/20 bg-[#111111] p-2 shadow-xl">
                      <ul
                        className="max-h-72 overflow-y-auto"
                        role="listbox"
                      >
                        {categoryFilters.map((category) => (
                          <li key={category}>
                            <button
                              type="button"
                              onClick={() => handleCategoryChange(category)}
                              className={`w-full rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                                activeCategory === category
                                  ? "bg-[#FCFAFA] text-[#191919] font-medium"
                                  : "text-[#FCFAFA]/85 hover:bg-[#FCFAFA]/10 hover:text-[#FCFAFA]"
                              }`}
                            >
                              {category}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="relative w-full md:w-[340px] lg:w-[360px]">
              <label htmlFor="resource-search-input" className="sr-only">
                Search resources
              </label>
              <input
                id="resource-search-input"
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                className="h-[48px] w-full rounded-[10px] border border-[#FCFAFA]/45 bg-transparent px-4 pr-11 text-base text-[#FCFAFA] placeholder:text-[#FCFAFA]/40 focus:border-[#FCFAFA]/70 focus:outline-none"
              />
              {searchQuery.trim() ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#FCFAFA]/65 transition-colors hover:text-[#FCFAFA]"
                  aria-label="Clear search"
                >
                  <X className="h-5 w-5" />
                </button>
              ) : (
                <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#FCFAFA]/65">
                  <Search className="h-5 w-5" />
                </span>
              )}
            </div>
          </motion.div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center min-h-[400px]">
            <div className="text-center">
              <div className="inline-flex items-center gap-3 text-[#FCFAFA] text-lg">
                <svg
                  className="animate-spin h-6 w-6"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                <span>Loading articles...</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 min-w-0">
            {currentPagePosts.length > 0 ? (
              <>
                <motion.div
                  key={`page-${currentPage}-${isSearchActive ? "search-" + searchQuery.trim() : "category-" + activeCategory}`}
                  initial={false}
                  animate="visible"
                  variants={{
                    hidden: { opacity: 0 },
                    visible: {
                      opacity: 1,
                      transition: { staggerChildren: 0.05 },
                    },
                  }}
                  className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 lg:gap-8 w-full"
                >
                  {currentPagePosts.map((post, index) => (
                    <motion.div
                      key={`${post.id}-${index}`}
                      variants={{
                        hidden: { opacity: 0, y: 20 },
                        visible: {
                          opacity: 1,
                          y: 0,
                          transition: {
                            duration: 0.5,
                            ease: "easeOut",
                          },
                        },
                      }}
                    >
                      <BlogCard post={post} priority={index < 4} />
                    </motion.div>
                  ))}
                </motion.div>

                {isSearchActive && totalCount > 0 && (
                  <div className="text-center mt-8 mb-4">
                    <p className="text-[#FCFAFA]/60 text-sm">
                      Found {totalCount}{" "}
                      {totalCount === 1 ? "result" : "results"} for &quot;
                      {searchQuery}&quot;
                    </p>
                  </div>
                )}

                {!isSearchActive &&
                  activeCategory !== "All" &&
                  totalCount > 0 && (
                    <div className="text-center mt-8 mb-4">
                      <p className="text-[#FCFAFA]/60 text-sm">
                        Found {totalCount}{" "}
                        {totalCount === 1 ? "article" : "articles"} in &quot;
                        {activeCategory}&quot;
                      </p>
                    </div>
                  )}

                {totalPages > 1 && (
                  <BlogPagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={handlePageChange}
                  />
                )}
              </>
            ) : (
              <div className="text-center py-16">
                <h2 className="text-xl lg:text-2xl text-[#FCFAFA]/60 mb-4">
                  {searchQuery.trim()
                    ? `No articles found matching "${searchQuery}"`
                    : activeCategory !== "All"
                      ? `No articles found in "${activeCategory}" category.`
                      : "No articles found."}
                </h2>
                <div className="flex gap-3 justify-center">
                  {searchQuery.trim() && (
                    <button
                      onClick={() => setSearchQuery("")}
                      className="bg-[#232323] text-[#FCFAFA] px-6 py-3 rounded-lg hover:bg-[#767EF6] hover:text-white transition-all"
                    >
                      Clear Search
                    </button>
                  )}
                  {(activeCategory !== "All" || searchQuery.trim()) && (
                    <button
                      onClick={() => {
                        handleCategoryChange("All");
                        setSearchQuery("");
                      }}
                      className="bg-[#232323] text-[#FCFAFA] px-6 py-3 rounded-lg hover:bg-[#FCFAFA] hover:text-[#191919] transition-all"
                    >
                      View all articles
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
};

export default function ResourcesPageClient({
  initialCategorySlug,
  initialData,
}: ResourcesPageClientProps) {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#191919]" />}>
      <ResourcesPageContent
        initialCategorySlug={initialCategorySlug}
        initialData={initialData}
      />
    </Suspense>
  );
}
