import type { NextRequest } from "next/server";

type RateBucket = { count: number; resetAt: number };

const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 30;
const MAX_BUCKETS = 10_000;

function getRateLimitBuckets(): Map<string, RateBucket> {
  const g = globalThis as { __pinegenGeoApiRate?: Map<string, RateBucket> };
  if (!g.__pinegenGeoApiRate) {
    g.__pinegenGeoApiRate = new Map();
  }
  return g.__pinegenGeoApiRate;
}

function pruneRateLimitBuckets(buckets: Map<string, RateBucket>, now: number): void {
  if (buckets.size <= MAX_BUCKETS) return;
  for (const [key, bucket] of buckets) {
    if (now > bucket.resetAt) buckets.delete(key);
    if (buckets.size <= MAX_BUCKETS * 0.8) break;
  }
}

/** Trusted client IP for public geo APIs (requires Cloudflare on production). */
export function getTrustedClientIp(request: NextRequest): string | null {
  const isProduction = process.env.NODE_ENV === "production";
  if (isProduction && !request.headers.get("cf-ray")) {
    return null;
  }

  return (
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    null
  );
}

export function checkPublicGeoApiRateLimit(
  request: NextRequest,
): { allowed: true } | { allowed: false; retryAfterSec: number } {
  if (process.env.GEO_API_RATE_LIMIT_DISABLED === "1") {
    return { allowed: true };
  }

  const ip = getTrustedClientIp(request) || "unknown";
  const path = request.nextUrl?.pathname ?? "/api/geo";
  const key = `geo-api:${ip}:${path}`;
  const now = Date.now();
  const buckets = getRateLimitBuckets();
  const existing = buckets.get(key);

  if (!existing || now > existing.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    pruneRateLimitBuckets(buckets, now);
    return { allowed: true };
  }

  if (existing.count >= MAX_REQUESTS_PER_WINDOW) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return { allowed: true };
}
