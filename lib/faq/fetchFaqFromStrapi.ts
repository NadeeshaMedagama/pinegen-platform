/**
 * Server-only: fetches FAQ data from Strapi.
 * Used by the FAQ API route and the FAQ page for SSR + JSON-LD.
 */

import type { FAQCategory, FAQItem, FAQData } from "./types";
import getConfig from "@/app/utils/config";
import { serverLogger } from "@/lib/serverLogger";

interface StrapiResponse<T> {
  data: T[] | T;
  meta?: {
    pagination?: {
      page: number;
      pageSize: number;
      pageCount: number;
      total: number;
    };
  };
}

const FETCH_TIMEOUT_MS = 15000;
const FETCH_RETRIES = 3;
const FETCH_RETRY_DELAY_MS = 800;

const BASE_FETCH_OPTIONS: RequestInit = {
  cache: "no-store",
  headers: { "Content-Type": "application/json" },
};

/**
 * Fetch with retries for transient network errors (e.g. undici timeouts).
 * Retries only when fetch throws; does not retry on 4xx/5xx.
 */
async function fetchWithRetry(
  url: string,
  attempt = 1
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      ...BASE_FETCH_OPTIONS,
      signal: controller.signal,
    });
    return res;
  } catch (e) {
    if (attempt < FETCH_RETRIES) {
      await new Promise((r) => setTimeout(r, FETCH_RETRY_DELAY_MS * attempt));
      return fetchWithRetry(url, attempt + 1);
    }
    throw e;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Resolve Strapi URL: getConfig() first (from config.js), then process.env for serverless/QA.
 * Matches how policy APIs resolve STRAPI_URL so FAQ works on all environments.
 */
function getStrapiUrl(): string {
  const fromConfig = getConfig().STRAPI_URL;
  if (fromConfig) return fromConfig;
  return (typeof process !== "undefined" && process.env?.STRAPI_URL) || "";
}

/** Normalize Strapi data to array (handles both array and single object responses). */
function toDataArray<T>(data: T[] | T | null | undefined): T[] {
  if (data == null) return [];
  return Array.isArray(data) ? data : [data];
}

/**
 * Fetches all FAQ categories and items from Strapi and returns them grouped by category.
 * Returns null if Strapi is not configured or fetch fails.
 * @param overrideStrapiUrl - When provided (e.g. from API route with file/env fallback), use this instead of getConfig().
 */
export async function fetchFaqFromStrapi(overrideStrapiUrl?: string): Promise<FAQData | null> {
  const strapiUrl = overrideStrapiUrl || getStrapiUrl();
  if (!strapiUrl) {
    await serverLogger.warn("[FAQ Strapi] STRAPI_URL is not configured", {});
    return null;
  }

  try {
    const categories = await fetchAllCategories(strapiUrl);
    const faqItems = await fetchAllFaqItems(strapiUrl);
    const faqsByCategory = groupFaqsByCategory(categories, faqItems);
    return { categories, faqsByCategory };
  } catch (err) {
    await serverLogger.error(
      "[FAQ Strapi] Failed to fetch FAQ data",
      err instanceof Error ? err : new Error(String(err)),
      { strapiUrl }
    );
    return null;
  }
}

async function fetchAllCategories(strapiUrl: string): Promise<FAQCategory[]> {
  const out: FAQCategory[] = [];
  let page = 1;
  const pageSize = 100;
  let usePublishedFilter = true;

  while (true) {
    const filterPart = usePublishedFilter ? "&filters[publishedAt][$notNull]=true" : "";
    const url = `${strapiUrl}/api/faq-categories?populate=*&sort=order:asc&pagination[page]=${page}&pagination[pageSize]=${pageSize}${filterPart}`;
    let res: Response | null = null;
    try {
      res = await fetchWithRetry(url);
    } catch (e) {
      await serverLogger.error("[FAQ Strapi] faq-categories fetch failed", e instanceof Error ? e : new Error(String(e)), { url });
      break;
    }

    if (!res?.ok && page === 1 && usePublishedFilter && (res?.status === 400 || res?.status === 404)) {
      usePublishedFilter = false;
      await serverLogger.debug("[FAQ Strapi] faq-categories retrying without publishedAt filter", { status: res?.status });
      continue;
    }

    if (!res?.ok) {
      if (page === 1) {
        const text = await res?.text().catch(() => "");
        await serverLogger.warn("[FAQ Strapi] faq-categories non-OK response", {
          status: res?.status,
          statusText: res?.statusText,
          url,
          body: text?.slice(0, 200),
        });
      }
      break;
    }

    let data: StrapiResponse<unknown>;
    try {
      data = await res.json();
    } catch (e) {
      await serverLogger.error("[FAQ Strapi] faq-categories JSON parse failed", e instanceof Error ? e : new Error(String(e)), { url });
      break;
    }

    const items = toDataArray(data.data);
    if (items.length === 0 && page === 1) {
      await serverLogger.debug("[FAQ Strapi] faq-categories returned no data", { url });
    }

    for (const item of items as any[]) {
      const isFlat = !item.attributes && item.name !== undefined;
      const attrs = isFlat ? item : item.attributes || item;
      out.push({
        id: item.id,
        name: attrs.name ?? item.name ?? "",
        slug: attrs.slug ?? item.slug ?? "",
        order: attrs.order ?? item.order ?? 999,
      });
    }

    const pagination = data.meta?.pagination;
    if (!pagination || page >= pagination.pageCount) break;
    page++;
  }

  out.sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
  return out;
}

async function fetchAllFaqItems(strapiUrl: string): Promise<FAQItem[]> {
  const out: FAQItem[] = [];
  let page = 1;
  const pageSize = 100;
  let populateFormat = "populate[faq_category]=*";
  let usePublishedFilter = true;

  while (true) {
    const filterPart = usePublishedFilter ? "&filters[publishedAt][$notNull]=true" : "";
    const url = `${strapiUrl}/api/faq-items?${populateFormat}&sort=order:asc&pagination[page]=${page}&pagination[pageSize]=${pageSize}${filterPart}`;
    let res: Response | null = null;
    try {
      res = await fetchWithRetry(url);
    } catch (e) {
      await serverLogger.error("[FAQ Strapi] faq-items fetch failed", e instanceof Error ? e : new Error(String(e)), { url });
      break;
    }

    let requestedUrl = url;
    if ((!res || !res.ok) && page === 1 && usePublishedFilter && (res?.status === 400 || res?.status === 404)) {
      usePublishedFilter = false;
      await serverLogger.debug("[FAQ Strapi] faq-items retrying without publishedAt filter", { status: res?.status });
      continue;
    }
    if ((!res || !res.ok) && page === 1) {
      populateFormat = "populate=faq_category";
      const filterPartRetry = usePublishedFilter ? "&filters[publishedAt][$notNull]=true" : "";
      requestedUrl = `${strapiUrl}/api/faq-items?${populateFormat}&sort=order:asc&pagination[page]=${page}&pagination[pageSize]=${pageSize}${filterPartRetry}`;
      try {
        res = await fetchWithRetry(requestedUrl);
      } catch (e) {
        await serverLogger.error("[FAQ Strapi] faq-items retry fetch failed", e instanceof Error ? e : new Error(String(e)), { url: requestedUrl });
        break;
      }
    }

    if (!res?.ok) {
      if (page === 1) {
        const text = await res?.text().catch(() => "");
        await serverLogger.warn("[FAQ Strapi] faq-items non-OK response", {
          status: res?.status,
          statusText: res?.statusText,
          url: requestedUrl,
          body: text?.slice(0, 200),
        });
      }
      break;
    }

    let data: StrapiResponse<unknown>;
    try {
      data = await res.json();
    } catch (e) {
      await serverLogger.error("[FAQ Strapi] faq-items JSON parse failed", e instanceof Error ? e : new Error(String(e)), { url });
      break;
    }

    const items = toDataArray(data.data);
    if (items.length === 0 && page === 1) {
      await serverLogger.debug("[FAQ Strapi] faq-items returned no data", { url });
    }

    for (const item of items as any[]) {
      const isFlat = !item.attributes && item.question !== undefined;
      const attrs = isFlat ? item : item.attributes || item;

      let category: FAQCategory | undefined;
      const categoryData =
        attrs.faq_category?.data ??
        attrs.faq_category ??
        item.faq_category?.data ??
        item.faq_category ??
        attrs.category?.data ??
        attrs.category ??
        item.category?.data ??
        item.category;

      if (categoryData && typeof categoryData === "object") {
        const catIsFlat = !categoryData.attributes && categoryData.name !== undefined;
        const catAttrs = catIsFlat ? categoryData : categoryData.attributes || categoryData;
        category = {
          id: categoryData.id,
          name: catAttrs.name ?? categoryData.name ?? "",
          slug: catAttrs.slug ?? categoryData.slug ?? "",
          order: catAttrs.order ?? categoryData.order ?? 999,
        };
      }

      let answer: string = attrs.answer ?? item.answer ?? "";
      if (typeof answer === "object" && answer !== null) {
        const o = answer as Record<string, unknown>;
        if (typeof o.text === "string") answer = o.text;
        else if (typeof o.html === "string") answer = o.html;
        else if (Array.isArray(o)) {
          answer = (o as any[])
            .map((block: any) => {
              if (typeof block === "string") return block;
              if (block?.text) return block.text;
              if (block?.children) return block.children.map((c: any) => c?.text ?? "").join("");
              return "";
            })
            .join("\n");
        } else {
          answer = JSON.stringify(o);
        }
      }
      out.push({
        id: item.id,
        documentId: item.documentId ?? attrs.documentId,
        question: attrs.question ?? item.question ?? "",
        answer: String(answer),
        order: attrs.order ?? item.order ?? null,
        category,
      });
    }

    const pagination = data.meta?.pagination;
    if (!pagination || page >= pagination.pageCount) break;
    page++;
  }

  out.sort((a, b) => {
    const oa = a.order ?? 999999;
    const ob = b.order ?? 999999;
    return oa !== ob ? oa - ob : a.id - b.id;
  });
  return out;
}

function groupFaqsByCategory(
  categories: FAQCategory[],
  faqItems: FAQItem[]
): Record<string, FAQItem[]> {
  const faqsByCategory: Record<string, FAQItem[]> = {};
  for (const cat of categories) faqsByCategory[cat.slug] = [];

  for (const faq of faqItems) {
    if (!faq.category) continue;
    const slug = typeof faq.category === "object" && "slug" in faq.category ? faq.category.slug : "";
    if (slug && faqsByCategory[slug] !== undefined) faqsByCategory[slug].push(faq);
  }
  return faqsByCategory;
}
