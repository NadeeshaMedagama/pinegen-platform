/** @jest-environment node */
/**
 * Server-side `/resources` and category post lists (DECISIONS.md PR-12, spec E3).
 *
 * `fetchResourcesFirstPage` (`app/lib/resourceCollection.server.ts`) must:
 * - cache each Strapi list for 5 minutes in Next.js's Data Cache (`unstable_cache`, tag `strapi-resources-list`);
 * - run the hot-post and regular-post calls in parallel and still return exactly the old sequential result;
 * - give every Strapi call a timeout;
 * - keep serving the last cached list when Strapi fails or is slow, and with no cached list throw
 *   `StrapiUnavailableError` so the page answers HTTP 500 (never a 200 page with an empty list).
 *
 * The Data Cache stand-in below follows Next.js 16 `unstable_cache` (next/dist/server/web/spec-extension/
 * unstable-cache.js): a fresh entry is returned as is; a stale entry is returned at once while the function
 * re-runs in the background, and a failed background run keeps the stale entry; a miss runs the function and
 * a failure reaches the caller with nothing cached. Values round-trip through JSON, as Next.js stores them.
 * Nothing here reaches the network: Strapi answers come from fakes.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  RESOURCES_LIST_CACHE_TAG,
  RESOURCES_LIST_REVALIDATE_SECONDS,
  RESOURCES_LIST_TIMEOUT_MS,
  fetchResourcesFirstPage,
  type DataCacheWrapper,
  type StrapiJsonFetcher,
} from "@/app/lib/resourceCollection.server";
import { StrapiUnavailableError, isStrapiUnavailableError } from "@/app/lib/strapiAvailability";

const REPO_ROOT = resolve(__dirname, "../../../..");
const STRAPI = "https://cms.example.test";
const CATEGORY = "Pine Script Strategies";

interface FakeEntry {
  readonly json: string;
  readonly storedAt: number;
}

/** In-memory stand-in for Next.js `unstable_cache` with a controllable clock. */
function createFakeDataCache() {
  let clock = 0;
  const entries = new Map<string, FakeEntry>();
  const backgroundRuns: Promise<void>[] = [];
  const registrations: Array<{ keyParts: string[]; revalidate: number; tags: string[] }> = [];

  const wrapper: DataCacheWrapper = <TArgs extends unknown[], TResult>(
    fn: (...args: TArgs) => Promise<TResult>,
    keyParts: string[],
    options: { revalidate: number; tags: string[] },
  ) => {
    registrations.push({ keyParts, revalidate: options.revalidate, tags: [...options.tags] });
    return async (...args: TArgs): Promise<TResult> => {
      const key = JSON.stringify([keyParts, args]);
      const entry = entries.get(key);
      if (entry) {
        if (clock - entry.storedAt >= options.revalidate * 1000) {
          backgroundRuns.push(
            fn(...args).then(
              (value) => {
                entries.set(key, { json: JSON.stringify(value), storedAt: clock });
              },
              () => {
                /* Next.js logs the failed background run and keeps the stale entry */
              },
            ),
          );
        }
        return JSON.parse(entry.json) as TResult;
      }
      const value = await fn(...args);
      entries.set(key, { json: JSON.stringify(value), storedAt: clock });
      return JSON.parse(JSON.stringify(value)) as TResult;
    };
  };

  return {
    wrapper,
    entries,
    registrations,
    advance(ms: number) {
      clock += ms;
    },
    async settleBackground() {
      await Promise.all(backgroundRuns.splice(0));
    },
  };
}

let nextId = 1;
function strapiPost(slug: string, extra: Record<string, unknown> = {}) {
  nextId += 1;
  return {
    id: nextId,
    documentId: `doc-${slug}`,
    title: `Title ${slug}`,
    slug,
    description: `About ${slug}`,
    createdAt: "2026-03-01T10:00:00.000Z",
    updatedAt: "2026-03-02T10:00:00.000Z",
    publishedAt: "2026-11-01T10:00:00.000Z",
    Types: [],
    category: { name: CATEGORY },
    ...extra,
  };
}

function regularPosts(count: number) {
  return Array.from({ length: count }, (_, i) => strapiPost(`regular-post-${i + 1}`));
}

interface StrapiCall {
  readonly url: string;
  readonly init: RequestInit | undefined;
}

/** A Strapi stand-in that answers with the given hot and regular lists (or a failure). */
function createFakeStrapi(answers: {
  hot?: unknown[] | "down" | "4xx";
  regular?: unknown[] | "down" | "4xx";
  total?: number;
}) {
  const calls: StrapiCall[] = [];
  const fetchJson: StrapiJsonFetcher = async (url, init) => {
    calls.push({ url, init });
    const answer = url.includes("/api/pine-script-ai-hot-blogs?") ? answers.hot : answers.regular;
    if (answer === "down") throw new StrapiUnavailableError("request failed (ECONNREFUSED)");
    if (answer === "4xx") return null;
    const data = answer ?? [];
    return { data, meta: { pagination: { total: answers.total ?? data.length } } };
  };
  return { calls, fetchJson };
}

const slugs = (posts: ReadonlyArray<{ attributes: { slug: string } }>) =>
  posts.map((post) => post.attributes.slug);

describe("fetchResourcesFirstPage: cached, parallel, time-limited Strapi lists (PR-12)", () => {
  it("caches both lists in the Data Cache for 5 minutes under the shared list tag", async () => {
    const cache = createFakeDataCache();
    const strapi = createFakeStrapi({ regular: regularPosts(9), total: 120 });

    await fetchResourcesFirstPage({ strapiUrl: STRAPI }, { cache: cache.wrapper, fetchJson: strapi.fetchJson });

    expect(RESOURCES_LIST_REVALIDATE_SECONDS).toBe(300);
    expect(RESOURCES_LIST_TIMEOUT_MS).toBe(5_000);
    expect(RESOURCES_LIST_CACHE_TAG).toBe("strapi-resources-list");
    expect(cache.registrations).toHaveLength(2);
    for (const registration of cache.registrations) {
      expect(registration.revalidate).toBe(300);
      expect(registration.tags).toEqual(["strapi-resources-list"]);
    }
    expect(cache.entries.size).toBe(2);
  });

  it("serves a cached list without asking Strapi again", async () => {
    const cache = createFakeDataCache();
    const strapi = createFakeStrapi({ regular: regularPosts(9), total: 120 });
    const deps = { cache: cache.wrapper, fetchJson: strapi.fetchJson };

    const first = await fetchResourcesFirstPage({ strapiUrl: STRAPI }, deps);
    expect(strapi.calls).toHaveLength(2);

    cache.advance(60_000); // 1 minute later: still fresh
    const second = await fetchResourcesFirstPage({ strapiUrl: STRAPI }, deps);
    expect(strapi.calls).toHaveLength(2);
    expect(second).toEqual(first);
    expect(slugs(second.firstPagePosts)).toHaveLength(9);
    expect(second.totalRegularCount).toBe(120);
  });

  it("keeps one cache entry per category, so the hub and a category never share a list", async () => {
    const cache = createFakeDataCache();
    const strapi = createFakeStrapi({ regular: regularPosts(9) });
    const deps = { cache: cache.wrapper, fetchJson: strapi.fetchJson };

    await fetchResourcesFirstPage({ strapiUrl: STRAPI }, deps);
    await fetchResourcesFirstPage({ strapiUrl: STRAPI, activeCategory: CATEGORY }, deps);

    // hot list shared (it is filtered per category in memory), regular list per category
    expect(cache.entries.size).toBe(3);
    const regularUrls = strapi.calls.map((c) => c.url).filter((u) => u.includes("/api/pine-script-ais?"));
    expect(regularUrls).toHaveLength(2);
    expect(regularUrls[1]).toContain(encodeURIComponent(CATEGORY).replace(/%20/g, "+"));
  });

  it("starts the hot-post and regular-post calls together (in parallel)", async () => {
    const cache = createFakeDataCache();
    const pending: Array<{ url: string; resolve: (value: unknown) => void }> = [];
    const fetchJson: StrapiJsonFetcher = (url) =>
      new Promise((resolveAnswer) => {
        pending.push({ url, resolve: resolveAnswer });
      });

    const result = fetchResourcesFirstPage({ strapiUrl: STRAPI }, { cache: cache.wrapper, fetchJson });
    await new Promise((r) => setImmediate(r));

    // both requests are already out before either has answered
    expect(pending).toHaveLength(2);
    for (const call of pending) {
      call.resolve(
        call.url.includes("/api/pine-script-ai-hot-blogs?")
          ? { data: [] }
          : { data: regularPosts(9), meta: { pagination: { total: 40 } } },
      );
    }
    const data = await result;
    expect(data.firstPagePosts).toHaveLength(9);
    expect(data.totalRegularCount).toBe(40);
  });

  it("asks for a full page of regular posts and trims it after the hot posts, exactly like the old sequential query", async () => {
    const cache = createFakeDataCache();
    const hot = [strapiPost("hot-post-1", { Types: [CATEGORY] }), strapiPost("hot-post-2", { Types: [CATEGORY] })];
    const strapi = createFakeStrapi({ hot, regular: regularPosts(9), total: 57 });

    const data = await fetchResourcesFirstPage(
      { strapiUrl: STRAPI, activeCategory: CATEGORY },
      { cache: cache.wrapper, fetchJson: strapi.fetchJson },
    );

    const regularUrl = strapi.calls.find((c) => c.url.includes("/api/pine-script-ais?"))?.url ?? "";
    const params = new URL(regularUrl).searchParams;
    expect(params.get("pagination[start]")).toBe("0");
    expect(params.get("pagination[limit]")).toBe("9");
    expect(params.get("sort")).toBe("createdAt:desc");

    // old algorithm: limit = 9 - 2 hot = 7 regular posts; total from Strapi's pagination meta
    expect(slugs(data.regularPosts)).toEqual(
      Array.from({ length: 7 }, (_, i) => `regular-post-${i + 1}`),
    );
    expect(slugs(data.firstPagePosts)).toEqual([
      "hot-post-1",
      "hot-post-2",
      ...Array.from({ length: 7 }, (_, i) => `regular-post-${i + 1}`),
    ]);
    expect(data.totalRegularCount).toBe(57);
    expect(data.initialCategoryTitle).toBe(CATEGORY);
  });

  it("when hot posts already fill the page, shows no regular posts (as before) and ignores a failed regular call", async () => {
    const cache = createFakeDataCache();
    const hot = Array.from({ length: 9 }, (_, i) => strapiPost(`hot-only-${i + 1}`));
    const strapi = createFakeStrapi({ hot, regular: "down" });

    const data = await fetchResourcesFirstPage(
      { strapiUrl: STRAPI },
      { cache: cache.wrapper, fetchJson: strapi.fetchJson },
    );
    expect(data.firstPagePosts).toHaveLength(9);
    expect(data.regularPosts).toEqual([]);
    expect(data.totalRegularCount).toBe(0);
  });

  it("gives each Strapi call a timeout: a slow Strapi ends in StrapiUnavailableError instead of hanging", async () => {
    const cache = createFakeDataCache();
    const realFetch = globalThis.fetch;
    const started: string[] = [];
    // a Strapi that accepts the request and never answers until the request is aborted
    globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        started.push(String(input));
        const signal = init?.signal;
        if (!signal) return; // would hang forever: the test fails on its own timeout
        signal.addEventListener("abort", () => reject(signal.reason), { once: true });
      })) as typeof globalThis.fetch;
    try {
      const startedAt = Date.now();
      const error = await fetchResourcesFirstPage(
        { strapiUrl: STRAPI },
        { cache: cache.wrapper, timeoutMs: 50 },
      ).catch((e: unknown) => e);
      expect(isStrapiUnavailableError(error)).toBe(true);
      expect(String((error as Error).message)).toMatch(/timeout|abort/i);
      expect(Date.now() - startedAt).toBeLessThan(2_000);
      expect(started).toHaveLength(2);
      expect(cache.entries.size).toBe(0);
    } finally {
      globalThis.fetch = realFetch;
    }
  });

  it("Strapi down with no cached list: throws StrapiUnavailableError (page answers 500), never an empty 200 list", async () => {
    for (const failure of ["down", "5xx"] as const) {
      const cache = createFakeDataCache();
      const fetchJson: StrapiJsonFetcher = async () => {
        throw new StrapiUnavailableError(failure === "down" ? "request failed (ECONNREFUSED)" : "HTTP 503");
      };
      const error = await fetchResourcesFirstPage({ strapiUrl: STRAPI }, { cache: cache.wrapper, fetchJson }).catch(
        (e: unknown) => e,
      );
      expect(error).toBeInstanceOf(StrapiUnavailableError);
      expect(cache.entries.size).toBe(0);
    }
  });

  it("Strapi down with a cached list: keeps serving the last list, also after it goes stale", async () => {
    const cache = createFakeDataCache();
    let strapiUp = true;
    const fetchJson: StrapiJsonFetcher = async (url) => {
      if (!strapiUp) throw new StrapiUnavailableError("request failed (ECONNREFUSED)");
      return url.includes("/api/pine-script-ai-hot-blogs?")
        ? { data: [] }
        : { data: regularPosts(9), meta: { pagination: { total: 120 } } };
    };
    const deps = { cache: cache.wrapper, fetchJson };
    const cached = await fetchResourcesFirstPage({ strapiUrl: STRAPI }, deps);

    strapiUp = false;
    cache.advance(10 * 60_000); // 10 minutes: past the 5-minute window, so every entry is stale
    const whileDown = await fetchResourcesFirstPage({ strapiUrl: STRAPI }, deps);
    await cache.settleBackground(); // the background refresh failed...
    const stillDown = await fetchResourcesFirstPage({ strapiUrl: STRAPI }, deps);
    await cache.settleBackground();

    expect(whileDown).toEqual(cached); // ...so the last list is still served
    expect(stillDown).toEqual(cached);
    expect(slugs(stillDown.firstPagePosts)).toHaveLength(9);
  });

  it("slow Strapi with a cached list: answers from the cache at once; the background refresh is time-limited too", async () => {
    const cache = createFakeDataCache();
    const realFetch = globalThis.fetch;
    let slow = false;
    let slowRequests = 0;
    let abortedRequests = 0;
    globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (slow) {
        slowRequests += 1;
        return new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener(
            "abort",
            () => {
              abortedRequests += 1;
              reject(init.signal?.reason);
            },
            { once: true },
          );
        });
      }
      const body = url.includes("/api/pine-script-ai-hot-blogs?")
        ? { data: [] }
        : { data: regularPosts(9), meta: { pagination: { total: 120 } } };
      return Promise.resolve({ ok: true, status: 200, json: async () => body } as unknown as Response);
    }) as typeof globalThis.fetch;
    try {
      const deps = { cache: cache.wrapper, timeoutMs: 50 };
      const cached = await fetchResourcesFirstPage({ strapiUrl: STRAPI }, deps);
      slow = true;
      cache.advance(10 * 60_000);

      const fromCache = await fetchResourcesFirstPage({ strapiUrl: STRAPI }, deps);
      expect(fromCache).toEqual(cached);
      // the answer came from the cache while both refresh requests were still waiting on the slow Strapi
      expect(slowRequests).toBe(2);
      expect(abortedRequests).toBe(0);

      await cache.settleBackground(); // each refresh gives up at its 50 ms timeout instead of hanging
      expect(abortedRequests).toBe(2);
      expect(await fetchResourcesFirstPage({ strapiUrl: STRAPI }, deps)).toEqual(cached);
    } finally {
      globalThis.fetch = realFetch;
    }
  });

  it("a refused post-list query (4xx) is an outage, not an empty page; a refused hot list is just empty", async () => {
    const regularRefused = createFakeStrapi({ hot: [], regular: "4xx" });
    const error = await fetchResourcesFirstPage(
      { strapiUrl: STRAPI },
      { cache: createFakeDataCache().wrapper, fetchJson: regularRefused.fetchJson },
    ).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(StrapiUnavailableError);

    const hotRefused = createFakeStrapi({ hot: "4xx", regular: regularPosts(9), total: 30 });
    const data = await fetchResourcesFirstPage(
      { strapiUrl: STRAPI },
      { cache: createFakeDataCache().wrapper, fetchJson: hotRefused.fetchJson },
    );
    expect(data.hotPosts).toEqual([]);
    expect(data.firstPagePosts).toHaveLength(9);
  });

  it("a missing STRAPI_URL is an outage too (no silent empty list)", async () => {
    const error = await fetchResourcesFirstPage(
      { strapiUrl: "  " },
      { cache: createFakeDataCache().wrapper, fetchJson: async () => ({ data: [] }) },
    ).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(StrapiUnavailableError);
  });

  it("sends the timeout signal and no-store on every request (the Data Cache entry holds the result)", async () => {
    const strapi = createFakeStrapi({ regular: regularPosts(3) });
    await fetchResourcesFirstPage({ strapiUrl: STRAPI }, { cache: createFakeDataCache().wrapper, fetchJson: strapi.fetchJson });
    expect(strapi.calls).toHaveLength(2);
    for (const call of strapi.calls) {
      expect(call.init?.signal).toBeInstanceOf(AbortSignal);
      expect(call.init?.cache).toBe("no-store");
    }
  });
});

describe("Wiring (source checks; the pages are server components)", () => {
  const read = (rel: string) => readFileSync(resolve(REPO_ROOT, rel), "utf8");

  it("the server module is server-only and caches with unstable_cache", () => {
    const src = read("app/lib/resourceCollection.server.ts");
    expect(src).toMatch(/^import "server-only";$/m);
    expect(src).toMatch(/import \{ unstable_cache \} from "next\/cache";/);
    expect(src).not.toContain("new Date().toISOString()");
  });

  it("/resources and the category pages load page 1 through the cached server module", () => {
    for (const rel of ["app/resources/page.tsx", "app/resources/[slug]/page.tsx"]) {
      const src = read(rel);
      expect(src).toContain('import { fetchResourcesFirstPage } from "@/app/lib/resourceCollection.server";');
    }
    // the client-safe module no longer fetches (ResourcesPageClient imports it)
    const clientSafe = read("app/lib/resourceCollection.ts");
    expect(clientSafe).not.toMatch(/export async function fetchResourcesFirstPage/);
    expect(clientSafe).not.toMatch(/\bfetch\(/);
    expect(read("app/resources/ResourcesPageClient.tsx")).not.toContain("resourceCollection.server");
  });
});
