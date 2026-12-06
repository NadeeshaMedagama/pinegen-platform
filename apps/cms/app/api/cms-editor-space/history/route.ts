import { NextResponse } from "next/server";
import { z } from "zod";
import {
  guardCmsContentMutation,
  requireCmsEditor,
  requireCmsPermission,
} from "@/lib/cms/cms-api-guard";
import { logCmsAudit } from "@/lib/cms/cms-audit-log";
import { getCmsClientIp } from "@/lib/cms/cms-rate-limit";
import { cmsEnvironmentKeyFromRequest } from "@/lib/cms/environment";
import {
  CmsHistoryNotFoundError,
  CmsHistoryProtectedError,
} from "@/lib/cms/history-retention";
import { isEditableCmsPage } from "@/lib/cms/parse-cms-payload";
import { isCmsPageAvailableForLocale } from "@/lib/cms/region-page-config";
import { SupabaseCmsRepository } from "@/lib/cms/repository/SupabaseCmsRepository";
import { verifyCmsSensitivePassword } from "@/lib/cms/verify-editor-password";
import type { CmsPageKey } from "@/lib/cms/types";

const deleteHistoryBodySchema = z
  .object({
    historyId: z.string().trim().min(1).max(128),
    password: z.string().min(1).max(512),
  })
  .strict();

export async function GET(req: Request) {
  const auth = await requireCmsEditor(req, "read");
  if (auth instanceof NextResponse) return auth;

  const envKey = cmsEnvironmentKeyFromRequest(req);
  const { searchParams } = new URL(req.url);
  const page = searchParams.get("page");
  const locale = (searchParams.get("locale") || "en").trim().toLowerCase();
  const limit = Math.min(
    50,
    Math.max(1, Number(searchParams.get("limit") || "20") || 20),
  );

  if (!isEditableCmsPage(page)) {
    return NextResponse.json({ error: "Invalid page" }, { status: 400 });
  }
  if (!isCmsPageAvailableForLocale(page, locale)) {
    return NextResponse.json(
      { error: "Page not available for this locale" },
      { status: 400 },
    );
  }

  try {
    const repo = new SupabaseCmsRepository();
    const items = await repo.listPageHistory(page, locale, limit, envKey);
    return NextResponse.json({ items });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "History load failed";
    return NextResponse.json({ error: msg, items: [] }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const writeGuard = guardCmsContentMutation(req);
  if (writeGuard) return writeGuard;

  const auth = await requireCmsPermission(req, "history:delete", "publish");
  if (auth instanceof NextResponse) return auth;
  if (auth.role !== "admin") {
    return NextResponse.json(
      { error: "Only CMS admins can delete publish history." },
      { status: 403 },
    );
  }

  const envKey = cmsEnvironmentKeyFromRequest(req);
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

  const parsed = deleteHistoryBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  if (!(await verifyCmsSensitivePassword(auth, parsed.data.password))) {
    return NextResponse.json({ error: "Invalid password" }, { status: 401 });
  }

  try {
    const repo = new SupabaseCmsRepository();
    await repo.deletePageHistoryEntry({
      id: parsed.data.historyId,
      page,
      locale,
      envKey,
    });

    logCmsAudit("cms.history.delete", {
      historyId: parsed.data.historyId,
      page,
      locale,
      envKey,
      deletedBy: auth.email,
      ip: getCmsClientIp(req),
    });

    const items = await repo.listPageHistory(page, locale, 50, envKey);
    return NextResponse.json({ ok: true, items });
  } catch (e) {
    if (e instanceof CmsHistoryProtectedError) {
      return NextResponse.json({ error: e.message }, { status: 403 });
    }
    if (e instanceof CmsHistoryNotFoundError) {
      return NextResponse.json({ error: e.message }, { status: 404 });
    }
    const msg = e instanceof Error ? e.message : "History delete failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
