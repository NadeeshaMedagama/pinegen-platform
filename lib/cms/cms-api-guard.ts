import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  checkCmsRateLimit,
  getCmsClientIp,
  type CmsRateTier,
} from "@/lib/cms/cms-rate-limit";
import { isHostedProductionCmsRequest } from "@/lib/cms/environment";
import {
  COOKIE_NAME,
  verifyCmsSession,
  type CmsSession,
} from "@/lib/cms/session";
import {
  cmsRoleHasPermission,
  type CmsPermission,
} from "@/lib/cms/rbac";
import { CmsUserRepository } from "@/lib/cms/repository/CmsUserRepository";

export type { CmsRateTier };

function rateLimitResponse(
  reason: string,
  retryAfterSec: number,
): NextResponse {
  return NextResponse.json(
    { error: reason },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfterSec),
        "Cache-Control": "no-store",
      },
    },
  );
}

/** Public CMS login - IP only (no session yet). */
export function guardCmsLogin(req: Request): NextResponse | null {
  const ip = getCmsClientIp(req);
  const limit = checkCmsRateLimit("login", ip);
  if (limit.allowed === false) {
    return rateLimitResponse(limit.reason, limit.retryAfterSec);
  }
  return null;
}

const TIER_PERMISSION: Partial<Record<CmsRateTier, CmsPermission>> = {
  read: "content:read",
  bulk: "content:read",
  write: "content:draft",
  preview: "content:draft",
  publish: "content:publish",
};

/**
 * Authenticated CMS routes: verify session JWT, then apply per-tier rate limit.
 * Limits are keyed by IP + editor email so shared NAT does not block one editor.
 */
export async function requireCmsEditor(
  req: Request,
  tier: CmsRateTier,
): Promise<string | NextResponse> {
  const session = await requireCmsSession(req, tier);
  if (session instanceof NextResponse) return session;
  const permission = TIER_PERMISSION[tier];
  if (permission && !cmsRoleHasPermission(session.role, permission)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return session.email;
}

export async function requireCmsSession(
  req: Request,
  tier: CmsRateTier,
): Promise<CmsSession | NextResponse> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  const session = verifyCmsSession(token);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!session.isBootstrapAdmin) {
    const user = await new CmsUserRepository().findByEmail(session.email);
    if (!user || user.status !== "active" || user.role !== session.role) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const ip = getCmsClientIp(req);
  const limit = checkCmsRateLimit(tier, ip, session.email);
  if (limit.allowed === false) {
    return rateLimitResponse(limit.reason, limit.retryAfterSec);
  }

  return session;
}

export async function requireCmsPermission(
  req: Request,
  permission: CmsPermission,
  tier: CmsRateTier = "read",
): Promise<CmsSession | NextResponse> {
  const session = await requireCmsSession(req, tier);
  if (session instanceof NextResponse) return session;
  if (!cmsRoleHasPermission(session.role, permission)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  return session;
}

/**
 * Blocks content mutations from local development and non-production CMS hosts.
 * Only origins/hosts listed in CMS_PRODUCTION_WRITE_HOSTS may write to the dataset.
 */
export function guardCmsContentMutation(req: Request): NextResponse | null {
  if (isHostedProductionCmsRequest(req)) return null;
  return NextResponse.json(
    {
      error:
        "Content changes are only allowed from the hosted Production CMS. Local development is read-only and shares the production dataset.",
    },
    { status: 403 },
  );
}
