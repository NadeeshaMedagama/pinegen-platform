import { getSectionIdFromPostAttributes } from "@/app/lib/resourceRouting";
import { serverLogger } from "@/lib/serverLogger";
import getConfig from "@/app/utils/config";

const BLOG_ENDPOINTS = ["pine-script-ais", "pine-script-ai-hot-blogs"] as const;

type CacheEntry =
  | { kind: "hit"; categoryId: string; expiresAtMs: number }
  | { kind: "miss"; expiresAtMs: number };

type BlogSlugCacheStore = {
  entries: Map<string, CacheEntry>;
  inFlight: Map<string, Promise<string | null>>;
};

const HIT_TTL_MS = 60 * 60 * 1000;
const MISS_TTL_MS = 5 * 60 * 1000;
const MAX_ENTRIES = 2000;
const EXPIRY_JITTER_MS = 60 * 1000;

function extractCategoryName(categoryRaw: unknown): string | null {
  if (typeof categoryRaw === "string") return categoryRaw;
  if (categoryRaw && typeof categoryRaw === "object") {
    if ("data" in categoryRaw && typeof (categoryRaw as any).data?.attributes?.name === "string") {
      return (categoryRaw as any).data.attributes.name;
    }
    if (typeof (categoryRaw as any).name === "string") {
      return (categoryRaw as any).name;
    }
  }
  return null;
}

function getStore(): BlogSlugCacheStore {
  const g = globalThis as { __pinegenBlogSlugCache?: BlogSlugCacheStore };
  if (!g.__pinegenBlogSlugCache) {
    g.__pinegenBlogSlugCache = {
      entries: new Map(),
      inFlight: new Map(),
    };
  }
  return g.__pinegenBlogSlugCache;
}

function pruneStore(store: BlogSlugCacheStore, now: number): void {
  if (store.entries.size <= MAX_ENTRIES) return;
  for (const [key, entry] of store.entries) {
    if (entry.expiresAtMs <= now) store.entries.delete(key);
    if (store.entries.size <= MAX_ENTRIES * 0.8) break;
  }
  if (store.entries.size > MAX_ENTRIES) {
    const oldest = [...store.entries.entries()].sort(
      (a, b) => a[1].expiresAtMs - b[1].expiresAtMs,
    );
    for (let i = 0; i < oldest.length - MAX_ENTRIES; i++) {
      store.entries.delete(oldest[i]![0]);
    }
  }
}

function getStrapiUrlFromEnv(): string {
  const raw =
    process.env.STRAPI_URL ||
    process.env.NEXT_PUBLIC_STRAPI_URL ||
    process.env.STRAPI_API_URL ||
    "";
  const fromProcess = String(raw).replace(/\/+$/, "");
  if (fromProcess) return fromProcess;

  try {
    return String(getConfig().STRAPI_URL || "").replace(/\/+$/, "");
  } catch {
    return "";
  }
}

function extractCategoryId(attributes: unknown): string | null {
  if (!attributes || typeof attributes !== "object") return null;
  const categoryRaw = (attributes as { category?: unknown }).category;
  const categoryName = extractCategoryName(categoryRaw);

  const sectionId = getSectionIdFromPostAttributes({
    ...(attributes as Record<string, unknown>),
    ...(categoryName ? { category: categoryName } : null),
  });
  return sectionId ? String(sectionId) : null;
}

async function fetchCategoryIdFromStrapi(
  strapiUrl: string,
  slug: string,
): Promise<string | null> {
  const safeSlug = String(slug || "").trim();
  if (!safeSlug || !strapiUrl) return null;

  for (const endpoint of BLOG_ENDPOINTS) {
    const url =
      `${strapiUrl}/api/${endpoint}` +
      `?filters[slug][$eqi]=${encodeURIComponent(safeSlug)}` +
      `&fields[0]=slug&fields[1]=Types` +
      `&populate[category][fields][0]=name`;

    const fallbackUrl =
      `${strapiUrl}/api/${endpoint}` +
      `?filters[slug][$containsi]=${encodeURIComponent(safeSlug)}` +
      `&fields[0]=slug&fields[1]=Types` +
      `&populate[category][fields][0]=name` +
      `&pagination[pageSize]=100`;

    let resolved = false;

    const primaryPromise = (async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 900);
      try {
        const res = await fetch(url, {
          signal: controller.signal,
          next: { revalidate: 60 * 10 },
        });
        if (res.ok) {
          const json: { data?: unknown[] } = await res.json();
          const item = Array.isArray(json?.data) ? json.data[0] : null;
          if (item) {
            const attributes = (item as { attributes?: Record<string, unknown> })?.attributes ?? item;
            return extractCategoryId(attributes);
          }
        }
      } catch {
        // fall through
      } finally {
        clearTimeout(timeout);
      }
      return null;
    })();

    const fallbackPromise = (async () => {
      const controller2 = new AbortController();
      const timeout2 = setTimeout(() => controller2.abort(), 1200);
      try {
        const res = await fetch(fallbackUrl, {
          signal: controller2.signal,
          next: { revalidate: 60 * 10 },
        });
        if (res.ok) {
          const json: { data?: unknown[] } = await res.json();
          if (Array.isArray(json?.data) && json.data.length > 0) {
            for (const item of json.data) {
              const attributes = (item as { attributes?: Record<string, unknown> })?.attributes ?? item;
              if (!attributes || typeof attributes !== "object") continue;
              
              const storedSlug = String((attributes as { slug?: unknown }).slug || "").trim().toLowerCase();
              if (storedSlug === safeSlug.toLowerCase()) {
                const categoryId = extractCategoryId(attributes);
                if (categoryId) {
                  if (!resolved) {
                    serverLogger.info(`Blog post found via $containsi fallback`, {
                      endpoint,
                      slug: safeSlug,
                    });
                  }
                  return categoryId;
                }
              }
            }
          }
        }
      } catch {
        // fall through
      } finally {
        clearTimeout(timeout2);
      }
      return null;
    })();

    const categoryId = await new Promise<string | null>((resolve) => {
      let completed = 0;
      const checkDone = () => {
        if (++completed === 2 && !resolved) resolve(null);
      };
      
      const handleResult = (res: string | null) => {
        if (res && !resolved) {
          resolved = true;
          resolve(res);
        } else {
          checkDone();
        }
      };
      
      primaryPromise.then(handleResult);
      fallbackPromise.then(handleResult);
    });

    if (categoryId) return categoryId;
  }

  return null;
}

/** Resolve blog slug → resources category with process-wide cache + in-flight dedup. */
export async function resolveCategoryIdForSlug(
  slug: string,
): Promise<string | null> {
  const key = String(slug || "")
    .trim()
    .toLowerCase();
  if (!key) return null;

  const store = getStore();
  const now = Date.now();
  const cached = store.entries.get(key);
  if (cached && cached.expiresAtMs > now) {
    return cached.kind === "hit" ? cached.categoryId : null;
  }

  const existing = store.inFlight.get(key);
  if (existing) return existing;

  const strapiUrl = getStrapiUrlFromEnv();
  const promise = fetchCategoryIdFromStrapi(strapiUrl, key).then((categoryId) => {
    const jitter = Math.floor(Math.random() * EXPIRY_JITTER_MS);
    const ttlMs = categoryId ? HIT_TTL_MS + jitter : MISS_TTL_MS + jitter;
    store.entries.set(
      key,
      categoryId
        ? { kind: "hit", categoryId, expiresAtMs: Date.now() + ttlMs }
        : { kind: "miss", expiresAtMs: Date.now() + ttlMs },
    );
    store.inFlight.delete(key);
    pruneStore(store, Date.now());
    return categoryId;
  });

  store.inFlight.set(key, promise);
  return promise;
}
