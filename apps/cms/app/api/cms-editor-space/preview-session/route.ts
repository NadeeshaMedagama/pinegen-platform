import { NextResponse } from "next/server";
import {
  guardCmsContentMutation,
  requireCmsPermission,
} from "@/lib/cms/cms-api-guard";
import { logCmsAudit } from "@/lib/cms/cms-audit-log";
import { getCmsClientIp } from "@/lib/cms/cms-rate-limit";
import { SupabaseCmsRepository } from "@/lib/cms/repository/SupabaseCmsRepository";
import {
  CMS_PREVIEW_COOKIE,
  cmsEnvironmentKeyFromRequest,
  cmsPreviewEnvironmentKey,
} from "@/lib/cms/environment";
import { cmsPreviewCookieSecure } from "@/lib/cms/preview-cookie";
import { isCmsPageAvailableForLocale } from "@/lib/cms/region-page-config";
import {
  isEditableCmsPage,
  parseCmsPagePayload,
} from "@/lib/cms/parse-cms-payload";
import {
  cmsRoutePathForPage,
  seoPayloadFromCmsMeta,
} from "@/lib/cms/cms-page-route-path";
import type { CmsPageKey } from "@/lib/cms/types";
import {
  CmsLockConflictError,
  CmsLockRequiredError,
  CmsLockRepository,
  cmsPageLockKey,
} from "@/lib/cms/repository/CmsLockRepository";

export async function PUT(req: Request) {
  const writeGuard = guardCmsContentMutation(req);
  if (writeGuard) return writeGuard;

  const auth = await requireCmsPermission(req, "content:draft", "preview");
  if (auth instanceof NextResponse) return auth;

  const { searchParams } = new URL(req.url);
  const page = searchParams.get("page") as CmsPageKey | null;
  const locale = (searchParams.get("locale") || "en").trim().toLowerCase();

  if (!isEditableCmsPage(page)) {
    return NextResponse.json({ error: "Invalid page" }, { status: 400 });
  }
  if (!isCmsPageAvailableForLocale(page, locale)) {
    return NextResponse.json(
      { error: "Page not available for this locale" },
      { status: 400 },
    );
  }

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

  const parsed = parseCmsPagePayload(page, payload);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const liveEnv = cmsEnvironmentKeyFromRequest(req);
    const previewEnv = cmsPreviewEnvironmentKey(liveEnv);

    const repo = new SupabaseCmsRepository();
    await new CmsLockRepository().assertOwned({
      envKey: liveEnv,
      resourceKey: cmsPageLockKey(page, locale),
      session: auth,
    });
    await repo.savePage({
      page,
      locale,
      data: {
        ...(parsed.data as Record<string, unknown>),
        draftOwnerId: auth.userId,
        draftOwnerEmail: auth.email,
      },
      editorEmail: auth.email,
      envKey: previewEnv,
    });
    const seoPayload = seoPayloadFromCmsMeta(
      parsed.data as Record<string, unknown>,
    );
    if (seoPayload) {
      await repo.saveRouteSeo({
        pathname: cmsRoutePathForPage(page, locale),
        data: seoPayload,
        editorEmail: auth.email,
        envKey: previewEnv,
      });
    }

    const saved = await repo.findPage(page, locale, previewEnv);
    if (!saved) {
      return NextResponse.json(
        { error: "Draft save could not be verified in the database." },
        { status: 500 },
      );
    }

    const savedAtMs =
      typeof saved.updatedAtMs === "number" && Number.isFinite(saved.updatedAtMs)
        ? saved.updatedAtMs
        : Date.now();

    logCmsAudit("cms.draft.save", {
      page,
      locale,
      envKey: previewEnv,
      savedBy: auth.email,
      savedAtMs,
      ip: getCmsClientIp(req),
    });

    const res = NextResponse.json({ ok: true, savedAtMs });
    res.cookies.set(CMS_PREVIEW_COOKIE, "1", {
      httpOnly: true,
      sameSite: "lax",
      secure: cmsPreviewCookieSecure(req),
      path: "/",
      maxAge: 60 * 60 * 6,
    });
    return res;
  } catch (e) {
    if (e instanceof CmsLockConflictError) {
      return NextResponse.json({ error: e.message }, { status: 423 });
    }
    if (e instanceof CmsLockRequiredError) {
      return NextResponse.json({ error: e.message }, { status: 428 });
    }
    const msg = e instanceof Error ? e.message : "Preview save failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
