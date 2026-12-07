"use client";
/**
 * PipelinePreviewPanel.tsx
 *
 * Floating dev/QA panel for pipeline stage previewing.
 * Gated hard at the render site - only mounted for test accounts
 * and only when a chat thread is active (isChatStarted = true).
 *
 * The panel renders:
 *  - A toggle button (top-right, below the feedback buttons panel)
 *  - An expandable node selector listing all 12 pipeline stages
 *  - A banner when preview is active showing the selected node label
 *  - An "Exit Preview" button
 */

import React, { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { usePipelinePreview } from "./PipelinePreviewContext";

// ─── Icons (inline SVGs to avoid adding new icon deps) ────────────────────
const IconFlask = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="w-4 h-4"
  >
    <path d="M6 2h12" />
    <path d="M9 2v6.5L5 14c-1 2 0 5 4 5h6c4 0 5-3 4-5l-4-5.5V2" />
  </svg>
);

const IconX = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="w-3.5 h-3.5"
  >
    <path d="M18 6 6 18M6 6l12 12" />
  </svg>
);

const IconChevronDown = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="w-3.5 h-3.5"
  >
    <path d="m6 9 6 6 6-6" />
  </svg>
);

// ─── Component ─────────────────────────────────────────────────────────────
export function PipelinePreviewPanel() {
  const { previewActive, activeFixture, selectNode, exitPreview, allNodes } =
    usePipelinePreview();

  const [panelOpen, setPanelOpen] = useState(false);

  const handleNodeClick = useCallback(
    (id: string) => {
      selectNode(id);
      setPanelOpen(false);
    },
    [selectNode],
  );

  const handleExitPreview = useCallback(() => {
    exitPreview();
    setPanelOpen(false);
  }, [exitPreview]);

  return (
    <>
      {/* ── Active preview banner ─────────────────────────────────────── */}
      <AnimatePresence>
        {previewActive && activeFixture && (
          <motion.div
            key="preview-banner"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="fixed top-0 left-0 right-0 z-[200] flex items-center justify-center gap-3 bg-[#4B2EA2]/95 border-b border-[#7C5DDE]/60 px-4 py-1.5 text-xs backdrop-blur-sm"
            style={{ pointerEvents: "none" }}
          >
            <span className="text-[#C4B5FD] font-semibold tracking-[0.12em] uppercase">
              QA Preview
            </span>
            <span className="h-3.5 w-px bg-[#7C5DDE]/60" aria-hidden />
            <span className="text-white/90 font-medium truncate">
              {activeFixture.label}
            </span>
            <span className="hidden sm:inline text-white/40 text-[11px] truncate">
              - {activeFixture.description}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Floating panel anchor (top-right, moved down to avoid feedback buttons) ── */}
      <div className="fixed top-[100px] right-4 z-[201] flex flex-col items-end gap-2">
        {/* Toggle button */}
        <button
          type="button"
          id="pipeline-preview-toggle"
          onClick={() => setPanelOpen((v) => !v)}
          title="Pipeline Stage Preview (QA)"
          className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold tracking-[0.18em] uppercase transition-all duration-200 backdrop-blur-sm shadow-lg
            ${
              previewActive
                ? "bg-[#4B2EA2] border-[#7C5DDE] text-[#C4B5FD] hover:bg-[#5A3CBF]"
                : "bg-[#111827]/90 border-[#4B5563] text-[#9CA3AF] hover:bg-[#1F2937] hover:text-white hover:border-[#6B7280]"
            }`}
        >
          <IconFlask />
          QA
          {previewActive && (
            <span className="ml-0.5 h-1.5 w-1.5 rounded-full bg-[#A78BFA] animate-pulse" />
          )}
        </button>

        {/* Expandable panel */}
        <AnimatePresence>
          {panelOpen && (
            <motion.div
              key="preview-panel"
              initial={{ opacity: 0, y: -8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.97 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="w-72 rounded-2xl border border-[#3A3A3A] bg-[#111827]/97 shadow-2xl backdrop-blur-md overflow-hidden"
              style={{ boxShadow: "0 8px 40px rgba(0,0,0,0.55)" }}
            >
              {/* Panel header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.06]">
                <div className="flex items-center gap-2">
                  <IconFlask />
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#9CA3AF]">
                    Pipeline Stage Preview
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPanelOpen(false)}
                  className="text-[#6B7280] hover:text-white transition-colors"
                  aria-label="Close panel"
                >
                  <IconX />
                </button>
              </div>

              {/* Exit preview row (only when preview is active) */}
              <AnimatePresence>
                {previewActive && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    className="overflow-hidden"
                  >
                    <div className="px-3 pt-3 pb-1">
                      <button
                        type="button"
                        onClick={handleExitPreview}
                        className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#4B2EA2]/30 border border-[#7C5DDE]/40 text-[#C4B5FD] text-xs font-semibold py-2 hover:bg-[#4B2EA2]/50 transition-colors"
                      >
                        <IconX />
                        Exit Preview - Restore Real Thread
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Node list */}
              <div className="px-3 py-2 flex flex-col gap-0.5 max-h-[420px] overflow-y-auto">
                <p className="px-1 pt-1 pb-1.5 text-[10px] uppercase tracking-[0.16em] text-[#4B5563] font-semibold select-none">
                  Select a pipeline stage
                </p>
                {allNodes.map((node) => {
                  const isActive = activeFixture?.id === node.id;
                  return (
                    <button
                      key={node.id}
                      type="button"
                      id={`preview-node-${node.id}`}
                      onClick={() => handleNodeClick(node.id)}
                      className={`w-full text-left rounded-xl px-3 py-2.5 transition-all duration-150 group
                        ${
                          isActive
                            ? "bg-[#4B2EA2]/40 border border-[#7C5DDE]/50 text-white"
                            : "border border-transparent text-[#D1D5DB] hover:bg-white/[0.04] hover:text-white"
                        }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-xs font-semibold leading-tight ${
                            isActive
                              ? "text-[#C4B5FD]"
                              : "text-[#9CA3AF] group-hover:text-white"
                          }`}
                        >
                          {node.label}
                        </span>
                        {isActive && (
                          <span className="shrink-0 h-1.5 w-1.5 rounded-full bg-[#A78BFA]" />
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#6B7280] leading-tight truncate">
                        {node.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Footer note */}
              <div className="px-4 py-2.5 border-t border-white/[0.05]">
                <p className="text-[10px] text-[#4B5563] leading-snug">
                  Preview only - no API calls, no writes, no credits consumed.
                  Visible to QA accounts only.
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
