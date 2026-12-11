"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CMS_PUBLISH_CONFIRM_HEADER,
  CMS_PUBLISH_CONFIRM_VALUE,
} from "@/lib/cms/publish-constants";
import {
  SEO_ROUTE_CATEGORY_LABEL,
  SEO_ROUTE_CATEGORY_ORDER,
  type SeoRouteCategoryId,
  seoRouteCategory,
} from "@/lib/cms/seo-route-categories";
import { cmsSeoRouteBelongsToLocale } from "@/lib/cms/region-page-config";
import { CMS_LOCALE_LABELS } from "@/lib/cms/cms-locales";
import { diffCmsPayload, hasCmsPayloadChanges } from "@/lib/cms/payload-diff";
import {
  cmsBtnPrimary,
  cmsBtnSecondary,
  cmsCardClass,
  cmsCategoryCountActiveClass,
  cmsCategoryCountInactiveClass,
  cmsCodeInlineClass,
  cmsDividerClass,
  cmsHeadingLg,
  cmsInputChangedClass,
  cmsModalClass,
  cmsPillSelectClass,
  cmsSeoInputClass,
  cmsSeoLabelClass,
  cmsStatusBoxClass,
  cmsTableHeadClass,
  cmsTableHeadStickyClass,
  cmsTablePathCellClass,
  cmsTableRowBorderClass,
  cmsTextMuted,
  cmsTextMutedXs,
  cmsTextPrimary,
} from "./cms-ui-classes";

type RowState = {
  metaTitle: string;
  metaDescription: string;
};

function buildSeoPayload(block: RowState): Record<string, unknown> {
  return {
    metaTitle: block.metaTitle.trim(),
    metaDescription: block.metaDescription.trim(),
  };
}

export default function CmsEditorSeoTab({
  environmentLabel,
  locale,
  readOnly = false,
  canPublish = false,
}: {
  environmentLabel: string;
  locale: string;
  readOnly?: boolean;
  canPublish?: boolean;
}) {
  const [routes, setRoutes] = useState<Record<string, RowState>>({});
  const [baselineRoutes, setBaselineRoutes] = useState<Record<string, RowState>>(
    {},
  );
  const [baselineRevisions, setBaselineRevisions] = useState<Record<string, number>>(
    {},
  );
  const [draftRevisions, setDraftRevisions] = useState<Record<string, number>>(
    {},
  );
  const [allPathOrder, setAllPathOrder] = useState<string[]>([]);
  const [activeCategory, setActiveCategory] =
    useState<SeoRouteCategoryId>("home");
  const [filter, setFilter] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [statusTone, setStatusTone] = useState<"info" | "ok" | "err">("info");
  const [draftBusy, setDraftBusy] = useState(false);
  const [publishBusy, setPublishBusy] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);

  const inputClass = cmsSeoInputClass;
  const labelClass = cmsSeoLabelClass;

  const loadAll = useCallback(async () => {
    setBusy(true);
    setStatus(null);
    try {
      const bulkRes = await fetch("/api/cms-editor-space/all-route-seo");
      if (!bulkRes.ok) {
        throw new Error("load failed");
      }
      const bulkJson = (await bulkRes.json()) as {
        routes: Record<
          string,
          { metaTitle?: string; metaDescription?: string }
        >;
        publishedRoutes?: Record<
          string,
          { metaTitle?: string; metaDescription?: string }
        >;
        publishedRevisions?: Record<string, number>;
        draftRevisions?: Record<string, number>;
      };
      const bulk = bulkJson.routes;
      const published = bulkJson.publishedRoutes ?? bulk;
      const publishedRevisions = bulkJson.publishedRevisions ?? {};
      const nextDraftRevisions = bulkJson.draftRevisions ?? {};
      const paths = Object.keys(bulk).sort((a, b) => {
        if (a === "/") return -1;
        if (b === "/") return 1;
        return a.localeCompare(b);
      });
      const next: Record<string, RowState> = {};
      const baseline: Record<string, RowState> = {};
      for (const p of paths) {
        const row = bulk[p];
        const publishedRow = published[p];
        next[p] = {
          metaTitle: row?.metaTitle ?? "",
          metaDescription: row?.metaDescription ?? "",
        };
        baseline[p] = {
          metaTitle: publishedRow?.metaTitle ?? "",
          metaDescription: publishedRow?.metaDescription ?? "",
        };
      }
      setRoutes(next);
      setBaselineRoutes(baseline);
      setBaselineRevisions(publishedRevisions);
      setDraftRevisions(nextDraftRevisions);
      setAllPathOrder(paths);
      setStatus(
        `Loaded ${paths.length} marketing routes for this environment (${environmentLabel}). Showing routes for ${CMS_LOCALE_LABELS[locale as keyof typeof CMS_LOCALE_LABELS] ?? locale} only.`,
      );
      setStatusTone("ok");
    } catch {
      setStatus("Could not load SEO data. Try signing in again or Reload.");
      setStatusTone("err");
    } finally {
      setBusy(false);
    }
  }, [environmentLabel, locale]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const pathOrder = useMemo(
    () => allPathOrder.filter((p) => cmsSeoRouteBelongsToLocale(p, locale)),
    [allPathOrder, locale],
  );

  useEffect(() => {
    const firstCat =
      SEO_ROUTE_CATEGORY_ORDER.find((c) =>
        pathOrder.some((p) => seoRouteCategory(p) === c),
      ) ?? "home";
    setActiveCategory(firstCat);
    setFilter("");
  }, [locale, pathOrder]);

  const pathsInCategory = useMemo(
    () => pathOrder.filter((p) => seoRouteCategory(p) === activeCategory),
    [pathOrder, activeCategory],
  );

  const filteredPaths = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return pathsInCategory;
    return pathsInCategory.filter((p) => p.toLowerCase().includes(q));
  }, [filter, pathsInCategory]);

  const categoryCounts = useMemo(() => {
    const m = new Map<SeoRouteCategoryId, number>();
    for (const id of SEO_ROUTE_CATEGORY_ORDER) m.set(id, 0);
    for (const p of pathOrder) {
      const c = seoRouteCategory(p);
      m.set(c, (m.get(c) ?? 0) + 1);
    }
    return m;
  }, [pathOrder]);

  const changedRouteCount = useMemo(() => {
    return pathOrder.filter((path) =>
      hasCmsPayloadChanges(
        diffCmsPayload(
          buildSeoPayload(
            baselineRoutes[path] ?? { metaTitle: "", metaDescription: "" },
          ),
          buildSeoPayload(routes[path] ?? { metaTitle: "", metaDescription: "" }),
        ),
      ),
    ).length;
  }, [baselineRoutes, pathOrder, routes]);

  function seoInputClass(path: string, key: keyof RowState): string {
    const base = baselineRoutes[path]?.[key] ?? "";
    const current = routes[path]?.[key] ?? "";
    if (base === current) return inputClass;
    return `${inputClass} ${cmsInputChangedClass}`;
  }

  function patchPath(path: string, patch: Partial<RowState>) {
    if (readOnly) return;
    setRoutes((prev) => {
      const cur = prev[path];
      if (!cur) return prev;
      return { ...prev, [path]: { ...cur, ...patch } };
    });
  }

  async function acquireRouteSeoLock(path: string): Promise<boolean> {
    const res = await fetch("/api/cms-editor-space/locks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        resourceType: "routeSeo",
        page: "route-seo",
        locale,
        pathname: path,
      }),
    });
    return res.ok;
  }

  async function releaseRouteSeoLock(path: string): Promise<void> {
    await fetch("/api/cms-editor-space/locks", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        resourceType: "routeSeo",
        page: "route-seo",
        locale,
        pathname: path,
      }),
    }).catch(() => undefined);
  }

  async function saveAllDrafts() {
    if (readOnly) return;
    setDraftBusy(true);
    setStatus(null);
    try {
      let ok = 0;
      let fail = 0;
      let skipped = 0;
      for (const path of pathOrder) {
        const row = routes[path];
        if (!row) continue;
        const payload = diffCmsPayload(
          buildSeoPayload(baselineRoutes[path] ?? { metaTitle: "", metaDescription: "" }),
          buildSeoPayload(row),
        );
        if (!hasCmsPayloadChanges(payload)) {
          skipped++;
          continue;
        }
        const locked = await acquireRouteSeoLock(path);
        if (!locked) {
          fail++;
          continue;
        }
        try {
          const res = await fetch(
            `/api/cms-editor-space/route-seo/preview-session?pathname=${encodeURIComponent(path)}`,
            {
              method: "PUT",
              headers: {
                "Content-Type": "application/json",
                "x-cms-base-revision": String(draftRevisions[path] ?? 0),
              },
              body: JSON.stringify(payload),
            },
          );
          if (res.ok) ok++;
          else fail++;
        } finally {
          await releaseRouteSeoLock(path);
        }
      }
      setStatus(
        fail
          ? `Draft save finished with ${ok} routes OK and ${fail} errors.`
          : ok
            ? `Saved SEO drafts for ${ok} changed routes (${skipped} unchanged skipped).`
            : "No SEO changes to save.",
      );
      setStatusTone(fail ? "err" : "ok");
    } catch {
      setStatus("Network error while saving SEO drafts.");
      setStatusTone("err");
    } finally {
      setDraftBusy(false);
    }
  }

  async function publishAllSeo() {
    if (readOnly || !canPublish) return;
    setPublishBusy(true);
    setStatus(null);
    try {
      let ok = 0;
      let fail = 0;
      let conflict = 0;
      let skipped = 0;
      for (const path of pathOrder) {
        const row = routes[path];
        if (!row) continue;
        const payload = diffCmsPayload(
          buildSeoPayload(baselineRoutes[path] ?? { metaTitle: "", metaDescription: "" }),
          buildSeoPayload(row),
        );
        if (!hasCmsPayloadChanges(payload)) {
          skipped++;
          continue;
        }
        const locked = await acquireRouteSeoLock(path);
        if (!locked) {
          fail++;
          continue;
        }
        try {
          const res = await fetch(
            `/api/cms-editor-space/route-seo/content?pathname=${encodeURIComponent(path)}`,
            {
              method: "PUT",
              headers: {
                "Content-Type": "application/json",
                [CMS_PUBLISH_CONFIRM_HEADER]: CMS_PUBLISH_CONFIRM_VALUE,
                "x-cms-base-revision": String(baselineRevisions[path] ?? 0),
              },
              body: JSON.stringify(payload),
            },
          );
          if (res.ok) ok++;
          else {
            fail++;
            if (res.status === 409) conflict++;
          }
        } finally {
          await releaseRouteSeoLock(path);
        }
      }
      setPublishOpen(false);
      setStatus(
        conflict
          ? `Publish found ${conflict} stale route${conflict === 1 ? "" : "s"}. Reload SEO data before publishing again. (${ok} OK, ${fail} failed.)`
          : fail
          ? `Publish finished with ${fail} errors (${ok} OK).`
          : ok
            ? `Published route SEO for ${ok} changed paths on ${environmentLabel} (${skipped} unchanged skipped).`
            : "No SEO changes to publish.",
      );
      setStatusTone(fail ? "err" : "ok");
      void loadAll();
    } catch {
      setStatus("Network error while publishing SEO.");
      setStatusTone("err");
      setPublishOpen(false);
    } finally {
      setPublishBusy(false);
    }
  }

  const statusBox = cmsStatusBoxClass(statusTone);

  return (
    <div className="space-y-6">
      <div className={`flex flex-col gap-3 p-5 lg:flex-row lg:items-center lg:justify-between ${cmsCardClass}`}>
        <div>
          <h2 className={cmsHeadingLg}>
            Site-wide meta titles &amp; descriptions
          </h2>
          <p className={`mt-1 max-w-3xl ${cmsTextMuted}`}>
            Meta titles and descriptions for{" "}
            <strong className={cmsTextPrimary}>
              {CMS_LOCALE_LABELS[locale as keyof typeof CMS_LOCALE_LABELS] ??
                locale}
            </strong>{" "}
            routes in the <strong className={cmsTextPrimary}>{environmentLabel}</strong>{" "}
            namespace. Publishing writes to{" "}
            <code className={cmsCodeInlineClass}>
              cms_route_seo
            </code>
            .
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => void loadAll()}
            className={cmsBtnSecondary}
          >
            {busy ? "Loading…" : "Reload from server"}
          </button>
          {!readOnly ? (
            <>
              <button
                type="button"
                disabled={busy || draftBusy || pathOrder.length === 0}
                onClick={() => void saveAllDrafts()}
                className={`${cmsBtnSecondary} font-semibold`}
              >
                {draftBusy ? "Saving drafts…" : "Save SEO drafts"}
              </button>
              {canPublish ? (
                <button
                  type="button"
                  disabled={busy || publishBusy || pathOrder.length === 0}
                  onClick={() => setPublishOpen(true)}
                  className={cmsBtnPrimary}
                >
                  Publish SEO to live site
                </button>
              ) : null}
            </>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <label className={cmsSeoLabelClass}>
          Filter in this category
          <input
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Narrow by path substring…"
            className={`mt-1 block w-full max-w-md sm:w-96 ${cmsSeoInputClass}`}
          />
        </label>
        <p className={cmsTextMutedXs}>
          {filteredPaths.length} of {pathsInCategory.length} in{" "}
          <span className={`font-medium ${cmsTextPrimary}`}>
            {SEO_ROUTE_CATEGORY_LABEL[activeCategory]}
          </span>{" "}
          · {pathOrder.length} routes total · {changedRouteCount} with saved or
          unsaved draft changes
        </p>
      </div>

      {status ? (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${statusBox}`}
          aria-live="polite"
        >
          {status}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,220px)_minmax(0,1fr)]">
        <nav
          className="flex flex-row gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0"
          aria-label="SEO page groups"
        >
          {SEO_ROUTE_CATEGORY_ORDER.map((id) => {
            const count = categoryCounts.get(id) ?? 0;
            if (count === 0) return null;
            const active = activeCategory === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveCategory(id);
                  setFilter("");
                }}
                className={`flex shrink-0 items-center justify-between gap-2 rounded-md border px-3 py-2.5 text-left text-sm font-medium transition-colors lg:w-full ${
                  active ? cmsPillSelectClass(true) : cmsPillSelectClass(false)
                }`}
              >
                <span className="min-w-0 leading-snug">
                  {SEO_ROUTE_CATEGORY_LABEL[id]}
                </span>
                <span
                  className={
                    active
                      ? cmsCategoryCountActiveClass
                      : cmsCategoryCountInactiveClass
                  }
                >
                  {count}
                </span>
              </button>
            );
          })}
        </nav>

        <div className={`min-w-0 max-h-[min(72vh,900px)] overflow-auto ${cmsCardClass}`}>
          <table className="min-w-[720px] w-full border-collapse text-left text-sm">
            <thead className={cmsTableHeadClass}>
              <tr>
                <th className={`px-3 py-2 font-semibold ${cmsTableHeadStickyClass}`}>
                  Path
                </th>
                <th className="min-w-[160px] px-3 py-2 font-semibold">
                  Meta title
                </th>
                <th className="min-w-[220px] px-3 py-2 font-semibold">
                  Meta description
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredPaths.length === 0 ? (
                <tr>
                  <td
                    colSpan={3}
                    className={`px-4 py-10 text-center ${cmsTextMuted}`}
                  >
                    No routes match your filter in this category.
                  </td>
                </tr>
              ) : (
                filteredPaths.map((path) => {
                  const row = routes[path];
                  if (!row) return null;
                  return (
                    <tr
                      key={path}
                      className={cmsTableRowBorderClass}
                    >
                      <td className={cmsTablePathCellClass}>
                        {path}
                      </td>
                      <td className="px-3 py-2">
                        <label className={labelClass}>Title</label>
                        <input
                          className={seoInputClass(path, "metaTitle")}
                          value={row.metaTitle}
                          disabled={readOnly}
                          onChange={(e) =>
                            patchPath(path, { metaTitle: e.target.value })
                          }
                        />
                      </td>
                      <td className="px-3 py-2">
                        <label className={labelClass}>Description</label>
                        <textarea
                          className={`${seoInputClass(path, "metaDescription")} min-h-[52px] resize-y`}
                          value={row.metaDescription}
                          disabled={readOnly}
                          onChange={(e) =>
                            patchPath(path, { metaDescription: e.target.value })
                          }
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {publishOpen ? (
        <div className="fixed inset-0 z-[200] flex items-end justify-center bg-black/40 p-4 sm:items-center">
          <div
            className={`w-full max-w-lg ${cmsModalClass}`}
            role="dialog"
            aria-labelledby="seo-publish-all-title"
          >
            <h2
              id="seo-publish-all-title"
              className={cmsHeadingLg}
            >
              Publish SEO for the entire route list?
            </h2>
            <p className={`mt-2 ${cmsTextMuted}`}>
              This writes meta title and description for{" "}
              <strong>{pathOrder.length}</strong> URLs on{" "}
              <strong>{environmentLabel}</strong>. Other CMS collections are
              unchanged.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                className={`${cmsBtnSecondary} px-4 py-2`}
                onClick={() => setPublishOpen(false)}
                disabled={publishBusy}
              >
                Cancel
              </button>
              <button
                type="button"
                className={cmsBtnPrimary}
                onClick={() => void publishAllSeo()}
                disabled={publishBusy}
              >
                {publishBusy ? "Publishing…" : "Yes, publish all"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
