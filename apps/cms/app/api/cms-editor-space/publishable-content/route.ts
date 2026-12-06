import { NextResponse } from "next/server";
import { requireCmsPermission } from "@/lib/cms/cms-api-guard";
import {
  CMS_LOCALE_LABELS,
  ACTIVE_GEO_CMS_LOCALES,
} from "@/lib/cms/cms-locales";
import {
  CMS_PAGE_LABELS,
  cmsPagesForLocale,
} from "@/lib/cms/region-page-config";
import { SupabaseCmsRepository } from "@/lib/cms/repository/SupabaseCmsRepository";
import {
  cmsEnvironmentKeyFromRequest,
  cmsPreviewEnvironmentKey,
  sanitizeCmsEnvironmentKey,
} from "@/lib/cms/environment";
import { selectFreshCmsDraft } from "@/lib/cms/draft-recency";
import { cmsRowToHistoryPayload } from "@/lib/cms/history-store";
import { cmsFieldFriendlyName } from "@/lib/cms/cms-field-labels";
import { diffCmsPayload, hasCmsPayloadChanges } from "@/lib/cms/payload-diff";
import { cmsRoutePathForPage } from "@/lib/cms/cms-page-route-path";
import type { CmsPageKey } from "@/lib/cms/types";

function cmsReviewRowKey(
  envKey: string,
  locale: string,
  page: CmsPageKey,
): string {
  return `${sanitizeCmsEnvironmentKey(envKey)}:${locale.trim().toLowerCase() || "en"}:${page}`;
}

function rowUpdatedAtMs(row: Record<string, unknown> | null): number | null {
  if (!row) return null;
  if (typeof row.updatedAtMs === "number" && Number.isFinite(row.updatedAtMs)) {
    return row.updatedAtMs;
  }
  if (typeof row.updatedAt === "string") {
    const parsed = Date.parse(row.updatedAt);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export async function GET(req: Request) {
  const auth = await requireCmsPermission(req, "content:publish", "read");
  if (auth instanceof NextResponse) return auth;

  const envKey = cmsEnvironmentKeyFromRequest(req);
  const previewEnv = cmsPreviewEnvironmentKey(envKey);
  const repo = new SupabaseCmsRepository();
  const pageKeys = Array.from(
    new Set(
      ACTIVE_GEO_CMS_LOCALES.flatMap((locale) => cmsPagesForLocale(locale)),
    ),
  );
  const rows = await repo.listPages({
    pages: pageKeys,
    locales: ACTIVE_GEO_CMS_LOCALES,
    envKeys: [envKey, previewEnv],
  });
  const rowsByKey = new Map(
    rows.map((row) => [
      cmsReviewRowKey(row.envKey, row.locale, row.page),
      row.data,
    ]),
  );

  const items = ACTIVE_GEO_CMS_LOCALES.flatMap((locale) =>
    cmsPagesForLocale(locale).map((page) => {
      const published =
        rowsByKey.get(cmsReviewRowKey(envKey, locale, page)) ?? null;
      const draft =
        rowsByKey.get(cmsReviewRowKey(previewEnv, locale, page)) ?? null;
      const publishedValues = cmsRowToHistoryPayload(published);
      const freshDraft = selectFreshCmsDraft(published, draft);
      const draftValues = freshDraft
        ? { ...publishedValues, ...cmsRowToHistoryPayload(freshDraft) }
        : null;
      const changes = draftValues
        ? diffCmsPayload(publishedValues, draftValues)
        : {};
      const changedSections = Object.keys(changes)
        .sort((a, b) =>
          cmsFieldFriendlyName(a).localeCompare(cmsFieldFriendlyName(b)),
        )
        .map((key) => ({ key, label: cmsFieldFriendlyName(key) }));
      const draftUpdatedAtMs = rowUpdatedAtMs(draft);
      const publishedUpdatedAtMs = rowUpdatedAtMs(published);
      const staleDraft =
        Boolean(draft) &&
        !freshDraft &&
        draftUpdatedAtMs !== null &&
        publishedUpdatedAtMs !== null &&
        draftUpdatedAtMs <= publishedUpdatedAtMs;

      return {
        id: `page:${locale}:${page}`,
        kind: "page" as const,
        section: "Page content",
        page,
        pageLabel: CMS_PAGE_LABELS[page as CmsPageKey],
        locale,
        countryLabel:
          CMS_LOCALE_LABELS[locale as keyof typeof CMS_LOCALE_LABELS] ?? locale,
        routePath: cmsRoutePathForPage(page, locale),
        status: hasCmsPayloadChanges(changes)
          ? "pending"
          : staleDraft
            ? "stale-draft"
            : "current",
        publishedRevision:
          typeof published?.revision === "number" ? published.revision : 0,
        draftRevision: typeof draft?.revision === "number" ? draft.revision : 0,
        publishedUpdatedAt:
          typeof published?.updatedAt === "string" ? published.updatedAt : null,
        publishedUpdatedBy:
          typeof published?.updatedBy === "string" ? published.updatedBy : null,
        draftUpdatedAt:
          typeof draft?.updatedAt === "string" ? draft.updatedAt : null,
        draftUpdatedBy:
          typeof draft?.updatedBy === "string" ? draft.updatedBy : null,
        draftOwnerEmail:
          typeof draft?.draftOwnerEmail === "string"
            ? draft.draftOwnerEmail
            : null,
        changedSections,
        values: {
          published: publishedValues,
          draft: draftValues,
          changes,
          staleDraft: draft ? cmsRowToHistoryPayload(draft) : null,
        },
      };
    }),
  );

  return NextResponse.json(
    { items },
    { headers: { "Cache-Control": "no-store, max-age=0" } },
  );
}
