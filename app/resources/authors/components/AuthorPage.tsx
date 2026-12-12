"use client";

import { AuthorByline } from "@/app/resources/authors/components/AuthorNames";
import { getPostPublishDate } from "@/app/lib/resourceDates";
import BlogPagination from "@/app/components/BlogPagination";
import {
  AUTHOR_POSTS_PAGE_SIZE,
  getCategoryTitleFromUrlParam,
  getCategoryUrlParam,
  fetchAuthorResourcePosts,
  type AuthorPostsPagination,
  type AuthorProfile,
  type FetchAuthorResourcePostsResult,
} from "@/app/resources/authors/lib/authors";
import { useDebouncedValue } from "@/app/hooks/useDebouncedValue";
import {
  getPopularResourcePosts,
  RESOURCE_CATEGORY_FILTERS,
  type ResourceBlogPost,
} from "@/app/lib/resourcePosts";
import { getResourceItemUrlFromPost } from "@/app/lib/resourceRouting";
import { getImageUrl } from "@/app/lib/strapi";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ChevronDown, Search, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import getConfig from "@/app/utils/config";

const SEARCH_DEBOUNCE_MS = 300;

const pageEntrance = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 0.35, ease: "easeOut" as const },
  },
};

const headerEntrance = {
  hidden: { opacity: 0, y: 28 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: "easeOut" as const },
  },
};

const bioEntrance = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: "easeOut" as const, delay: 0.1 },
  },
};

const sectionEntrance = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: "easeOut" as const, delay: 0.15 },
  },
  exit: {
    opacity: 0,
    y: -12,
    transition: { duration: 0.25, ease: "easeIn" as const },
  },
};

const listEntrance = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06, delayChildren: 0.04 },
  },
  exit: {
    opacity: 0,
    transition: { duration: 0.2 },
  },
};

const cardEntrance = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: "easeOut" as const },
  },
};

const fadeEntrance = {
  hidden: { opacity: 0, scale: 0.98 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.35, ease: "easeOut" as const },
  },
  exit: {
    opacity: 0,
    scale: 0.98,
    transition: { duration: 0.2, ease: "easeIn" as const },
  },
};

function parsePageParam(raw: string | null): number {
  if (!raw) return 1;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

function isValidCategory(category: string): boolean {
  return (RESOURCE_CATEGORY_FILTERS as readonly string[]).includes(category);
}

function PostsLoadingSpinner({ overlay = false }: { overlay?: boolean }) {
  const spinner = (
    <div className="inline-flex items-center gap-3 text-[#FCFAFA] text-lg">
      <motion.svg
        animate={{ rotate: 360 }}
        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        className="h-6 w-6"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        aria-hidden="true"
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
      </motion.svg>
      <span>Loading articles...</span>
    </div>
  );

  if (overlay) {
    return (
      <motion.div
        variants={fadeEntrance}
        initial="hidden"
        animate="visible"
        exit="exit"
        className="absolute inset-0 z-10 flex items-center justify-center bg-[#191919]/70 backdrop-blur-[2px]"
        aria-live="polite"
        aria-busy="true"
      >
        {spinner}
      </motion.div>
    );
  }

  return (
    <motion.div
      variants={fadeEntrance}
      initial="hidden"
      animate="visible"
      exit="exit"
      className="flex min-h-[400px] items-center justify-center"
      aria-live="polite"
      aria-busy="true"
    >
      {spinner}
    </motion.div>
  );
}

const CARD_LOGO_URL =
  "https://cms.pinegen.ai/uploads/Primary_Logo_Black_88c89e4f36.png";

function AuthorBlogCard({
  post,
  priority = false,
}: {
  post: ResourceBlogPost;
  priority?: boolean;
}) {
  const router = useRouter();
  const [imageLoading, setImageLoading] = useState(true);
  const postUrl = getResourceItemUrlFromPost(post);
  const imageUrl = getImageUrl(
    post.attributes.phoneView,
    getConfig().STRAPI_URL || "",
  );

  const getPlainText = (text: string) =>
    text
      .replace(/<[^>]*>/g, "")
      .replace(/[#*`_~\[\]]/g, "")
      .substring(0, 150);

  const calculateReadTime = (text: string) => {
    const words = text.split(" ").filter(Boolean).length;
    return `${Math.max(1, Math.ceil(words / 200))} min read`;
  };

  const formatDate = (dateString: string | undefined) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const navigateToPost = () => router.push(postUrl);

  return (
    <div
      className="group flex h-full min-h-[480px] cursor-pointer flex-col overflow-hidden rounded-2xl transition-all duration-300 hover:-translate-y-2"
      style={{
        background: "linear-gradient(to bottom left, #323339 0%, #000000 100%)",
      }}
    >
      <div
        onClick={navigateToPost}
        className="relative h-[200px] w-full overflow-hidden bg-[#2a2a2a] md:h-[220px]"
      >
        {imageLoading && (
          <div className="absolute inset-0 bg-gradient-to-r from-gray-800 via-gray-700 to-gray-800 animate-pulse" />
        )}
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={post.attributes.title}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
            priority={priority}
            className={`object-cover transition-all duration-500 group-hover:scale-105 ${
              imageLoading ? "opacity-0" : "opacity-100"
            }`}
            onLoad={() => setImageLoading(false)}
            onError={() => setImageLoading(false)}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-[#2a2a2a]">
            <span className="text-sm text-[#FCFAFA]/30">No Image</span>
          </div>
        )}
        <div className="absolute -top-2 right-0 z-10">
          <div className="relative h-16 w-16 overflow-hidden rounded-full md:h-20 md:w-20">
            <Image
              src={CARD_LOGO_URL}
              alt="PineGen AI logo"
              fill
              sizes="40px"
              className="object-contain p-1.5"
            />
          </div>
        </div>
      </div>

      <div
        onClick={navigateToPost}
        className="flex flex-grow flex-col p-5 md:p-6"
      >
        <h3 className="mb-4 line-clamp-2 text-lg font-semibold leading-tight text-[#FCFAFA] md:text-xl">
          {post.attributes.title}
        </h3>
        <p className="mb-5 line-clamp-3 flex-grow text-sm leading-relaxed text-[#FCFAFA]/60 md:text-base">
          {getPlainText(post.attributes.description)}
        </p>
        <div className="mb-5 flex items-center justify-between text-sm text-[#FCFAFA]/60">
          <span>{calculateReadTime(post.attributes.description)}</span>
          <span>
            {formatDate(getPostPublishDate(post))}
          </span>
        </div>
        <motion.button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            navigateToPost();
          }}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          transition={{ duration: 0.2 }}
          className="group/button mt-auto flex items-center gap-2 text-sm font-medium text-[#767EF6] transition-all duration-300 md:text-base"
        >
          <span>Read more</span>
          <motion.div className="transition-transform group-hover/button:translate-x-1">
            <ArrowRight className="h-5 w-5" />
          </motion.div>
        </motion.button>
      </div>
    </div>
  );
}

function AuthorFilterBar({
  activeCategory,
  searchQuery,
  isCategoryMenuOpen,
  onCategoryChange,
  onSearchChange,
  onCategoryMenuToggle,
  onCategoryMenuClose,
}: {
  activeCategory: string;
  searchQuery: string;
  isCategoryMenuOpen: boolean;
  onCategoryChange: (category: string) => void;
  onSearchChange: (query: string) => void;
  onCategoryMenuToggle: () => void;
  onCategoryMenuClose: () => void;
}) {
  const categoryMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (!categoryMenuRef.current) return;
      if (categoryMenuRef.current.contains(event.target as Node)) return;
      onCategoryMenuClose();
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onCategoryMenuClose]);

  return (
    <div className="md:mb-14 mb-10">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between"
      >
        <div className="w-full md:w-auto">
          <div className="flex items-center gap-4 text-[#C7C2C2]/85">
            <span className="text-[20px] leading-none">Filter</span>
            <label
              htmlFor="author-resource-category-filter-button"
              className="sr-only"
            >
              Filter by category
            </label>
            <div className="relative mt-1" ref={categoryMenuRef}>
              <button
                id="author-resource-category-filter-button"
                type="button"
                onClick={onCategoryMenuToggle}
                className="inline-flex items-center gap-2 rounded-md bg-transparent md:text-[20px] text-lg leading-none text-[#FCFAFA] focus:outline-none"
                aria-haspopup="listbox"
                aria-expanded={isCategoryMenuOpen}
              >
                <span>{activeCategory}</span>
                <ChevronDown
                  className={`mt-1 h-4 w-4 text-[#FCFAFA]/75 transition-transform ${isCategoryMenuOpen ? "rotate-180" : ""}`}
                />
              </button>
              {isCategoryMenuOpen && (
                <div className="absolute left-0 top-full z-30 mt-3 min-w-[220px] rounded-xl border border-[#FCFAFA]/20 bg-[#111111] p-2 shadow-xl">
                  <ul
                    className="max-h-72 overflow-y-auto"
                    role="listbox"
                    aria-label="Resource categories"
                  >
                    {RESOURCE_CATEGORY_FILTERS.map((category) => (
                      <li key={category}>
                        <button
                          type="button"
                          onClick={() => onCategoryChange(category)}
                          className={`w-full rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                            activeCategory === category
                              ? "bg-[#FCFAFA] font-medium text-[#191919]"
                              : "text-[#FCFAFA]/85 hover:bg-[#FCFAFA]/10 hover:text-[#FCFAFA]"
                          }`}
                          role="option"
                          aria-selected={activeCategory === category}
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
          <label htmlFor="author-resource-search-input" className="sr-only">
            Search resources
          </label>
          <input
            id="author-resource-search-input"
            type="text"
            placeholder="Search..."
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            className="h-[48px] w-full rounded-[10px] border border-[#FCFAFA]/45 bg-transparent px-4 pr-11 text-base text-[#FCFAFA] placeholder:text-[#FCFAFA]/40 focus:border-[#FCFAFA]/70 focus:outline-none"
          />
          {searchQuery.trim() ? (
            <button
              type="button"
              onClick={() => onSearchChange("")}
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
  );
}

function PopularBlogs({
  posts,
  excludeSlug,
  limit = 3,
  className = "",
}: {
  posts: ResourceBlogPost[];
  excludeSlug?: string;
  limit?: number;
  className?: string;
}) {
  const router = useRouter();
  const popularPosts = getPopularResourcePosts(posts, { excludeSlug, limit });

  if (popularPosts.length === 0) return null;

  return (
    <motion.section
      className={`mt-40 mb-16 w-full max-w-7xl mx-auto ${className}`.trim()}
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, delay: 0.2 }}
      aria-labelledby="popular-blogs-heading"
    >
      <h2
        id="popular-blogs-heading"
        className="text-3xl md:text-5xl font-bold text-[#FCFAFA] text-center mb-12"
      >
        Popular Blogs
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
        {popularPosts.map((popularPost) => {
          const imageUrl = getImageUrl(
            popularPost.attributes.phoneView ||
              popularPost.attributes.desktopView,
            getConfig().STRAPI_URL || "",
          );
          const postUrl = getResourceItemUrlFromPost(popularPost);

          return (
            <motion.div
              key={popularPost.id}
              className="group flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl transition-all duration-300 hover:-translate-y-2"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              style={{
                background:
                  "linear-gradient(to bottom left, #323339 0%, #000000 100%)",
              }}
            >
              <div
                className="relative h-[240px] w-full overflow-hidden md:h-[300px]"
                onClick={() => router.push(postUrl)}
              >
                {imageUrl ? (
                  <Image
                    src={imageUrl}
                    alt={
                      popularPost.attributes.phoneViewAlt ||
                      popularPost.attributes.title
                    }
                    fill
                    sizes="(max-width: 768px) 100%, 33%"
                    className="rounded-t-2xl object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#1a1a1a] text-[#FCFAFA]/40">
                    No Image
                  </div>
                )}
              </div>

              <div className="flex flex-1 flex-col p-6 md:p-8">
                <h3
                  className="mb-4 line-clamp-2 text-xl font-semibold text-[#FCFAFA] transition-colors group-hover:text-[#FCFAFA] md:text-2xl"
                  onClick={() => router.push(postUrl)}
                >
                  {popularPost.attributes.title}
                </h3>

                <div className="mb-6 space-y-1 text-sm text-[#FCFAFA]/60">
                  <AuthorByline post={popularPost} linked />
                  <div className="flex items-center justify-between">
                    <span>
                      {(() => {
                        const popularPubDate = getPostPublishDate(popularPost);
                        if (!popularPubDate) return "";
                        const parsed = new Date(popularPubDate);
                        if (Number.isNaN(parsed.getTime())) return "";
                        return parsed.toLocaleDateString("en-US", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        });
                      })()}
                    </span>
                    <span>
                      {Math.ceil(
                        (popularPost.attributes.description || "")
                          .split(" ")
                          .filter(Boolean).length / 200,
                      ) || 5}{" "}
                      min read
                    </span>
                  </div>
                </div>

                <Link
                  href={postUrl}
                  aria-label={
                    popularPost.attributes.title
                      ? `Read more about ${popularPost.attributes.title}`
                      : "Read more"
                  }
                  className="group/button mt-auto flex w-full items-center justify-center gap-2 rounded-lg border-2 border-[#767EF6] px-6 py-3 font-medium text-[#767EF6] transition-all duration-300 hover:bg-[#767EF6] hover:text-white"
                  onClick={(event) => event.stopPropagation()}
                >
                  <span>
                    Read more
                    {popularPost.attributes.title && (
                      <span className="sr-only">
                        {" "}
                        about {popularPost.attributes.title}
                      </span>
                    )}
                  </span>
                  <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover/button:translate-x-1" />
                </Link>
              </div>
            </motion.div>
          );
        })}
      </div>
    </motion.section>
  );
}

interface AuthorPageProps {
  authorSlug: string;
  /** Site-wide posts for the Popular Blogs section (same pool as blog detail pages). */
  popularBlogsPosts: ResourceBlogPost[];
  author: AuthorProfile;
  initialPostsData: FetchAuthorResourcePostsResult;
}

const AuthorPage: React.FC<AuthorPageProps> = ({
  authorSlug,
  popularBlogsPosts,
  author,
  initialPostsData,
}) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  const [posts, setPosts] = useState<ResourceBlogPost[]>(
    initialPostsData.posts,
  );
  const [popularPosts, setPopularPosts] = useState<ResourceBlogPost[]>(
    initialPostsData.popularPosts.length > 0
      ? initialPostsData.popularPosts
      : popularBlogsPosts,
  );
  const [pagination, setPagination] = useState<AuthorPostsPagination>(
    initialPostsData.pagination,
  );
  const [postsLoading, setPostsLoading] = useState(false);
  const [postsError, setPostsError] = useState("");
  const [hasMounted, setHasMounted] = useState(false);

  const [activeCategory, setActiveCategory] = useState("All");
  const [searchInput, setSearchInput] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [isCategoryMenuOpen, setIsCategoryMenuOpen] = useState(false);

  const debouncedSearch = useDebouncedValue(searchInput, SEARCH_DEBOUNCE_MS);
  const skipUrlSyncRef = useRef(false);

  const replaceListUrl = useCallback(
    (params: { page: number; category: string; q: string }) => {
      const currentParams = new URLSearchParams(searchParams.toString());

      if (params.page <= 1) {
        currentParams.delete("page");
      } else {
        currentParams.set("page", String(params.page));
      }

      const categoryParam = getCategoryUrlParam(params.category);
      if (categoryParam) {
        currentParams.set("category", categoryParam);
      } else {
        currentParams.delete("category");
      }

      const trimmedQ = params.q.trim();
      if (trimmedQ) {
        currentParams.set("q", trimmedQ);
      } else {
        currentParams.delete("q");
      }

      const queryString = currentParams.toString();
      const newUrl = queryString ? `${pathname}?${queryString}` : pathname;
      router.replace(newUrl);
    },
    [pathname, searchParams, router],
  );

  // Hydrate filter state from URL (refresh, back/forward, shared links).
  // Depends ONLY on searchParams so it never fires when local state changes -
  // that would read a stale URL and override the user's in-flight selection.
  useEffect(() => {
    const pageFromUrl = parsePageParam(searchParams.get("page"));
    const qFromUrl = searchParams.get("q") ?? "";
    const categoryFromUrl = searchParams.get("category");
    const categoryTitle = categoryFromUrl
      ? getCategoryTitleFromUrlParam(categoryFromUrl)
      : "All";
    const targetCategory = isValidCategory(categoryTitle)
      ? categoryTitle
      : "All";

    // Mark that these state updates come from the URL so the URL-sync effect
    // doesn't immediately echo them back as a new router.replace call.
    skipUrlSyncRef.current = true;
    setCurrentPage(pageFromUrl);
    setSearchInput(qFromUrl);
    setActiveCategory(targetCategory);
  }, [searchParams]);

  // Keep URL in sync with active list filters (debounced search)
  useEffect(() => {
    if (skipUrlSyncRef.current) {
      skipUrlSyncRef.current = false;
      return;
    }

    replaceListUrl({
      page: currentPage,
      category: activeCategory,
      q: debouncedSearch,
    });
  }, [currentPage, activeCategory, debouncedSearch, replaceListUrl]);

  // Author profile is loaded server-side and passed as a prop.

  // Fetch paginated + filtered posts directly from Strapi
  useEffect(() => {
    let isMounted = true;

    const loadPosts = async () => {
      // Skip fetching on mount if we're just using the initial data
      if (
        !hasMounted &&
        currentPage === 1 &&
        activeCategory === "All" &&
        debouncedSearch.trim() === ""
      ) {
        setHasMounted(true);
        return;
      }

      setHasMounted(true);
      setPostsLoading(true);
      setPostsError("");

      const strapiUrl = getConfig().STRAPI_URL;
      if (!strapiUrl) {
        if (isMounted) setPostsLoading(false);
        return;
      }

      try {
        const data = await fetchAuthorResourcePosts({
          strapiUrl,
          authorSlug,
          page: currentPage,
          pageSize: AUTHOR_POSTS_PAGE_SIZE,
          category: activeCategory,
          searchQuery: debouncedSearch.trim(),
        });

        if (!isMounted) return;

        setPosts(data.posts);
        setPopularPosts(data.popularPosts);
        setPagination(data.pagination);

        if (data.pagination.page !== currentPage) {
          skipUrlSyncRef.current = true;
          setCurrentPage(data.pagination.page);
        }
      } catch (err) {
        if (!isMounted) return;
        console.error("Failed to load author posts:", err);
        setPosts([]);
        setPopularPosts([]);
        setPostsError("Failed to load articles. Please try again later.");
      } finally {
        if (isMounted) setPostsLoading(false);
      }
    };

    loadPosts();
    return () => {
      isMounted = false;
    };
  }, [authorSlug, currentPage, activeCategory, debouncedSearch]);

  // Author profile is loaded server-side and passed as a prop.

  const handleCategoryChange = useCallback((category: string) => {
    setActiveCategory(category);
    setIsCategoryMenuOpen(false);
    setCurrentPage(1);
  }, []);

  const handleSearchChange = useCallback((query: string) => {
    setSearchInput(query);
    setCurrentPage(1);
  }, []);

  const handlePageChange = useCallback(
    (page: number) => {
      const nextPage = Math.max(1, Math.min(page, pagination.pageCount));
      setCurrentPage(nextPage);
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [pagination.pageCount],
  );

  const clearFilters = useCallback(() => {
    setActiveCategory("All");
    setSearchInput("");
    setCurrentPage(1);
  }, []);

  const trimmedSearch = debouncedSearch.trim();
  const showEmptyState = !postsLoading && posts.length === 0;

  const emptyMessage = useMemo(() => {
    if (trimmedSearch) {
      return `No articles found matching "${trimmedSearch}"`;
    }
    if (activeCategory !== "All") {
      return `No articles found in "${activeCategory}" category.`;
    }
    if (author) {
      return `No articles found by ${author.name}.`;
    }
    return "No articles found.";
  }, [trimmedSearch, activeCategory, author]);

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={pageEntrance}
      className="min-h-screen bg-[#191919] text-[#FCFAFA] mx-2 md:mx-0 md:pt-32 sm:pt-28 pt-24"
    >
      <div className="w-full mx-auto px-4 sm:px-6 md:px-8 lg:pl-[90px] lg:pr-[65px] mb-10 sm:mb-20">
        <header className="md:mb-20 mb-10">
          <motion.h1
            initial="hidden"
            animate="visible"
            variants={headerEntrance}
            className="lg:text-[60px] md:text-[40px] text-[30px] font-extrabold text-[#FCFAFA] mb-3"
          >
            {author.name}
          </motion.h1>

          <AnimatePresence mode="wait">
            {author.bio ? (
              <motion.p
                key="author-bio"
                variants={bioEntrance}
                initial="hidden"
                animate="visible"
                exit={{ opacity: 0, y: -8, transition: { duration: 0.2 } }}
                className="lg:text-2xl md:text-xl text-lg text-[#DFDFDF] font-medium"
              >
                {author.bio}
              </motion.p>
            ) : null}
          </AnimatePresence>
        </header>

        <AnimatePresence mode="wait">
          {postsError ? (
            <motion.p
              key="posts-error"
              variants={sectionEntrance}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="text-center text-red-400 py-16"
            >
              {postsError}
            </motion.p>
          ) : (
            <motion.div
              key="author-content"
              variants={sectionEntrance}
              initial="hidden"
              animate="visible"
              exit="exit"
            >
              <AuthorFilterBar
                activeCategory={activeCategory}
                searchQuery={searchInput}
                isCategoryMenuOpen={isCategoryMenuOpen}
                onCategoryChange={handleCategoryChange}
                onSearchChange={handleSearchChange}
                onCategoryMenuToggle={() =>
                  setIsCategoryMenuOpen((prev) => !prev)
                }
                onCategoryMenuClose={() => setIsCategoryMenuOpen(false)}
              />

              <div className="relative min-h-[400px]">
                <AnimatePresence mode="wait">
                  {postsLoading && posts.length === 0 ? (
                    <PostsLoadingSpinner key="list-loading" />
                  ) : !showEmptyState ? (
                    <motion.div
                      key={`author-list-${currentPage}-${activeCategory}-${trimmedSearch}`}
                      initial="hidden"
                      animate="visible"
                      exit="exit"
                      className={
                        postsLoading ? "pointer-events-none opacity-40" : ""
                      }
                    >
                      <motion.div
                        variants={listEntrance}
                        initial="hidden"
                        animate="visible"
                        exit="exit"
                        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 lg:gap-8 w-full"
                      >
                        {posts.map((post, index) => (
                          <motion.div
                            key={`${post.id}-${post.attributes.slug}`}
                            variants={cardEntrance}
                          >
                            <AuthorBlogCard post={post} priority={index < 4} />
                          </motion.div>
                        ))}
                      </motion.div>

                      <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: 0.4,
                          ease: "easeOut",
                          delay: 0.2,
                        }}
                      >
                        {pagination.pageCount > 1 && (
                          <BlogPagination
                            currentPage={currentPage}
                            totalPages={pagination.pageCount}
                            onPageChange={handlePageChange}
                          />
                        )}

                        {pagination.total > 0 && (
                          <p className="mt-4 text-center text-sm text-[#FCFAFA]/50">
                            Showing{" "}
                            {(pagination.page - 1) * pagination.pageSize + 1}–
                            {Math.min(
                              pagination.page * pagination.pageSize,
                              pagination.total,
                            )}{" "}
                            of {pagination.total} articles
                          </p>
                        )}
                      </motion.div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="empty-state"
                      variants={fadeEntrance}
                      initial="hidden"
                      animate="visible"
                      exit="exit"
                      className="text-center py-16"
                    >
                      <h2 className="text-xl lg:text-2xl text-[#FCFAFA]/60 mb-4">
                        {emptyMessage}
                      </h2>
                      <div className="flex flex-wrap gap-3 justify-center">
                        {trimmedSearch && (
                          <button
                            type="button"
                            onClick={() => handleSearchChange("")}
                            className="bg-[#232323] text-[#FCFAFA] px-6 py-3 rounded-lg hover:bg-[#767EF6] hover:text-white transition-all"
                          >
                            Clear search
                          </button>
                        )}
                        {(activeCategory !== "All" || trimmedSearch) && (
                          <button
                            type="button"
                            onClick={clearFilters}
                            className="bg-[#232323] text-[#FCFAFA] px-6 py-3 rounded-lg hover:bg-[#FCFAFA] hover:text-[#191919] transition-all"
                          >
                            View all articles
                          </button>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <AnimatePresence>
                  {postsLoading && posts.length > 0 ? (
                    <PostsLoadingSpinner key="list-overlay" overlay />
                  ) : null}
                </AnimatePresence>
              </div>

              {!postsLoading && <PopularBlogs posts={popularPosts} />}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};

export default AuthorPage;
