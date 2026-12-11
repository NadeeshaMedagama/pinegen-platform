/**
 * In-memory CMS API rate limits (per server instance).
 * Limits are intentionally generous so normal editing/preview never trips them;
 * they mainly block brute-force login and runaway scripts.
 */

export type CmsRateTier =
  | "login"
  | "read"
  | "write"
  | "preview"
  | "bulk"
  | "publish";

type WindowConfig = { windowMs: number; max: number };

/** Per-minute ceilings - tuned for dashboard auto-preview (~1 req/s while typing). */
const TIER_LIMITS: Record<CmsRateTier, WindowConfig> = {
  login: { windowMs: 60_000, max: 20 },
  read: { windowMs: 60_000, max: 200 },
  write: { windowMs: 60_000, max: 80 },
  preview: { windowMs: 60_000, max: 150 },
  bulk: { windowMs: 60_000, max: 30 },
  publish: { windowMs: 60_000, max: 40 },
};

const MAP_PRUNE_THRESHOLD = 800;
const MAP_PRUNE_INTERVAL_MS = 5 * 60_000;

type Counter = { count: number; resetTime: number };
const counters = new Map<string, Counter>();
let lastPruneAt = 0;

export type CmsRateLimitResult =
  | { allowed: true }
  | { allowed: false; retryAfterSec: number; reason: string };

export function isCmsRateLimitEnabled(): boolean {
  return process.env.CMS_RATE_LIMIT_DISABLED?.trim() !== "1";
}

function pruneExpired(now: number): void {
  const sizeHit = counters.size >= MAP_PRUNE_THRESHOLD;
  const intervalHit = now - lastPruneAt >= MAP_PRUNE_INTERVAL_MS;
  if (!sizeHit && !intervalHit) return;
  lastPruneAt = now;
  for (const [key, record] of counters) {
    if (now > record.resetTime) counters.delete(key);
  }
}

function counterKey(tier: CmsRateTier, ip: string, subject?: string): string {
  const sub = subject?.trim().toLowerCase() || "";
  return sub ? `${tier}:${ip}:${sub}` : `${tier}:${ip}`;
}

export function getCmsClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}

export function checkCmsRateLimit(
  tier: CmsRateTier,
  ip: string,
  subject?: string,
): CmsRateLimitResult {
  if (!isCmsRateLimitEnabled()) {
    return { allowed: true };
  }

  const cfg = TIER_LIMITS[tier];
  const now = Date.now();
  pruneExpired(now);

  const key = counterKey(tier, ip, subject);
  const record = counters.get(key);

  if (!record || now > record.resetTime) {
    counters.set(key, { count: 1, resetTime: now + cfg.windowMs });
    return { allowed: true };
  }

  record.count += 1;
  if (record.count > cfg.max) {
    const retryAfterSec = Math.max(
      1,
      Math.ceil((record.resetTime - now) / 1000),
    );
    return {
      allowed: false,
      retryAfterSec,
      reason: `CMS rate limit exceeded (${cfg.max}/min). Try again shortly.`,
    };
  }

  return { allowed: true };
}

/** Reset login counter after a successful sign-in (avoids punishing typos then success). */
export function clearCmsRateLimit(
  tier: CmsRateTier,
  ip: string,
  subject?: string,
): void {
  counters.delete(counterKey(tier, ip, subject));
}
