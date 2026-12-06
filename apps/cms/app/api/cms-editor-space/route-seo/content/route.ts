import { NextResponse } from "next/server";
import { invalidateAllRouteSeoBulkCache } from "@/lib/cms/all-route-seo-bulk";
import {
  guardCmsContentMutation,
  requireCmsPermission,
} from "@/lib/cms/cms-api-guard";
import { SupabaseCmsRepository } from "@/lib/cms/repository/SupabaseCmsRepository";
import { getCmsCacheService } from "@/lib/cms/cache/cms-cache";
import { normalizeMarketingPathname } from "@/lib/cms/route-seo-storage";
import { routeSeoPayloadSchema } from "@/lib/cms/schemas";
import { cmsEnvironmentKeyFromRequest } from "@/lib/cms/environment";
import {
  cmsPageFromRoutePath,
  seoPayloadFromCmsMeta,
} from "@/lib/cms/cms-page-route-path";
import {
  CMS_PUBLISH_CONFIRM_HEADER,
  CMS_PUBLISH_CONFIRM_VALUE,
} from "@/lib/cms/publish-constants";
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

  const envKey = cmsEnvironmentKeyFromRequest(req);
  const auth = await requireCmsPermission(req, "content:publish", "publish");
  if (auth instanceof NextResponse) return auth;

  const publishConfirm = req.headers.get(CMS_PUBLISH_CONFIRM_HEADER)?.trim();
  if (publishConfirm !== CMS_PUBLISH_CONFIRM_VALUE) {
    return NextResponse.json(
      {
        error:
          "Live publish refused: missing CMS publish confirmation. Use Publish in the dashboard.",
      },
      { status: 403 },
    );
  }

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
    const repo = new SupabaseCmsRepository();
    await new CmsLockRepository().assertOwned({
      envKey,
      resourceKey: cmsRouteSeoLockKey(pathname),
      session: auth,
    });

    const expectedRevisionRaw = req.headers.get("x-cms-base-revision");
    const expectedRevision =
      expectedRevisionRaw != null && expectedRevisionRaw.trim() !== ""
        ? Number(expectedRevisionRaw)
        : undefined;
    await repo.saveRouteSeo({
      pathname,
      data: parsed.data as Record<string, unknown>,
      editorEmail: auth.email,
      envKey,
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
        data: seoPayload,
        editorEmail: auth.email,
        envKey,
      });
      getCmsCacheService().revalidateCmsPage(
        cmsPage.page,
        cmsPage.locale,
        envKey,
      );
    }

    // Purge the cached SEO entry for this path immediately.
    getCmsCacheService().revalidateRouteSeo(pathname, envKey);
    invalidateAllRouteSeoBulkCache(envKey);

    return NextResponse.json({ ok: true });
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
    const msg = e instanceof Error ? e.message : "Save failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
