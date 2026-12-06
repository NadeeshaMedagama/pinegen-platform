import { NextResponse } from "next/server";
import {
  guardCmsContentMutation,
  requireCmsPermission,
  requireCmsSession,
} from "@/lib/cms/cms-api-guard";
import { logCmsAudit } from "@/lib/cms/cms-audit-log";
import { getCmsClientIp } from "@/lib/cms/cms-rate-limit";
import { SupabaseCmsRepository } from "@/lib/cms/repository/SupabaseCmsRepository";
import { getCmsCacheService } from "@/lib/cms/cache/cms-cache";
import { invalidateAllRouteSeoBulkCache } from "@/lib/cms/all-route-seo-bulk";
import {
  cmsRowToHistoryPayload,
  summarizeCmsDiff,
} from "@/lib/cms/history-store";
import { CmsRevisionConflictError } from "@/lib/cms/repository/ICmsRepository";
import {
  CmsLockConflictError,
  CmsLockRequiredError,
  CmsLockRepository,
  cmsPageLockKey,
} from "@/lib/cms/repository/CmsLockRepository";
import {
  cmsEnvironmentKeyFromRequest,
  cmsPreviewEnvironmentKey,
} from "@/lib/cms/environment";
import {
  CMS_PUBLISH_CONFIRM_HEADER,
  CMS_PUBLISH_CONFIRM_VALUE,
} from "@/lib/cms/publish-constants";
import { isCmsPageAvailableForLocale } from "@/lib/cms/region-page-config";
import {
  isEditableCmsPage,
  parseCmsPagePayload,
} from "@/lib/cms/parse-cms-payload";
import { selectFreshCmsDraft } from "@/lib/cms/draft-recency";
import {
  cmsRoutePathForPage,
  seoPayloadFromCmsMeta,
} from "@/lib/cms/cms-page-route-path";
import type { CmsPageKey } from "@/lib/cms/types";

export async function GET(req: Request) {
  const auth = await requireCmsSession(req, "read");
  if (auth instanceof NextResponse) return auth;

  const { searchParams } = new URL(req.url);
  const page = searchParams.get("page");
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

  const envKey = cmsEnvironmentKeyFromRequest(req);
  const previewEnv = cmsPreviewEnvironmentKey(envKey);
  const repo = new SupabaseCmsRepository();

  const [published, draft] = await Promise.all([
    repo.findPage(page, locale, envKey),
    repo.findPage(page, locale, previewEnv),
  ]);

  const freshDraft = selectFreshCmsDraft(published, draft);
  const draftOwnerId = freshDraft?.draftOwnerId;
  const draftForCurrentUser =
    typeof draftOwnerId === "string" && draftOwnerId.trim()
      ? draftOwnerId === auth.userId
        ? freshDraft
        : null
      : freshDraft;

  return NextResponse.json(
    {
      data: published ?? {},
      draft: draftForCurrentUser,
      revision:
        typeof published?.revision === "number" ? published.revision : 0,
    },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    },
  );
}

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
          "Live publish refused: missing CMS publish confirmation. Use the Publish button in the dashboard - preview and drafts never write live content.",
      },
      { status: 403 },
    );
  }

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

  const repo = new SupabaseCmsRepository();
  const cache = getCmsCacheService();

  try {
    const beforeRaw = await repo.findPage(page, locale, envKey);
    await new CmsLockRepository().assertOwned({
      envKey,
      resourceKey: cmsPageLockKey(page, locale),
      session: auth,
    });

    const expectedRevisionRaw = req.headers.get("x-cms-base-revision");
    const expectedRevision =
      expectedRevisionRaw != null && expectedRevisionRaw.trim() !== ""
        ? Number(expectedRevisionRaw)
        : undefined;

    const nextRevision = await repo.savePage({
      page,
      locale,
      data: parsed.data as Record<string, unknown>,
      editorEmail: auth.email,
      envKey,
      expectedRevision: Number.isFinite(expectedRevision)
        ? expectedRevision
        : undefined,
    });
    const seoPayload = seoPayloadFromCmsMeta(
      parsed.data as Record<string, unknown>,
    );
    const routePath = cmsRoutePathForPage(page, locale);
    if (seoPayload) {
      await repo.saveRouteSeo({
        pathname: routePath,
        data: seoPayload,
        editorEmail: auth.email,
        envKey,
      });
    }

    const afterRaw = await repo.findPage(page, locale, envKey);

    if (afterRaw) {
      const afterPayload = cmsRowToHistoryPayload(afterRaw);
      const summary = !beforeRaw
        ? "First version saved to the editor database."
        : summarizeCmsDiff(cmsRowToHistoryPayload(beforeRaw), afterPayload);

      await repo.appendPageHistory({
        page,
        locale,
        envKey,
        snapshot: afterPayload,
        updatedBy: auth.email,
        summary,
      });
    }

    cache.revalidateCmsPage(page, locale, envKey);
    if (seoPayload) {
      cache.revalidateRouteSeo(routePath, envKey);
      invalidateAllRouteSeoBulkCache(envKey);
    }

    logCmsAudit("cms.content.publish", {
      page,
      locale,
      envKey,
      publishedBy: auth.email,
      ip: getCmsClientIp(req),
    });

    try {
      const appUrl = process.env.APP_URL || "http://localhost:3000";
      const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
      if (secret) {
        fetch(`${appUrl}/api/webhooks/cms-revalidate`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${secret}`,
          },
          body: JSON.stringify({
            page,
            locale,
            envKey,
            routePath: seoPayload ? routePath : undefined,
          }),
        }).catch((err) => {
          console.error("[CMS Publish] Failed to call frontend webhook:", err);
        });
      } else {
        console.warn("[CMS Publish] SUPABASE_SERVICE_ROLE_KEY not found. Cannot call frontend webhook.");
      }
    } catch (err) {
      console.error("[CMS Publish] Error calling frontend webhook:", err);
    }

    return NextResponse.json({ ok: true, revision: nextRevision });
  } catch (e) {
    if (e instanceof CmsLockConflictError) {
      return NextResponse.json({ error: e.message }, { status: 423 });
    }
    if (e instanceof CmsLockRequiredError) {
      return NextResponse.json({ error: e.message }, { status: 428 });
    }
    if (e instanceof CmsRevisionConflictError) {
      return NextResponse.json({ error: e.message }, { status: 409 });
    }
    const msg = e instanceof Error ? e.message : "Save failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
