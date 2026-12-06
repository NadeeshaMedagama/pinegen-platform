import { NextResponse } from "next/server";
import { z } from "zod";
import {
  guardCmsContentMutation,
  requireCmsPermission,
} from "@/lib/cms/cms-api-guard";
import { cmsEnvironmentKeyFromRequest } from "@/lib/cms/environment";
import { isEditableCmsPage } from "@/lib/cms/parse-cms-payload";
import { isCmsPageAvailableForLocale } from "@/lib/cms/region-page-config";
import {
  CmsLockConflictError,
  CmsLockRepository,
  cmsPageLockKey,
  cmsRouteSeoLockKey,
} from "@/lib/cms/repository/CmsLockRepository";
import { logCmsAudit } from "@/lib/cms/cms-audit-log";
import { getCmsClientIp } from "@/lib/cms/cms-rate-limit";

const lockSchema = z
  .object({
    resourceType: z.enum(["page", "routeSeo"]).optional(),
    page: z.string().min(1).max(64),
    locale: z.string().min(1).max(16),
    pathname: z.string().min(1).max(512).optional(),
    force: z.boolean().optional(),
  })
  .strict()
  .refine(
    (value) =>
      (value.resourceType ?? "page") === "page" || Boolean(value.pathname),
    {
      message: "Route SEO locks require a pathname.",
      path: ["pathname"],
    },
  );

function conflictResponse(error: CmsLockConflictError): NextResponse {
  return NextResponse.json(
    {
      error: error.message,
      lock: {
        ownerEmail: error.lock.ownerEmail,
        expiresAt: error.lock.expiresAt,
      },
    },
    { status: 423 },
  );
}

export async function POST(req: Request) {
  const writeGuard = guardCmsContentMutation(req);
  if (writeGuard) return writeGuard;

  const auth = await requireCmsPermission(req, "content:draft", "write");
  if (auth instanceof NextResponse) return auth;

  const body = await req.json().catch(() => null);
  const parsed = lockSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { page, locale, pathname, force } = parsed.data;
  const resourceType = parsed.data.resourceType ?? "page";
  if (
    resourceType === "page" &&
    (!isEditableCmsPage(page) || !isCmsPageAvailableForLocale(page, locale))
  ) {
    return NextResponse.json({ error: "Invalid page or locale" }, { status: 400 });
  }

  try {
    const envKey = cmsEnvironmentKeyFromRequest(req);
    const resourceKey =
      resourceType === "routeSeo" && pathname
        ? cmsRouteSeoLockKey(pathname)
        : cmsPageLockKey(page, locale);
    const lock = await new CmsLockRepository().acquire({
      envKey,
      resourceKey,
      session: auth,
      force: force && auth.role === "admin",
    });

    logCmsAudit("cms.lock.acquire", {
      page,
      locale,
      pathname,
      resourceType,
      envKey,
      owner: auth.email,
      ip: getCmsClientIp(req),
    });

    return NextResponse.json({ ok: true, lock });
  } catch (e) {
    if (e instanceof CmsLockConflictError) return conflictResponse(e);
    const msg = e instanceof Error ? e.message : "Could not acquire edit lock";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const writeGuard = guardCmsContentMutation(req);
  if (writeGuard) return writeGuard;

  const auth = await requireCmsPermission(req, "content:draft", "write");
  if (auth instanceof NextResponse) return auth;

  const body = await req.json().catch(() => null);
  const parsed = lockSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const envKey = cmsEnvironmentKeyFromRequest(req);
    const resourceType = parsed.data.resourceType ?? "page";
    const resourceKey =
      resourceType === "routeSeo" && parsed.data.pathname
        ? cmsRouteSeoLockKey(parsed.data.pathname)
        : cmsPageLockKey(parsed.data.page, parsed.data.locale);
    await new CmsLockRepository().release({
      envKey,
      resourceKey,
      session: auth,
      force: parsed.data.force && auth.role === "admin",
    });

    logCmsAudit("cms.lock.release", {
      page: parsed.data.page,
      locale: parsed.data.locale,
      pathname: parsed.data.pathname,
      resourceType,
      envKey,
      owner: auth.email,
      ip: getCmsClientIp(req),
    });

    return NextResponse.json({ ok: true });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Could not release edit lock";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

