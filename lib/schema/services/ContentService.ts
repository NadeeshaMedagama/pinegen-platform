/**
 * ContentService: read-only Phase 3 wrapper around `app/lib/resourcePosts.ts`,
 * `app/lib/resourceSections.ts`, `app/lib/resourceRouting.ts`, and
 * `app/learn-in-depth/lib/fetchLearnInDepthBySection.ts`.
 * Maps posts, guides, and collections to schema-ready structures without changing UI or D16 sort
 * behavior yet (page, D15 and D16 changes happen in Phase 8) (spec: A6.5 · S7 · S8 · R3 · E3 · N15 · Phase 3 step 4).
 */
import {
  getLearnInDepthSection,
  type LearnInDepthSectionConfig,
} from "@/app/lib/LearnInDepth";
import {
  getPostModifiedDate,
  getPostPublishDate,
} from "@/app/lib/resourceDates";
import {
  fetchAllResourcePosts,
  filterResourcePosts,
  mergeAndSortResourcePosts,
  type ResourceBlogPost,
} from "@/app/lib/resourcePosts";
import {
  getCategoryIdFromTitle,
  getResourceItemUrlFromPost,
  getSectionIdFromPostAttributes,
} from "@/app/lib/resourceRouting";
import {
  RESOURCE_SECTIONS,
  type ResourceSectionId,
} from "@/app/lib/resourceSections";
import { fetchLearnInDepthBySection } from "@/app/learn-in-depth/lib/fetchLearnInDepthBySection";
import getConfig from "@/app/utils/config";
import { isoDate } from "@/lib/schema/core/fields";
import { silentLogger, type SchemaLogger } from "@/lib/schema/core/logger";
import { toPlainText } from "@/lib/schema/core/plainText";
import { requestMemo } from "@/lib/schema/core/requestMemo";
import { SchemaIds } from "@/lib/schema/ids";
import type { ArticleAuthorInput } from "@/lib/schema/nodes/level2-parts/ArticleNode";
import { AuthorService } from "@/lib/schema/services/AuthorService";
import { FaqService } from "@/lib/schema/services/FaqService";
import { ImageService } from "@/lib/schema/services/ImageService";
import type {
  ArticleContent,
  CollectionPostSummary,
  IAuthorService,
  IContentService,
  IFaqService,
  IImageService,
  ImageInput,
  RawFaqInputItem,
  ResourceCategoryInfo,
} from "@/lib/schema/services/interfaces";

export interface ContentServiceDeps {
  readonly ids?: SchemaIds;
  readonly logger?: SchemaLogger;
  readonly imageService?: IImageService;
  readonly authorService?: IAuthorService;
  readonly faqService?: IFaqService;
  readonly strapiBaseUrl?: string;
  readonly fetchAllResourcePostsFn?: (strapiUrl: string) => Promise<ResourceBlogPost[]>;
  readonly fetchGuideBySectionFn?: (sectionId: string) => Promise<unknown>;
}

function unwrapAttrs(raw: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const record = raw as Record<string, unknown>;
  if (
    record.attributes &&
    typeof record.attributes === "object" &&
    !Array.isArray(record.attributes)
  ) {
    return record.attributes as Record<string, unknown>;
  }
  return record;
}

function validIsoDateOrUndefined(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return isoDate.safeParse(trimmed).success ? trimmed : undefined;
}

function firstPlainText(candidates: readonly unknown[]): string | undefined {
  for (const candidate of candidates) {
    if (typeof candidate !== "string") continue;
    const plain = toPlainText(candidate);
    if (plain) return plain;
  }
  return undefined;
}

function extractRawPostFaq(attrs: Record<string, unknown>): RawFaqInputItem[] {
  const raw = attrs.FAQ ?? attrs.faq;
  if (!Array.isArray(raw)) return [];
  return raw as RawFaqInputItem[];
}

export class ContentService implements IContentService {
  private readonly ids: SchemaIds;
  private readonly logger: SchemaLogger;
  private readonly imageService: IImageService;
  private readonly authorService: IAuthorService;
  private readonly faqService: IFaqService;
  private readonly strapiBaseUrl?: string;
  private readonly fetchAllResourcePostsFn: NonNullable<
    ContentServiceDeps["fetchAllResourcePostsFn"]
  >;
  private readonly fetchGuideBySectionFn: NonNullable<
    ContentServiceDeps["fetchGuideBySectionFn"]
  >;
  private readonly listPostsMemoized: () => Promise<readonly ResourceBlogPost[]>;

  constructor(deps: ContentServiceDeps = {}) {
    this.ids = deps.ids ?? new SchemaIds(getConfig().MAIN_DOMAIN);
    this.logger = deps.logger ?? silentLogger;
    this.strapiBaseUrl = deps.strapiBaseUrl;
    this.imageService =
      deps.imageService ??
      new ImageService({
        ids: this.ids,
        logger: this.logger,
        strapiBaseUrl: this.strapiBaseUrl,
      });
    this.authorService =
      deps.authorService ??
      new AuthorService({
        ids: this.ids,
        logger: this.logger,
        imageService: this.imageService,
        strapiBaseUrl: this.strapiBaseUrl,
      });
    this.faqService = deps.faqService ?? new FaqService();
    this.fetchAllResourcePostsFn =
      deps.fetchAllResourcePostsFn ?? fetchAllResourcePosts;
    this.fetchGuideBySectionFn =
      deps.fetchGuideBySectionFn ?? fetchLearnInDepthBySection;

    this.listPostsMemoized = requestMemo(async () => {
      const strapiUrl = (this.strapiBaseUrl ?? getConfig().STRAPI_URL ?? "")
        .trim()
        .replace(/\/+$/, "");
      if (!strapiUrl) return [];
      const posts = await this.fetchAllResourcePostsFn(strapiUrl);
      return mergeAndSortResourcePosts(posts);
    });
  }

  /** Fetch all published resource posts from Strapi sorted by existing production ordering (spec: A6.5 · E3). */
  async listPosts(): Promise<readonly ResourceBlogPost[]> {
    return this.listPostsMemoized();
  }

  /** Filter and project resource posts into collection `ListItem` inputs matching server HTML order (spec: ItemList · E3). */
  filterCollectionPosts(options: {
    readonly posts: readonly ResourceBlogPost[];
    readonly categoryIdOrTitle?: string;
    readonly searchQuery?: string;
    readonly limit?: number;
  }): readonly CollectionPostSummary[] {
    const categoryTitle = options.categoryIdOrTitle
      ? (this.resolveCategory(options.categoryIdOrTitle)?.title ?? options.categoryIdOrTitle)
      : "All";

    const filtered = filterResourcePosts({
      posts: [...options.posts],
      activeCategory: categoryTitle,
      searchQuery: options.searchQuery ?? "",
    });

    const sliced =
      typeof options.limit === "number" && options.limit >= 0
        ? filtered.slice(0, options.limit)
        : filtered;

    return sliced
      .map((post) => {
        const title = toPlainText(String(post.attributes?.title ?? ""));
        const path = getResourceItemUrlFromPost(post);
        if (!title || !path) return null;
        return {
          title,
          url: this.ids.absolute(path),
        };
      })
      .filter((item): item is CollectionPostSummary => item !== null);
  }

  /** Resolve a category section config + canonical URL by section id or display title (spec: R3 · Breadcrumb · articleSection). */
  resolveCategory(idOrTitle: string): ResourceCategoryInfo | null {
    const trimmed = (idOrTitle || "").trim();
    if (!trimmed) return null;

    const categoryId = getCategoryIdFromTitle(trimmed);
    const section = RESOURCE_SECTIONS.find(
      (entry) =>
        entry.id === categoryId ||
        entry.id.toLowerCase() === trimmed.toLowerCase() ||
        entry.title.toLowerCase() === trimmed.toLowerCase(),
    );
    if (!section) return null;

    return {
      id: section.id,
      title: section.title,
      description: section.description,
      metaTitle: section.metaTitle,
      metaDescription: section.metaDescription,
      canonicalUrl: this.ids.absolute(`/resources/${section.id}`),
    };
  }

  /** Fetch and convert a learn-in-depth guide section entry into `ArticleContent` (spec: A6.5 · R3). */
  async getGuideBySection(sectionId: string): Promise<{
    readonly section: LearnInDepthSectionConfig | null;
    readonly article: ArticleContent | null;
  }> {
    const section = getLearnInDepthSection(sectionId.trim()) ?? null;
    if (!section) {
      return { section: null, article: null };
    }
    const rawEntry = await this.fetchGuideBySectionFn(section.id);
    if (!rawEntry) {
      return { section, article: null };
    }
    const article = await this.toGuideArticleContent(section, rawEntry);
    return { section, article };
  }

  /** Convert a Strapi resource blog post into `ArticleContent` for `ArticleNode` (spec: S7 · S8 · R3 · N15). */
  async toBlogPostContent(
    post: ResourceBlogPost,
    options: {
      readonly categoryId?: ResourceSectionId;
      readonly author?: ArticleAuthorInput;
    } = {},
  ): Promise<ArticleContent | null> {
    const attrs = unwrapAttrs(post);
    if (!attrs) return null;

    const headline = toPlainText(String(attrs.title ?? ""));
    if (!headline) return null;

    const sectionId: ResourceSectionId =
      options.categoryId ??
      getSectionIdFromPostAttributes(attrs) ??
      "pinegen-ai-blogs";
    const category = this.resolveCategory(sectionId);
    const articleUrl = this.ids.absolute(getResourceItemUrlFromPost(post));

    const description = firstPlainText([
      attrs.metadescription,
      attrs.metaDescription,
      attrs.summaryBox,
      attrs.summeryBox,
      attrs.summary,
      attrs.description,
    ]);

    const coverImage: ImageInput | null = this.imageService.extractPostCoverImage
      ? this.imageService.extractPostCoverImage(attrs, {
          template: "article",
          canonicalUrl: articleUrl,
        })
      : (() => {
          const url = this.imageService.extractPostCoverUrl(attrs, {
            template: "article",
            canonicalUrl: articleUrl,
          });
          return url ? { url } : null;
        })();
    const image = coverImage?.url;
    const imageWidth = coverImage?.width;
    const imageHeight = coverImage?.height;

    const datePublished = validIsoDateOrUndefined(getPostPublishDate(attrs));
    const dateModified = validIsoDateOrUndefined(getPostModifiedDate(attrs));
    const author = options.author ?? (await this.authorService.resolveForPost(attrs));
    const faqItems = this.faqService.normalizeItems(extractRawPostFaq(attrs));

    return {
      variant: "blogPost",
      headline,
      ...(description ? { description } : {}),
      ...(image ? { image } : {}),
      ...(imageWidth && imageHeight ? { imageWidth, imageHeight } : {}),
      ...(datePublished ? { datePublished } : {}),
      ...(dateModified ? { dateModified } : {}),
      author,
      categoryId: sectionId,
      ...(category ? { categoryPageUrl: category.canonicalUrl, articleSection: category.title } : {}),
      ...(faqItems.length > 0 ? { faqItems } : {}),
    };
  }

  /** Convert a Strapi learn-in-depth guide entry into `ArticleContent` (spec: S7 · S8 · R3 · N15). */
  async toGuideArticleContent(
    section: LearnInDepthSectionConfig,
    rawEntry: unknown,
    options: { readonly author?: ArticleAuthorInput } = {},
  ): Promise<ArticleContent | null> {
    const attrs = unwrapAttrs(rawEntry);
    if (!attrs) return null;

    const headline =
      toPlainText(String(attrs.title ?? "")) || toPlainText(section.title);
    if (!headline) return null;

    const articleUrl = this.ids.absolute(`/learn-in-depth/${section.id}`);
    const description = firstPlainText([
      attrs.metadescription,
      attrs.metaDescription,
      attrs.summaryBox,
      attrs.summeryBox,
      attrs.summary,
      attrs.description,
      section.metaDescription,
      section.description,
    ]);

    const coverImage: ImageInput | null = this.imageService.extractPostCoverImage
      ? this.imageService.extractPostCoverImage(attrs, {
          template: "article",
          canonicalUrl: articleUrl,
        })
      : (() => {
          const url = this.imageService.extractPostCoverUrl(attrs, {
            template: "article",
            canonicalUrl: articleUrl,
          });
          return url ? { url } : null;
        })();
    const image = coverImage?.url;
    const imageWidth = coverImage?.width;
    const imageHeight = coverImage?.height;

    const datePublished = validIsoDateOrUndefined(getPostPublishDate(attrs));
    const dateModified = validIsoDateOrUndefined(getPostModifiedDate(attrs));
    const author = options.author ?? (await this.authorService.resolveForPost(attrs));
    const faqItems = this.faqService.normalizeItems(extractRawPostFaq(attrs));

    return {
      variant: "guide",
      headline,
      ...(description ? { description } : {}),
      ...(image ? { image } : {}),
      ...(imageWidth && imageHeight ? { imageWidth, imageHeight } : {}),
      ...(datePublished ? { datePublished } : {}),
      ...(dateModified ? { dateModified } : {}),
      author,
      ...(faqItems.length > 0 ? { faqItems } : {}),
    };
  }
}
