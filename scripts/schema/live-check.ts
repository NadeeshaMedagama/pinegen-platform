/**
 * Polite live-site & preview schema checker (spec: A10 Live column · Phase 9 step 3).
 *
 * Usage:
 *   npx tsx scripts/schema/live-check.ts [sitemapUrl] [--out schema-live-report.md] [--limit N]
 *     [--site-origin https://www.pinegen.ai] [--forwarded-host www.pinegen.ai|none] [--urls urls.txt]
 *
 * Preview runs (when sitemapUrl origin !== siteOrigin):
 * - Rewrites canonical sitemap `<loc>` URLs to the preview origin before fetching, while keeping
 *   `siteOrigin` (`https://www.pinegen.ai`) for canonical/@id validation.
 * - Sends `X-Forwarded-Host: www.pinegen.ai` (unless `--forwarded-host none`) AND strips the single
 *   non-production host-guard `noindex, nofollow` tag if a reverse proxy (e.g. Vercel) overwrites
 *   `X-Forwarded-Host`, so real page-level `robots` directives are verified without false positives.
 * - If `VERCEL_AUTOMATION_BYPASS_SECRET` is set in the environment, sends it as the
 *   `x-vercel-protection-bypass` header on every HTTP request (sitemap, pages, author links, probes).
 *
 * Production runs (when sitemapUrl origin === siteOrigin):
 * - Enforces that every indexable page emits strictly 1 `<meta name="robots">` tag.
 *
 * Defaults to https://www.pinegen.ai/sitemap.xml.
 * Rate-limited to <= 2 req/s, 15s timeout per request, User-Agent: PineGen-Schema-Check.
 * Writes `schema-live-report.md` and exits non-zero on any check failure.
 * Never runs in Jest or CI.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import getConfig from "@/app/utils/config";
import { SchemaIds } from "@/lib/schema/ids";
import { REGION_CODES } from "@/lib/schema/templates/PageSchemaInput";
import {
  analyzeLivePage,
  checkNotFoundPage,
  formatLiveCheckMarkdownReport,
  parseSitemapXml,
  type LivePageCheckResult,
} from "@/scripts/schema/liveCheckAnalyzer";

const DEFAULT_SITE_ORIGIN = new SchemaIds(getConfig().MAIN_DOMAIN).root;
const DEFAULT_SITEMAP_URL = `${DEFAULT_SITE_ORIGIN}/sitemap.xml`;
const DEFAULT_REPORT_PATH = "schema-live-report.md";
const USER_AGENT = "PineGen-Schema-Check";
const REQUEST_TIMEOUT_MS = 15_000;
const MIN_REQUEST_INTERVAL_MS = 500; // <= 2 requests per second
const REGIONAL_PREFIXES = REGION_CODES.filter((code) => code !== "global");
const REGIONAL_PATH_RE = new RegExp(`^\\/(?:${REGIONAL_PREFIXES.join("|")})(?:\\/|$)`, "i");

export interface CliOptions {
  readonly sitemapUrl: string;
  readonly siteOrigin: string;
  readonly forwardedHost: string | null;
  readonly vercelBypassSecret: string | null;
  readonly urlsFile: string | null;
  readonly reportPath: string;
  readonly limit: number | null;
}

/** Build HTTP request headers for every live-check request (including optional Vercel protection bypass). */
export function buildRequestHeaders(options: {
  readonly forwardedHost: string | null;
  readonly vercelBypassSecret: string | null;
}): Record<string, string> {
  const headers: Record<string, string> = {
    "User-Agent": USER_AGENT,
    Accept: "text/html,application/xml,*/*",
  };
  if (options.forwardedHost) {
    headers["X-Forwarded-Host"] = options.forwardedHost;
  }
  const secret = options.vercelBypassSecret?.trim();
  if (secret) {
    headers["x-vercel-protection-bypass"] = secret;
  }
  return headers;
}

/** Rewrite a canonical URL to the target preview origin while preserving path and query string. */
export function toTargetFetchUrl(
  canonicalUrl: string,
  targetOrigin: string,
  siteOrigin: string,
): string {
  const cleanTarget = targetOrigin.replace(/\/+$/, "");
  const cleanSite = siteOrigin.replace(/\/+$/, "");
  if (cleanTarget === cleanSite) return canonicalUrl;
  try {
    const parsed = new URL(canonicalUrl);
    if (parsed.origin === cleanSite) {
      return `${cleanTarget}${parsed.pathname}${parsed.search}`;
    }
    return canonicalUrl;
  } catch {
    return canonicalUrl;
  }
}

export function parseArgs(
  argv: readonly string[],
  env: Readonly<Record<string, string | undefined>> = process.env,
): CliOptions {
  let sitemapUrl = DEFAULT_SITEMAP_URL;
  let siteOrigin = DEFAULT_SITE_ORIGIN;
  let forwardedHostArg: string | undefined;
  let urlsFile: string | null = null;
  let reportPath = DEFAULT_REPORT_PATH;
  let limit: number | null = null;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (!arg) continue;
    if (arg === "--out" && argv[i + 1]) {
      reportPath = argv[i + 1] ?? DEFAULT_REPORT_PATH;
      i += 1;
    } else if (arg === "--site-origin" && argv[i + 1]) {
      siteOrigin = new SchemaIds(argv[i + 1] ?? DEFAULT_SITE_ORIGIN).root;
      i += 1;
    } else if (arg === "--forwarded-host" && argv[i + 1]) {
      forwardedHostArg = argv[i + 1];
      i += 1;
    } else if (arg === "--urls" && argv[i + 1]) {
      urlsFile = argv[i + 1] ?? null;
      i += 1;
    } else if (arg === "--limit" && argv[i + 1]) {
      const parsed = Number.parseInt(argv[i + 1] ?? "", 10);
      if (Number.isFinite(parsed) && parsed > 0) limit = parsed;
      i += 1;
    } else if (!arg.startsWith("--")) {
      sitemapUrl = arg;
    }
  }

  const targetOrigin = new URL(sitemapUrl).origin;
  const isPreview = targetOrigin !== siteOrigin;
  const forwardedHost =
    forwardedHostArg !== undefined
      ? forwardedHostArg.toLowerCase() === "none"
        ? null
        : forwardedHostArg
      : isPreview
        ? new URL(siteOrigin).host
        : null;
  const vercelBypassSecret =
    (env.VERCEL_AUTOMATION_BYPASS_SECRET ?? "").trim() || null;

  return {
    sitemapUrl,
    siteOrigin,
    forwardedHost,
    vercelBypassSecret,
    urlsFile,
    reportPath,
    limit,
  };
}

class PoliteFetcher {
  private nextAllowedTime = 0;
  private readonly forwardedHost: string | null;
  private readonly vercelBypassSecret: string | null;

  constructor(forwardedHost: string | null, vercelBypassSecret: string | null) {
    this.forwardedHost = forwardedHost;
    this.vercelBypassSecret = vercelBypassSecret;
  }

  async getText(
    url: string,
  ): Promise<{ readonly status: number; readonly text: string; readonly redirected: boolean }> {
    const now = Date.now();
    const waitMs = this.nextAllowedTime - now;
    if (waitMs > 0) {
      await new Promise<void>((resolveTimer) => setTimeout(resolveTimer, waitMs));
    }
    this.nextAllowedTime = Date.now() + MIN_REQUEST_INTERVAL_MS;

    const headers = buildRequestHeaders({
      forwardedHost: this.forwardedHost,
      vercelBypassSecret: this.vercelBypassSecret,
    });

    const response = await fetch(url, {
      method: "GET",
      headers,
      redirect: "follow",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    const text = await response.text();
    return { status: response.status, text, redirected: response.redirected };
  }
}

async function expandSitemapUrls(
  fetcher: PoliteFetcher,
  rootSitemapUrl: string,
  targetOrigin: string,
  siteOrigin: string,
): Promise<{ readonly urls: string[]; readonly error: string | null }> {
  const visitedSitemaps = new Set<string>();
  const queue: string[] = [rootSitemapUrl];
  const collectedUrls: string[] = [];

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current || visitedSitemaps.has(current)) continue;
    visitedSitemaps.add(current);

    const fetchUrl = toTargetFetchUrl(current, targetOrigin, siteOrigin);
    const { status, text } = await fetcher.getText(fetchUrl);
    if (status < 200 || status >= 300) {
      return {
        urls: [],
        error: `Failed to fetch sitemap ${fetchUrl} (HTTP ${String(status)})`,
      };
    }
    const { urls, childSitemaps } = parseSitemapXml(text);
    for (const u of urls) collectedUrls.push(u);
    for (const child of childSitemaps) {
      if (!visitedSitemaps.has(child)) queue.push(child);
    }
  }

  return { urls: [...new Set(collectedUrls)], error: null };
}

function readUrlsFromFile(filePath: string, siteOrigin: string): string[] {
  const raw = readFileSync(resolve(process.cwd(), filePath), "utf8");
  const urls: string[] = [];
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    if (trimmed.startsWith("/")) {
      urls.push(`${siteOrigin}${trimmed}`);
    } else if (/^https?:\/\//i.test(trimmed)) {
      urls.push(trimmed);
    }
  }
  return [...new Set(urls)];
}

/** Order global pages first so global FAQ fingerprints are captured before regional D3 checks. */
function orderGlobalFirst(urls: readonly string[]): string[] {
  return [...urls].sort((a, b) => {
    const pathA = new URL(a).pathname;
    const pathB = new URL(b).pathname;
    const regA = REGIONAL_PATH_RE.test(pathA) ? 1 : 0;
    const regB = REGIONAL_PATH_RE.test(pathB) ? 1 : 0;
    if (regA !== regB) return regA - regB;
    return pathA.localeCompare(pathB);
  });
}

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));
  const targetOrigin = new URL(options.sitemapUrl).origin;
  const siteOrigin = options.siteOrigin;
  const isPreviewRun = targetOrigin !== siteOrigin;
  const fetcher = new PoliteFetcher(
    options.forwardedHost,
    options.vercelBypassSecret,
  );

  console.log(
    `[live-check] Mode: ${isPreviewRun ? `preview (target=${targetOrigin}, siteOrigin=${siteOrigin}, X-Forwarded-Host=${options.forwardedHost ?? "none"}, vercelBypass=${options.vercelBypassSecret ? "on" : "off"})` : `production (${siteOrigin}, vercelBypass=${options.vercelBypassSecret ? "on" : "off"})`}`,
  );

  let rawUrls: string[];
  if (options.urlsFile) {
    console.log(`[live-check] Loading URLs from file: ${options.urlsFile}`);
    rawUrls = readUrlsFromFile(options.urlsFile, siteOrigin);
  } else {
    console.log(`[live-check] Fetching sitemap: ${options.sitemapUrl}`);
    const sitemapResult = await expandSitemapUrls(
      fetcher,
      options.sitemapUrl,
      targetOrigin,
      siteOrigin,
    );
    if (sitemapResult.error) {
      console.error(`[live-check] ${sitemapResult.error}`);
      process.exitCode = 1;
      return;
    }
    rawUrls = sitemapResult.urls;
  }

  const allUrls = orderGlobalFirst(rawUrls);
  const urlsToCheck = options.limit ? allUrls.slice(0, options.limit) : allUrls;
  console.log(`[live-check] Checking ${String(urlsToCheck.length)} URLs at <= 2 req/s...`);

  const globalFaqFingerprints = new Map<string, string>();
  const results: LivePageCheckResult[] = [];
  const checkedUrlSet = new Set<string>();
  const discoveredAuthorLinks = new Set<string>();

  for (const url of urlsToCheck) {
    checkedUrlSet.add(url);
    const fetchUrl = toTargetFetchUrl(url, targetOrigin, siteOrigin);
    try {
      const { status, text, redirected } = await fetcher.getText(fetchUrl);
      const res = analyzeLivePage({
        url,
        status,
        html: text,
        siteOrigin,
        globalFaqFingerprints,
        redirected,
        ignorePreviewNoindexGuard: isPreviewRun,
        strictSingleRobots: !isPreviewRun,
      });
      if (
        res.faqSetKey &&
        res.faqFingerprint &&
        !REGIONAL_PATH_RE.test(new URL(url).pathname)
      ) {
        globalFaqFingerprints.set(res.faqSetKey, res.faqFingerprint);
      }
      for (const href of res.authorLinks) {
        const absolute = href.startsWith("http")
          ? href
          : `${siteOrigin}${href.startsWith("/") ? href : `/${href}`}`;
        discoveredAuthorLinks.add(absolute);
      }
      results.push(res);
    } catch (err) {
      results.push({
        url,
        status: 0,
        canonical: null,
        issues: [
          {
            check: "fetch",
            severity: "error",
            message: err instanceof Error ? err.message : String(err),
          },
        ],
        faqSetKey: null,
        faqFingerprint: null,
        authorLinks: [],
        hasOffers: false,
      });
    }
  }

  // Verify author links found in posts open real author profiles (N29)
  const authorLinkResults: LivePageCheckResult[] = [];
  for (const authorUrl of discoveredAuthorLinks) {
    if (checkedUrlSet.has(authorUrl)) continue;
    const fetchUrl = toTargetFetchUrl(authorUrl, targetOrigin, siteOrigin);
    try {
      const { status, text } = await fetcher.getText(fetchUrl);
      authorLinkResults.push(
        analyzeLivePage({
          url: authorUrl,
          status,
          html: text,
          siteOrigin,
          ignorePreviewNoindexGuard: isPreviewRun,
          strictSingleRobots: !isPreviewRun,
        }),
      );
    } catch (err) {
      authorLinkResults.push({
        url: authorUrl,
        status: 0,
        canonical: null,
        issues: [
          {
            check: "author-link",
            severity: "error",
            message: err instanceof Error ? err.message : String(err),
          },
        ],
        faqSetKey: null,
        faqFingerprint: null,
        authorLinks: [],
        hasOffers: false,
      });
    }
  }

  // Probe not-found routes to confirm zero page schema (N7 / A10)
  const notFoundProbes = [
    `${siteOrigin}/resources/pinegen-ai-blogs/__schema-live-check-missing-post__`,
    `${siteOrigin}/resources/authors/__schema-live-check-missing-author__`,
  ];
  const notFoundResults: LivePageCheckResult[] = [];
  for (const probeUrl of notFoundProbes) {
    const fetchUrl = toTargetFetchUrl(probeUrl, targetOrigin, siteOrigin);
    try {
      const { status, text } = await fetcher.getText(fetchUrl);
      notFoundResults.push(
        checkNotFoundPage({
          url: probeUrl,
          status,
          html: text,
          siteOrigin,
        }),
      );
    } catch (err) {
      notFoundResults.push({
        url: probeUrl,
        status: 0,
        canonical: null,
        issues: [
          {
            check: "not-found-fetch",
            severity: "error",
            message: err instanceof Error ? err.message : String(err),
          },
        ],
        faqSetKey: null,
        faqFingerprint: null,
        authorLinks: [],
        hasOffers: false,
      });
    }
  }

  const report = formatLiveCheckMarkdownReport({
    sitemapUrl: options.urlsFile ? `${options.sitemapUrl} (urls: ${options.urlsFile})` : options.sitemapUrl,
    generatedAt: new Date().toISOString(),
    totalUrls: urlsToCheck.length,
    results,
    notFoundResults,
    authorLinkResults,
  });

  const outPath = resolve(process.cwd(), options.reportPath);
  writeFileSync(outPath, report, "utf8");

  const errorCount = [...results, ...notFoundResults, ...authorLinkResults].filter((r) =>
    r.issues.some((i) => i.severity === "error"),
  ).length;

  console.log(`[live-check] Report written to ${outPath}. Failed pages: ${String(errorCount)}`);
  if (errorCount > 0) {
    process.exitCode = 1;
  }
}

if (require.main === module) {
  void main().catch((err) => {
    console.error("[live-check] Fatal error:", err instanceof Error ? err.message : String(err));
    process.exitCode = 1;
  });
}
