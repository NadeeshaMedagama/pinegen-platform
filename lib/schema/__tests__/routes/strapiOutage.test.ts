/** @jest-environment node */
/**
 * Strapi outage handling for content pages (posts, guides, authors).
 *
 * A failed Strapi request must never turn a real page into a 404 ("page gone") or a wrong noindex:
 * - `fetchStrapiJson` classifies answers: 2xx → body, 4xx → null (nothing there),
 *   network error / timeout / 5xx / unreadable body → `StrapiUnavailableError`.
 * - The page paths opt in (`throwOnUnavailable: true` or the page-local post lookups) and let the
 *   error reach Next.js, which answers a temporary HTTP 500.
 * - Schema services (`AuthorService`, `ContentService`) keep the default graceful `null`.
 * - The author page shares ONE memoised lookup between `generateMetadata` and the page, so
 *   `robots` (0 posts → noindex, spec Q2) and the page schema always agree.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  StrapiUnavailableError,
  fetchStrapiJson,
  isStrapiUnavailableError,
} from "@/app/lib/strapiAvailability";
import { fetchLearnInDepthBySection } from "@/app/learn-in-depth/lib/fetchLearnInDepthBySection";
import {
  fetchAuthorBySlug,
  resolveAuthorBySlug,
} from "@/app/resources/authors/lib/authors";

const REPO_ROOT = resolve(__dirname, "../../../..");
const STRAPI = "https://cms.example.test";

type FakeAnswer =
  | { status: number; body?: unknown; badJson?: boolean }
  | { networkError: string };

let guardFetch: typeof globalThis.fetch;
const requested: string[] = [];

/** Replace fetch for one test: answers come from `answer(url)`; nothing reaches the network. */
function useFakeStrapi(answer: (url: string) => FakeAnswer): void {
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);
    requested.push(url);
    const result = answer(url);
    if ("networkError" in result) {
      throw new TypeError(result.networkError);
    }
    return {
      ok: result.status >= 200 && result.status < 300,
      status: result.status,
      json: async () => {
        if (result.badJson) throw new SyntaxError("Unexpected token < in JSON");
        return result.body;
      },
    } as unknown as Response;
  }) as typeof globalThis.fetch;
}

beforeEach(() => {
  guardFetch = globalThis.fetch;
  requested.length = 0;
  (globalThis as unknown as { __getServerConfig?: () => Record<string, string> }).__getServerConfig =
    () => ({
      STRAPI_URL: STRAPI,
      MAIN_DOMAIN: "https://www.pinegen.ai",
    });
});

afterEach(() => {
  globalThis.fetch = guardFetch;
  delete (globalThis as unknown as { __getServerConfig?: unknown }).__getServerConfig;
});

const AUTHOR_RECORD = {
  id: 7,
  documentId: "abc",
  name: "Alex Boardon",
  slug: "alex-boardon",
  bio: "Writes about Pine Script.",
  createdAt: "2026-08-07T08:05:45.991Z",
  updatedAt: "2026-08-07T08:06:15.087Z",
};

const GUIDE_RECORD = {
  id: 3,
  documentId: "guide",
  title: "The Complete Beginner's Guide to Pine Script AI",
  slug: "pine-script-ai-fundamentals",
  createdAt: "2026-11-03T10:40:05.127Z",
  updatedAt: "2026-11-03T10:40:05.087Z",
  publishedAt: "2026-11-03T10:40:05.127Z",
};

describe("fetchStrapiJson: found / not found / unavailable", () => {
  it("returns the body on 2xx and null on 4xx (Strapi answered: nothing there)", async () => {
    useFakeStrapi((url) =>
      url.includes("missing") ? { status: 404 } : { status: 200, body: { data: [1] } },
    );
    await expect(fetchStrapiJson(`${STRAPI}/api/x`)).resolves.toEqual({ data: [1] });
    await expect(fetchStrapiJson(`${STRAPI}/api/missing`)).resolves.toBeNull();
  });

  it.each<[string, FakeAnswer]>([
    ["a network error", { networkError: "fetch failed" }],
    ["a 5xx answer", { status: 503 }],
    ["an unreadable body", { status: 200, badJson: true }],
  ])("throws StrapiUnavailableError on %s", async (_label, answer) => {
    useFakeStrapi(() => answer);
    const error = await fetchStrapiJson(`${STRAPI}/api/x`).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(StrapiUnavailableError);
    expect(isStrapiUnavailableError(error)).toBe(true);
  });
});

describe("Author lookup: real 404 vs Strapi outage", () => {
  it("keeps the graceful default for schema services: a failed request counts as no author", async () => {
    useFakeStrapi(() => ({ networkError: "connect timeout" }));
    await expect(fetchAuthorBySlug(STRAPI, "alex-boardon")).resolves.toBeNull();
  });

  it.each<[string, FakeAnswer]>([
    ["a network error", { networkError: "connect timeout" }],
    ["a 5xx answer", { status: 502 }],
  ])("the author page throws (HTTP 500, never 404) on %s", async (_label, answer) => {
    useFakeStrapi(() => answer);
    const error = await resolveAuthorBySlug(STRAPI, "alex-boardon", {
      throwOnUnavailable: true,
    }).catch((e: unknown) => e);
    expect(isStrapiUnavailableError(error)).toBe(true);
  });

  it("the author page gets null (a real 404) only when Strapi answers with no record", async () => {
    useFakeStrapi(() => ({ status: 200, body: { data: [] } }));
    await expect(
      resolveAuthorBySlug(STRAPI, "nobody", { throwOnUnavailable: true }),
    ).resolves.toBeNull();
  });

  it("returns the author when Strapi has the record", async () => {
    useFakeStrapi(() => ({ status: 200, body: { data: [AUTHOR_RECORD] } }));
    const author = await resolveAuthorBySlug(STRAPI, "Alex-Boardon", {
      throwOnUnavailable: true,
    });
    expect(author?.slug).toBe("alex-boardon");
    expect(author?.name).toBe("Alex Boardon");
    expect(requested[0]).toContain("/api/authors?filters[slug][$eq]=alex-boardon");
  });
});

describe("Guide lookup: real 404 vs Strapi outage", () => {
  it("keeps the graceful default for ContentService: a failed request counts as no guide", async () => {
    useFakeStrapi(() => ({ status: 500 }));
    await expect(fetchLearnInDepthBySection("pine-script-ai-fundamentals")).resolves.toBeNull();
  });

  it.each<[string, FakeAnswer]>([
    ["a network error", { networkError: "fetch failed" }],
    ["a 5xx answer", { status: 500 }],
  ])("the guide page throws (HTTP 500, never 404) on %s", async (_label, answer) => {
    useFakeStrapi(() => answer);
    const error = await fetchLearnInDepthBySection("pine-script-ai-fundamentals", {
      throwOnUnavailable: true,
    }).catch((e: unknown) => e);
    expect(isStrapiUnavailableError(error)).toBe(true);
  });

  it("returns null (a real 404) when Strapi answers with no guide", async () => {
    useFakeStrapi(() => ({ status: 200, body: { data: [] } }));
    await expect(
      fetchLearnInDepthBySection("pine-script-ai-fundamentals", { throwOnUnavailable: true }),
    ).resolves.toBeNull();
  });

  it("a found guide wins even if another name variant failed", async () => {
    useFakeStrapi((url) =>
      url.includes("Pine-Script") ? { status: 503 } : { status: 200, body: { data: [GUIDE_RECORD] } },
    );
    const entry = await fetchLearnInDepthBySection("Pine-Script-AI-Fundamentals", {
      throwOnUnavailable: true,
    });
    expect(entry?.attributes.slug).toBe("pine-script-ai-fundamentals");
  });
});

describe("Content pages wire the outage rule (source checks; the pages are server components)", () => {
  const read = (rel: string) => readFileSync(resolve(REPO_ROOT, rel), "utf8");

  it("post pages answer 404 only when Strapi has no post, and rethrow outages from metadata", () => {
    for (const rel of [
      "app/resources/[slug]/[postSlug]/page.tsx",
      "app/resources/[slug]/page.tsx",
    ]) {
      const src = read(rel);
      expect(src).toContain("fetchStrapiJson(");
      expect(src).toContain("if (unavailable) throw unavailable;");
      expect(src).toMatch(/if \(isStrapiUnavailableError\((?:e|error)\)\) throw (?:e|error);/);
      // no silent swallowing of the deciding lookup
      expect(src).not.toMatch(/catch \{\s*\/\/ no-op/);
    }
  });

  it("the guide page and the author page opt in to throwOnUnavailable", () => {
    expect(read("app/learn-in-depth/[slug]/page.tsx")).toContain("throwOnUnavailable: true");
    const authorSrc = read("app/resources/authors/[slug]/page.tsx");
    expect(authorSrc).toContain("throwOnUnavailable: true");
    expect(authorSrc).toContain("if (isStrapiUnavailableError(error)) throw error;");
  });

  it("author metadata and page share one memoised lookup, so robots and schema agree", () => {
    const authorSrc = read("app/resources/authors/[slug]/page.tsx");
    expect(authorSrc).toContain("const loadAuthorPage = cache(");
    expect(authorSrc.match(/await loadAuthorPage\(slug\)/g)?.length).toBe(2);
    // the old guess "posts fetch failed → assume the author has posts" is gone
    expect(authorSrc).not.toContain("hasPosts = true");
    expect(authorSrc.match(/fetchAuthorResourcePosts\(/g)?.length).toBe(1);
  });
});
