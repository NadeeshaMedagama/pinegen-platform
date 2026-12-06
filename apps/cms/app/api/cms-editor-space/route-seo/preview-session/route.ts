import { NextResponse } from "next/server";
import { invalidateAllRouteSeoBulkCache } from "@/lib/cms/all-route-seo-bulk";
import {
  guardCmsContentMutation,
  requireCmsPermission,
} from "@/lib/cms/cms-api-guard";
import { SupabaseCmsRepository } from "@/lib/cms/repository/SupabaseCmsRepository";
import { normalizeMarketingPathname } from "@/lib/cms/route-seo-storage";
import { routeSeoPayloadSchema } from "@/lib/cms/schemas";
import {
  cmsPageFromRoutePath,
  seoPayloadFromCmsMeta,
} from "@/lib/cms/cms-page-route-path";
import {
  CMS_PREVIEW_COOKIE,
  cmsEnvironmentKeyFromRequest,
  cmsPreviewEnvironmentKey,
} from "@/lib/cms/environment";
import { cmsPreviewCookieSecure } from "@/lib/cms/preview-cookie";
import { CmsRevisionConflictError } from "@/lib/cms/repository/ICmsRepository";
import {
  CmsLockConflictError,
  CmsLockRepository,
  CmsLockRequiredError,
  cmsRouteSeoLockKey,
} from "@/lib/cms/repository/CmsLockRepository";

export async function PUT(req: Request) {
  const writeGuard = guardCmsContentMutation(req);
  if (writeGuard) return writeGuard;

  const auth = await requireCmsPermission(req, "content:draft", "preview");
  if (auth instanceof NextResponse) return auth;

  const { searchParams } = new URL(req.url);
  const pathnameRaw = searchParams.get("pathname")?.trim() ?? "";
  if (!pathnameRaw) {
    return NextResponse.json({ error: "Missing pathname" }, { status: 400 });
  }
  const pathname = normalizeMarketingPathname(pathnameRaw);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const payload =
    typeof body === "object" && body !== null
      ? (body as Record<string, unknown>)
      : {};

  const parsed = routeSeoPayloadSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const liveEnv = cmsEnvironmentKeyFromRequest(req);
    const previewEnv = cmsPreviewEnvironmentKey(liveEnv);
    await new CmsLockRepository().assertOwned({
      envKey: liveEnv,
      resourceKey: cmsRouteSeoLockKey(pathname),
      session: auth,
    });
    const expectedRevisionRaw = req.headers.get("x-cms-base-revision");
    const expectedRevision =
      expectedRevisionRaw != null && expectedRevisionRaw.trim() !== ""
        ? Number(expectedRevisionRaw)
        : undefined;

    // Write draft SEO to the preview namespace - preview reads bypass the
    // cache, so no revalidation is needed here.
    const repo = new SupabaseCmsRepository();
    await repo.saveRouteSeo({
      pathname,
      data: {
        ...(parsed.data as Record<string, unknown>),
        draftOwnerId: auth.userId,
        draftOwnerEmail: auth.email,
      },
      editorEmail: auth.email,
      envKey: previewEnv,
      expectedRevision: Number.isFinite(expectedRevision)
        ? expectedRevision
        : undefined,
    });
    const cmsPage = cmsPageFromRoutePath(pathname);
    const seoPayload = seoPayloadFromCmsMeta(
      parsed.data as Record<string, unknown>,
    );
    if (cmsPage && seoPayload) {
      await repo.savePage({
        page: cmsPage.page,
        locale: cmsPage.locale,
        data: {
          ...seoPayload,
          draftOwnerId: auth.userId,
          draftOwnerEmail: auth.email,
        },
        editorEmail: auth.email,
        envKey: previewEnv,
      });
    }

    invalidateAllRouteSeoBulkCache(liveEnv);

    const res = NextResponse.json({ ok: true });
    res.cookies.set(CMS_PREVIEW_COOKIE, "1", {
      httpOnly: true,
      sameSite: "lax",
      secure: cmsPreviewCookieSecure(req),
      path: "/",
      maxAge: 60 * 60 * 6,
    });
    return res;
  } catch (e) {
    if (e instanceof CmsRevisionConflictError) {
      return NextResponse.json({ error: e.message }, { status: 409 });
    }
    if (e instanceof CmsLockConflictError) {
      return NextResponse.json(
        {
          error: e.message,
          lock: {
            ownerEmail: e.lock.ownerEmail,
            expiresAt: e.lock.expiresAt,
          },
        },
        { status: 423 },
      );
    }
    if (e instanceof CmsLockRequiredError) {
      return NextResponse.json({ error: e.message }, { status: 423 });
    }
    const msg = e instanceof Error ? e.message : "Preview save failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
