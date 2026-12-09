"use client";

import { useEffect, useState } from "react";
import { ChevronDown, GripVertical, ImagePlus, Plus, X } from "lucide-react";
import type {
  ManualBlockRow,
  ManualDraft,
  ManualPageRow,
} from "./cmsPageDrafts";
import { emptyManualPage } from "./cmsPageDrafts";
import { CmsCollapsibleSection } from "./CmsCollapsibleSection";
import {
  MANUAL_BLOCK_TYPE_OPTIONS,
  blockPreviewLabel,
  blockTypeLabel,
  createManualBlock,
  insertBlockAt,
  newManualPageDraft,
  newNavGroupRow,
  pageHasSaveableBlocks,
  reorderList,
  syncBlockOrders,
  syncPageOrders,
  type ManualBlockType,
} from "./manualCmsEditorUtils";

type FormProps = {
  draft: ManualDraft;
  setDraft: React.Dispatch<React.SetStateAction<ManualDraft>>;
  inputClass: string;
  labelClass: string;
};

function MetaFields({
  metaTitle,
  metaDescription,
  onMetaTitle,
  onMetaDescription,
  inputClass,
  labelClass,
}: {
  metaTitle: string;
  metaDescription: string;
  onMetaTitle: (v: string) => void;
  onMetaDescription: (v: string) => void;
  inputClass: string;
  labelClass: string;
}) {
  return (
    <CmsCollapsibleSection title="Google search snippet" defaultOpen>
      <label className={labelClass}>Page title</label>
      <input
        className={inputClass}
        value={metaTitle}
        onChange={(e) => onMetaTitle(e.target.value)}
      />
      <label className={`${labelClass} mt-3`}>Short description</label>
      <textarea
        className={`${inputClass} min-h-[80px]`}
        value={metaDescription}
        onChange={(e) => onMetaDescription(e.target.value)}
      />
    </CmsCollapsibleSection>
  );
}

function CmsEditorModal({
  open,
  title,
  onClose,
  children,
  footer,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]"
        aria-label="Close modal"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cms-manual-modal-title"
        className="relative z-10 flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h3
            id="cms-manual-modal-title"
            className="text-lg font-semibold text-slate-900"
          >
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer ? (
          <div className="border-t border-slate-100 bg-slate-50 px-5 py-4">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function BlockFields({
  row,
  labelClass,
  inputClass,
  onChange,
}: {
  row: ManualBlockRow;
  labelClass: string;
  inputClass: string;
  onChange: (patch: Partial<ManualBlockRow>) => void;
}) {
  if (row.type === "image") {
    return (
      <div className="space-y-2">
        <label className="block text-sm font-semibold text-slate-800">Image URL</label>
        <input
          className={inputClass}
          value={row.imageUrl}
          onChange={(e) => onChange({ imageUrl: e.target.value })}
          placeholder="https://..."
        />
        <label className="block text-sm font-semibold text-slate-800">Alt text</label>
        <input
          className={inputClass}
          value={row.imageAlt}
          onChange={(e) => onChange({ imageAlt: e.target.value })}
        />
        {row.imageUrl.trim() ? (
          <img
            src={row.imageUrl.trim()}
            alt={row.imageAlt || "Preview"}
            className="mt-2 max-h-40 w-full rounded-lg border border-slate-200 object-contain bg-slate-50"
          />
        ) : null}
      </div>
    );
  }

  if (row.type === "link") {
    return (
      <div className="space-y-2">
        <label className="block text-sm font-semibold text-slate-800">Link label</label>
        <input
          className={inputClass}
          value={row.text}
          onChange={(e) => onChange({ text: e.target.value })}
        />
        <label className="block text-sm font-semibold text-slate-800">URL</label>
        <input
          className={inputClass}
          value={row.href}
          onChange={(e) => onChange({ href: e.target.value })}
        />
      </div>
    );
  }

  if (row.type === "divider") {
    return (
      <p className="text-xs text-slate-500">
        A visual spacer between sections on the live manual page.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="block text-sm font-semibold text-slate-800">
          Block content
        </label>
        <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-800 shadow-sm">
          💡 Hint: **bold** and [links](url) are supported
        </span>
      </div>
      <textarea
        className={`${inputClass} min-h-[100px] font-mono text-xs`}
        value={row.text}
        onChange={(e) => onChange({ text: e.target.value })}
      />
    </div>
  );
}

function DraggableBlockCard({
  row,
  blockIndex,
  labelClass,
  inputClass,
  onChange,
  onRemove,
  onInsertBelow,
  onDragStart,
  onDragOver,
  onDrop,
  isDragging,
  isDropTarget,
}: {
  row: ManualBlockRow;
  blockIndex: number;
  labelClass: string;
  inputClass: string;
  onChange: (patch: Partial<ManualBlockRow>) => void;
  onRemove: () => void;
  onInsertBelow: (type: ManualBlockType) => void;
  onDragStart: () => void;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: () => void;
  isDragging: boolean;
  isDropTarget: boolean;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div
      draggable
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "move";
        onDragStart();
      }}
      onDragOver={onDragOver}
      onDrop={(e) => {
        e.preventDefault();
        onDrop();
      }}
      className={`rounded-lg border bg-white transition-shadow ${
        isDragging
          ? "border-indigo-300 opacity-50"
          : isDropTarget
            ? "border-indigo-400 ring-2 ring-indigo-100"
            : "border-slate-200"
      }`}
    >
      <div className="flex items-center gap-1 px-2 py-2">
        <button
          type="button"
          className="cursor-grab rounded p-1 text-slate-400 hover:bg-slate-50 active:cursor-grabbing"
          aria-label="Drag to reorder"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <GripVertical className="h-4 w-4" />
        </button>
        <button
          type="button"
          className="flex min-w-0 flex-1 items-center gap-2 rounded-md p-1 text-left hover:bg-slate-50"
          onClick={() => setOpen((v) => !v)}
        >
          <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
            {row.type}
          </span>
          <span className="truncate text-xs text-slate-700">
            {blockPreviewLabel(row, blockIndex)}
          </span>
          <ChevronDown
            className={`ml-auto h-4 w-4 shrink-0 text-slate-400 transition-transform ${
              open ? "rotate-180" : ""
            }`}
          />
        </button>
        <button
          type="button"
          className="shrink-0 text-xs text-red-600 hover:underline"
          onClick={onRemove}
        >
          Remove
        </button>
      </div>
      {open ? (
        <div className="space-y-3 border-t border-slate-100 px-3 py-3">
          <label className="block text-sm font-semibold text-slate-800">Block type</label>
          <select
            className={inputClass}
            value={row.type}
            onChange={(e) => onChange({ type: e.target.value })}
          >
            {MANUAL_BLOCK_TYPE_OPTIONS.map((t) => (
              <option key={t} value={t}>
                {blockTypeLabel(t)}
              </option>
            ))}
          </select>
          <BlockFields
            row={row}
            labelClass={labelClass}
            inputClass={inputClass}
            onChange={onChange}
          />
          <div className="flex flex-wrap gap-1 border-t border-slate-100 pt-2">
            <span className="w-full text-[10px] font-medium uppercase tracking-wide text-slate-500">
              Insert below
            </span>
            {MANUAL_BLOCK_TYPE_OPTIONS.map((t) => (
              <button
                key={t}
                type="button"
                className="rounded-md border border-slate-200 px-2 py-1 text-[11px] text-slate-600 hover:border-indigo-300 hover:text-indigo-700"
                onClick={() => onInsertBelow(t)}
              >
                + {blockTypeLabel(t)}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ManualBlocksEditor({
  blocks,
  onChange,
  labelClass,
  inputClass,
}: {
  blocks: ManualBlockRow[];
  onChange: (blocks: ManualBlockRow[]) => void;
  labelClass: string;
  inputClass: string;
}) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);

  const updateBlock = (index: number, patch: Partial<ManualBlockRow>) => {
    const next = [...blocks];
    next[index] = { ...next[index], ...patch };
    onChange(syncBlockOrders(next));
  };

  const removeBlock = (index: number) => {
    onChange(syncBlockOrders(blocks.filter((_, i) => i !== index)));
  };

  const insertBelow = (index: number, type: ManualBlockType) => {
    onChange(insertBlockAt(blocks, index + 1, type));
  };

  const appendBlock = (type: ManualBlockType) => {
    onChange([...blocks, createManualBlock(type, String(blocks.length))]);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {MANUAL_BLOCK_TYPE_OPTIONS.map((t) => (
          <button
            key={t}
            type="button"
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
              t === "image"
                ? "border-violet-200 bg-violet-50 text-violet-700 hover:bg-violet-100"
                : "border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:text-indigo-700"
            }`}
            onClick={() => appendBlock(t)}
          >
            {t === "image" ? <ImagePlus className="h-3.5 w-3.5" /> : null}+{" "}
            {blockTypeLabel(t)}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        {blocks.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-500">
            No content blocks yet. Use the buttons above to add text, headings,
            or images anywhere in this section.
          </p>
        ) : null}
        {blocks.map((block, bi) => (
          <DraggableBlockCard
            key={block._clientId || `${bi}-${block.type}-${block.order}`}
            row={block}
            blockIndex={bi}
            labelClass={labelClass}
            inputClass={inputClass}
            onChange={(patch) => updateBlock(bi, patch)}
            onRemove={() => removeBlock(bi)}
            onInsertBelow={(type) => insertBelow(bi, type)}
            onDragStart={() => setDragIndex(bi)}
            onDragOver={(e) => {
              e.preventDefault();
              setDropIndex(bi);
            }}
            onDrop={() => {
              if (dragIndex !== null && dragIndex !== bi) {
                onChange(syncBlockOrders(reorderList(blocks, dragIndex, bi)));
              }
              setDragIndex(null);
              setDropIndex(null);
            }}
            isDragging={dragIndex === bi}
            isDropTarget={dropIndex === bi && dragIndex !== bi}
          />
        ))}
      </div>
    </div>
  );
}

function ManualPageEditorModal({
  open,
  mode,
  page,
  navGroupOptions,
  labelClass,
  inputClass,
  onClose,
  onSave,
}: {
  open: boolean;
  mode: "create" | "edit";
  page: ManualPageRow;
  navGroupOptions: { id: string; title: string }[];
  labelClass: string;
  inputClass: string;
  onClose: () => void;
  onSave: (page: ManualPageRow) => void;
}) {
  const [local, setLocal] = useState(page);

  const canSave =
    local.slug.trim() &&
    local.sidebarLabel.trim() &&
    local.navGroupId.trim() &&
    pageHasSaveableBlocks(local.blocks);

  return (
    <CmsEditorModal
      open={open}
      title={mode === "create" ? "Add manual section" : "Edit manual section"}
      onClose={onClose}
      footer={
        <div className="flex justify-end gap-2">
          <button
            type="button"
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-700 hover:bg-white"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!canSave}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            onClick={() => onSave(local)}
            title={
              canSave
                ? undefined
                : "Fill slug, sidebar label, nav group, and at least one block with content"
            }
          >
            {mode === "create" ? "Add section" : "Save section"}
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Slug (URL key)</label>
            <input
              className={inputClass}
              value={local.slug}
              onChange={(e) =>
                setLocal((p) => ({ ...p, slug: e.target.value }))
              }
              placeholder="e.g. welcome"
            />
          </div>
          <div>
            <label className={labelClass}>Nav group</label>
            <select
              className={inputClass}
              value={local.navGroupId}
              onChange={(e) =>
                setLocal((p) => ({ ...p, navGroupId: e.target.value }))
              }
            >
              <option value="">Select group</option>
              {navGroupOptions.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title || g.id}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className={labelClass}>Sidebar label</label>
          <input
            className={inputClass}
            value={local.sidebarLabel}
            onChange={(e) =>
              setLocal((p) => ({ ...p, sidebarLabel: e.target.value }))
            }
            placeholder="Label shown in the manual sidebar"
          />
        </div>
        <div>
          <p className={`${labelClass} mb-2`}>
            Content blocks - drag to reorder, insert images anywhere
          </p>
          <ManualBlocksEditor
            blocks={local.blocks}
            onChange={(blocks) => setLocal((p) => ({ ...p, blocks }))}
            labelClass={labelClass}
            inputClass={inputClass}
          />
        </div>
      </div>
    </CmsEditorModal>
  );
}

function ManualPageListItem({
  page,
  pageIndex,
  groupLabel,
  onEdit,
  onRemove,
  onDragStart,
  onDragOver,
  onDrop,
  isDragging,
  isDropTarget,
}: {
  page: ManualPageRow;
  pageIndex: number;
  groupLabel?: string;
  onEdit: () => void;
  onRemove: () => void;
  onDragStart: () => void;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: () => void;
  isDragging: boolean;
  isDropTarget: boolean;
}) {
  const blockCount = page.blocks.length;
  const imageCount = page.blocks.filter((b) => b.type === "image").length;

  return (
    <div
      draggable
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "move";
        onDragStart();
      }}
      onDragOver={onDragOver}
      onDrop={(e) => {
        e.preventDefault();
        onDrop();
      }}
      className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 transition-shadow ${
        isDragging
          ? "border-indigo-300 bg-indigo-50/40 opacity-60"
          : isDropTarget
            ? "border-indigo-400 bg-indigo-50/60 ring-2 ring-indigo-100"
            : "border-slate-200 bg-white hover:border-slate-300"
      }`}
    >
      <button
        type="button"
        className="cursor-grab rounded p-1 text-slate-400 hover:bg-slate-50 active:cursor-grabbing"
        aria-label="Drag to reorder section"
      >
        <GripVertical className="h-4 w-4" />
      </button>
      <button
        type="button"
        className="min-w-0 flex-1 text-left"
        onClick={onEdit}
      >
        <span className="block truncate text-sm font-medium text-slate-800">
          {page.sidebarLabel.trim() || `Section ${pageIndex + 1}`}
        </span>
        <span className="block truncate text-xs text-slate-500">
          {groupLabel ? `${groupLabel} · ` : ""}
          {page.slug ? `/${page.slug}` : "No slug"} · {blockCount} blocks
          {imageCount ? ` · ${imageCount} images` : ""}
        </span>
      </button>
      <button
        type="button"
        className="shrink-0 rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-50"
        onClick={onEdit}
      >
        Edit
      </button>
      <button
        type="button"
        className="shrink-0 text-xs text-red-600 hover:underline"
        onClick={onRemove}
      >
        Remove
      </button>
    </div>
  );
}

export function ManualForm({
  draft,
  setDraft,
  inputClass,
  labelClass,
}: FormProps) {
  const set = (patch: Partial<ManualDraft>) =>
    setDraft((d) => ({ ...d, ...patch }));

  // Auto-patch _clientId for legacy states that don't have it (e.g. before refresh)
  useEffect(() => {
    let changed = false;
    const patchPages = draft.pages.map((p) => {
      let pageChanged = false;
      const newP = { ...p };
      if (!newP._clientId) {
        newP._clientId = Math.random().toString(36).slice(2);
        pageChanged = true;
      }
      const newBlocks = newP.blocks.map((b) => {
        if (!b._clientId) {
          pageChanged = true;
          return { ...b, _clientId: Math.random().toString(36).slice(2) };
        }
        return b;
      });
      if (pageChanged) {
        changed = true;
        newP.blocks = newBlocks;
        return newP;
      }
      return p;
    });

    if (changed) {
      setDraft((d) => ({ ...d, pages: patchPages }));
    }
  }, [draft.pages, setDraft]);

  const navGroupOptions = draft.navGroups.map((g) => ({
    id: g.id,
    title: g.title,
  }));

  const [pageModalOpen, setPageModalOpen] = useState(false);
  const [pageModalMode, setPageModalMode] = useState<"create" | "edit">(
    "create",
  );
  const [editingPageIndex, setEditingPageIndex] = useState<number | null>(null);
  const [pageDragIndex, setPageDragIndex] = useState<number | null>(null);
  const [pageDropIndex, setPageDropIndex] = useState<number | null>(null);
  const [modalSeed, setModalSeed] = useState(0);
  const [modalPage, setModalPage] = useState<ManualPageRow>(() =>
    emptyManualPage("0"),
  );

  const openEditPage = (index: number) => {
    setModalPage(draft.pages[index]);
    setEditingPageIndex(index);
    setPageModalMode("edit");
    setModalSeed((s) => s + 1);
    setPageModalOpen(true);
  };

  const handleSavePage = (page: ManualPageRow) => {
    setDraft((d) => {
      if (pageModalMode === "create") {
        return {
          ...d,
          pages: syncPageOrders([
            ...d.pages,
            { ...page, order: String(d.pages.length) },
          ]),
        };
      }
      if (editingPageIndex !== null) {
        const next = [...d.pages];
        next[editingPageIndex] = page;
        return { ...d, pages: syncPageOrders(next) };
      }
      return d;
    });
    setPageModalOpen(false);
    setEditingPageIndex(null);
  };

  const handleAddPageClick = () => {
    const needsGroup = draft.navGroups.length === 0;
    const newGroup = needsGroup ? newNavGroupRow(0) : null;
    const groups = newGroup ? [...draft.navGroups, newGroup] : draft.navGroups;
    const defaultGroupId = groups.at(-1)?.id ?? "";

    if (newGroup) {
      setDraft((d) => ({ ...d, navGroups: [...d.navGroups, newGroup] }));
    }

    setModalPage(newManualPageDraft(draft.pages.length, defaultGroupId));
    setEditingPageIndex(null);
    setPageModalMode("create");
    setModalSeed((s) => s + 1);
    setPageModalOpen(true);
  };

  const handleAddGroup = () => {
    setDraft((d) => ({
      ...d,
      navGroups: [...d.navGroups, newNavGroupRow(d.navGroups.length)],
    }));
  };

  return (
    <div className="space-y-6">
      <MetaFields
        metaTitle={draft.metaTitle}
        metaDescription={draft.metaDescription}
        onMetaTitle={(v) => set({ metaTitle: v })}
        onMetaDescription={(v) => set({ metaDescription: v })}
        inputClass={inputClass}
        labelClass={labelClass}
      />
      <CmsCollapsibleSection title="Page heading" defaultOpen>
        <label className={labelClass}>Main heading (H1)</label>
        <input
          className={inputClass}
          value={draft.h1}
          onChange={(e) => set({ h1: e.target.value })}
        />
        <label className={`${labelClass} mt-3`}>Header subtitle</label>
        <textarea
          className={`${inputClass} min-h-[72px]`}
          value={draft.headerSubtitle}
          onChange={(e) => set({ headerSubtitle: e.target.value })}
        />
      </CmsCollapsibleSection>

      <CmsCollapsibleSection
        title="Sidebar navigation groups"
        defaultOpen
        actions={
          <button
            type="button"
            className="text-sm font-medium text-indigo-600 hover:underline"
            onClick={handleAddGroup}
          >
            + Add group
          </button>
        }
      >
        <div className="space-y-3">
          {draft.navGroups.map((row, i) => (
            <div
              key={i}
              className="grid gap-2 rounded-lg border border-slate-100 bg-slate-50/50 p-3 sm:grid-cols-[1fr_1fr_auto]"
            >
              <input
                className={inputClass}
                placeholder="Group ID (e.g. gettingStarted)"
                value={row.id}
                onChange={(e) => {
                  const newId = e.target.value;
                  setDraft((d) => ({
                    ...d,
                    navGroups: d.navGroups.map((g, j) =>
                      j === i ? { ...g, id: newId } : g,
                    ),
                    pages: d.pages.map((p) =>
                      p.navGroupId === row.id ? { ...p, navGroupId: newId } : p,
                    ),
                  }));
                }}
              />
              <input
                className={inputClass}
                placeholder="Group title"
                value={row.title}
                onChange={(e) => {
                  const next = [...draft.navGroups];
                  next[i] = { ...row, title: e.target.value };
                  set({ navGroups: next });
                }}
              />
              <button
                type="button"
                className="text-xs text-red-600 hover:underline"
                onClick={() =>
                  setDraft((d) => ({
                    ...d,
                    navGroups: d.navGroups.filter((_, j) => j !== i),
                  }))
                }
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      </CmsCollapsibleSection>

      <CmsCollapsibleSection
        title="Manual sections"
        defaultOpen
        actions={
          <button
            type="button"
            className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:underline"
            onClick={handleAddPageClick}
          >
            <Plus className="h-4 w-4" />
            Add section
          </button>
        }
      >
        <p className="mb-3 text-xs text-slate-500">
          Drag sections to reorder. Click a section or Edit to open the full
          editor - add headings, text, and images in any order.
        </p>
        <div className="space-y-4">
          {draft.pages.length === 0 ? (
            <button
              type="button"
              className="flex w-full flex-col items-center gap-2 rounded-xl border border-dashed border-slate-300 px-4 py-10 text-sm text-slate-600 hover:border-indigo-300 hover:bg-indigo-50/30 hover:text-indigo-700"
              onClick={handleAddPageClick}
            >
              <Plus className="h-6 w-6" />
              Add your first manual section
            </button>
          ) : (
            <>
              {draft.navGroups.map((group) => {
                const entries = draft.pages
                  .map((page, pageIndex) => ({ page, pageIndex }))
                  .filter(({ page }) => page.navGroupId === group.id);
                return (
                  <div key={group.id}>
                    <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {group.title.trim() || group.id}
                    </h4>
                    {entries.length === 0 ? (
                      <p className="mb-2 rounded-lg border border-dashed border-slate-200 px-3 py-2 text-xs text-slate-400">
                        No sections in this group yet. Add a section and pick
                        this group in the modal.
                      </p>
                    ) : null}
                    <div className="space-y-2">
                      {entries.map(({ page, pageIndex }) => (
                        <ManualPageListItem
                          key={page._clientId || `${page.slug}-${pageIndex}`}
                          page={page}
                          pageIndex={pageIndex}
                          groupLabel={group.title.trim() || group.id}
                          onEdit={() => openEditPage(pageIndex)}
                          onRemove={() =>
                            setDraft((d) => ({
                              ...d,
                              pages: syncPageOrders(
                                d.pages.filter((_, j) => j !== pageIndex),
                              ),
                            }))
                          }
                          onDragStart={() => setPageDragIndex(pageIndex)}
                          onDragOver={(e) => {
                            e.preventDefault();
                            setPageDropIndex(pageIndex);
                          }}
                          onDrop={() => {
                            if (
                              pageDragIndex !== null &&
                              pageDragIndex !== pageIndex
                            ) {
                              setDraft((d) => ({
                                ...d,
                                pages: syncPageOrders(
                                  reorderList(
                                    d.pages,
                                    pageDragIndex,
                                    pageIndex,
                                  ),
                                ),
                              }));
                            }
                            setPageDragIndex(null);
                            setPageDropIndex(null);
                          }}
                          isDragging={pageDragIndex === pageIndex}
                          isDropTarget={
                            pageDropIndex === pageIndex &&
                            pageDragIndex !== pageIndex
                          }
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
              {draft.pages.some(
                (p) => !draft.navGroups.some((g) => g.id === p.navGroupId),
              ) ? (
                <div>
                  <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-amber-600">
                    Ungrouped sections
                  </h4>
                  <div className="space-y-2">
                    {draft.pages
                      .map((page, pageIndex) => ({ page, pageIndex }))
                      .filter(
                        ({ page }) =>
                          !draft.navGroups.some(
                            (g) => g.id === page.navGroupId,
                          ),
                      )
                      .map(({ page, pageIndex }) => (
                        <ManualPageListItem
                          key={page._clientId || `ungrouped-${pageIndex}`}
                          page={page}
                          pageIndex={pageIndex}
                          groupLabel="No matching group"
                          onEdit={() => openEditPage(pageIndex)}
                          onRemove={() =>
                            setDraft((d) => ({
                              ...d,
                              pages: syncPageOrders(
                                d.pages.filter((_, j) => j !== pageIndex),
                              ),
                            }))
                          }
                          onDragStart={() => setPageDragIndex(pageIndex)}
                          onDragOver={(e) => {
                            e.preventDefault();
                            setPageDropIndex(pageIndex);
                          }}
                          onDrop={() => {
                            if (
                              pageDragIndex !== null &&
                              pageDragIndex !== pageIndex
                            ) {
                              setDraft((d) => ({
                                ...d,
                                pages: syncPageOrders(
                                  reorderList(
                                    d.pages,
                                    pageDragIndex,
                                    pageIndex,
                                  ),
                                ),
                              }));
                            }
                            setPageDragIndex(null);
                            setPageDropIndex(null);
                          }}
                          isDragging={pageDragIndex === pageIndex}
                          isDropTarget={
                            pageDropIndex === pageIndex &&
                            pageDragIndex !== pageIndex
                          }
                        />
                      ))}
                  </div>
                </div>
              ) : null}
            </>
          )}
        </div>
      </CmsCollapsibleSection>

      <ManualPageEditorModal
        key={modalSeed}
        open={pageModalOpen}
        mode={pageModalMode}
        page={modalPage}
        navGroupOptions={navGroupOptions}
        labelClass={labelClass}
        inputClass={inputClass}
        onClose={() => {
          setPageModalOpen(false);
          setEditingPageIndex(null);
        }}
        onSave={handleSavePage}
      />
    </div>
  );
}
