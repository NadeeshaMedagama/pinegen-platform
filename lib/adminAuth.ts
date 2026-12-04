import { timingSafeEqual } from "crypto";
import type { NextRequest } from "next/server";

const ADMIN_RATE_WINDOW_MS = 60_000;
const ADMIN_RATE_LIMIT_PER_MIN = 30;
const ADMIN_RATE_MAP_PRUNE_THRESHOLD = 500;
const ADMIN_RATE_PRUNE_INTERVAL_MS = 5 * 60_000;

const adminRequestCounts = new Map<string, { count: number; resetTime: number }>();
let lastAdminRatePruneAt = 0;

function safeEqualString(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  try {
    return timingSafeEqual(Buffer.from(a), Buffer.from(b));
  } catch {
    return false;
  }
}

function pruneExpiredAdminRateLimits(now: number): void {
  const sizeLimitHit = adminRequestCounts.size >= ADMIN_RATE_MAP_PRUNE_THRESHOLD;
  const intervalElapsed = now - lastAdminRatePruneAt >= ADMIN_RATE_PRUNE_INTERVAL_MS;
  if (!sizeLimitHit && !intervalElapsed) return;

  lastAdminRatePruneAt = now;
  for (const [key, record] of adminRequestCounts) {
    if (now > record.resetTime) {
      adminRequestCounts.delete(key);
    }
  }
}

export function getRequestClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

/** Admin API key via header only (no query string). */
export function isAdminAuthorized(request: NextRequest): boolean {
  const adminSecret = process.env.ADMIN_SECRET_KEY?.trim();
  if (!adminSecret) return false;

  const headerKey = request.headers.get("x-admin-key")?.trim();
  if (!headerKey) return false;

  return safeEqualString(headerKey, adminSecret);
}

export function checkAdminRateLimit(ip: string): {
  allowed: boolean;
  reason?: string;
} {
  const now = Date.now();
  pruneExpiredAdminRateLimits(now);

  const key = `admin:${ip}`;
  const record = adminRequestCounts.get(key);

  if (!record || now > record.resetTime) {
    adminRequestCounts.set(key, {
      count: 1,
      resetTime: now + ADMIN_RATE_WINDOW_MS,
    });
    return { allowed: true };
  }

  record.count += 1;
  if (record.count > ADMIN_RATE_LIMIT_PER_MIN) {
    return {
      allowed: false,
      reason: `Admin rate limit exceeded (${ADMIN_RATE_LIMIT_PER_MIN}/min)`,
    };
  }

  return { allowed: true };
}

export function requireAdminAccess(request: NextRequest): {
  ok: true;
} | {
  ok: false;
  status: 401 | 429;
  error: string;
} {
  if (!isAdminAuthorized(request)) {
    return { ok: false, status: 401, error: "Unauthorized" };
  }

  const ip = getRequestClientIp(request);
  const rate = checkAdminRateLimit(ip);
  if (!rate.allowed) {
    return {
      ok: false,
      status: 429,
      error: rate.reason || "Too many requests",
    };
  }

  return { ok: true };
}
