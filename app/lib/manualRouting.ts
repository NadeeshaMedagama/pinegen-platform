import { NEW_GEO_REGIONS } from "@/app/lib/regionNav";

export type ManualCategoryId =
  | "gettingStarted"
  | "coreWorkflow"
  | "creditsBilling"
  | "support";

export type ManualArticleId =
  | "welcome"
  | "createAccount"
  | "emailVerification"
  | "loginIssues"
  | "goodPrompt"
  | "longPrompts"
  | "chatMemory"
  | "manageThreads"
  | "promptBuilder"
  | "exportSharing"
  | "settingsAccount"
  | "howCreditsWork"
  | "billingFAQ"
  | "support"
  | "troubleshootingHub";

export type ManualCategoryConfig = {
  id: ManualCategoryId;
  slug: string;
  articles: ReadonlyArray<{ id: ManualArticleId }>;
};

export const MANUAL_CATEGORIES: ReadonlyArray<ManualCategoryConfig> = [
  {
    id: "gettingStarted",
    slug: "getting-started",
    articles: [
      { id: "welcome" },
      { id: "createAccount" },
      { id: "emailVerification" },
      { id: "loginIssues" },
    ],
  },
  {
    id: "coreWorkflow",
    slug: "using-pinegen-ai",
    articles: [
      { id: "goodPrompt" },
      { id: "longPrompts" },
      { id: "chatMemory" },
      { id: "manageThreads" },
      { id: "promptBuilder" },
      { id: "exportSharing" },
      { id: "settingsAccount" },
    ],
  },
  {
    id: "creditsBilling",
    slug: "credits-limits-billing",
    articles: [
      { id: "howCreditsWork" },
      { id: "billingFAQ" },
    ],
  },
  {
    id: "support",
    slug: "support",
    articles: [{ id: "support" }, { id: "troubleshootingHub" }],
  },
] as const;

export const DEFAULT_MANUAL_CATEGORY_ID: ManualCategoryId = "gettingStarted";
export const MANUAL_ACTIVE_SECTION_STORAGE_KEY = "manualActiveSection";

function normalizeComparableSegment(value: string): string {
  const raw = String(value || "").trim();
  try {
    return decodeURIComponent(raw).trim().toLowerCase();
  } catch {
    return raw.toLowerCase();
  }
}

export function getManualCategoryById(
  categoryId: ManualCategoryId,
): ManualCategoryConfig | undefined {
  return MANUAL_CATEGORIES.find((category) => category.id === categoryId);
}

export function getManualCategoryForArticle(
  articleId: ManualArticleId,
): ManualCategoryConfig | undefined {
  return MANUAL_CATEGORIES.find((category) =>
    category.articles.some((article) => article.id === articleId),
  );
}

export function resolveManualCategory(
  categorySlug: string,
): ManualCategoryId | null {
  const normalizedCategory = normalizeComparableSegment(categorySlug);

  for (const category of MANUAL_CATEGORIES) {
    if (normalizeComparableSegment(category.slug) === normalizedCategory) {
      return category.id;
    }
  }

  return null;
}

export function getDefaultArticleForCategory(
  categoryId: ManualCategoryId,
): ManualArticleId {
  const firstArticleId = getManualCategoryById(categoryId)?.articles[0]?.id;

  if (
    firstArticleId &&
    isManualArticleInCategory(firstArticleId, categoryId)
  ) {
    return firstArticleId;
  }

  const defaultFirstArticleId =
    getManualCategoryById(DEFAULT_MANUAL_CATEGORY_ID)?.articles[0]?.id;

  if (
    defaultFirstArticleId &&
    isManualArticleInCategory(defaultFirstArticleId, DEFAULT_MANUAL_CATEGORY_ID)
  ) {
    return defaultFirstArticleId;
  }

  return "welcome";
}

export function isManualArticleInCategory(
  articleId: ManualArticleId,
  categoryId: ManualCategoryId,
): boolean {
  return Boolean(
    getManualCategoryById(categoryId)?.articles.some(
      (article) => article.id === articleId,
    ),
  );
}

export function getManualCategoryPath(
  categoryId: ManualCategoryId,
  basePath = "/help-center/user-manual",
): string {
  return basePath;
}

export function getManualPathForArticle(
  articleId: ManualArticleId,
  basePath = "/help-center/user-manual",
): string | null {
  return basePath;
}

export function getDefaultManualPath(basePath = "/help-center/user-manual"): string {
  return basePath;
}

export function isManualCategoryPath(path: string): boolean {
  const normalized = path.replace(/\/+$/, "") || "/";
  if (normalized === "/help-center/user-manual" || normalized === "/user-manual") return true;

  return /^\/(us|uk|au|sg|ar|tr|ca|sa|ae|za|ph|th|pl|nl|fr|de|hi|it|zh)\/user-manual(\/|$)/.test(normalized);
}

/** CMS locale → manual route base (`/help-center/user-manual`, `/us/user-manual`, …). */
export function manualBasePathForCmsLocale(cmsLocale: string): string {
  const loc = cmsLocale.trim().toLowerCase();
  if (!loc || loc === "en") return "/help-center/user-manual";
  if (
    loc === "us" ||
    loc === "ar" ||
    loc === "de" ||
    loc === "fr" ||
    loc === "hi" ||
    loc === "it" ||
    loc === "zh" ||
    (NEW_GEO_REGIONS as readonly string[]).includes(loc)
  ) {
    return `/${loc}/user-manual`;
  }
  return "/help-center/user-manual";
}

/** Category URL for a nav group id (known categories use slug; unknown uses id). */
export function getManualCategoryPathForGroupId(
  groupId: string,
  basePath = "/help-center/user-manual",
): string {
  return basePath;
}
