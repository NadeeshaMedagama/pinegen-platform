"use client";
/**
 * PipelinePreviewContext.tsx
 *
 * QA / dev-only state for the pipeline stage preview feature.
 *
 * Uses Zustand (the same pattern as useChatStore / useUIStore already in this
 * codebase) so the preview state can be read by ANY component - including
 * page.tsx - without requiring a React context provider wrapper.
 *
 * ⚠️  This store is only used in test/QA accounts.  No production logic should
 *     depend on it.  All "effective" values default to null so callers simply
 *     fall back to their real state.
 */

import { create } from "zustand";
import {
  PIPELINE_NODE_FIXTURE_MAP,
  PIPELINE_NODE_FIXTURES,
  type PipelineNodeFixture,
} from "./pipelineFixtures";
import type { GenerationStatus, Chat } from "../../types/chat";

// ─── Store shape ───────────────────────────────────────────────────────────
interface PipelinePreviewStore {
  /** ID of the currently selected node, or null when preview is off */
  selectedNodeId: string | null;
  /** Select a node by ID (activates preview mode) */
  selectNode: (id: string) => void;
  /** Exit preview mode */
  exitPreview: () => void;
}

export const usePipelinePreviewStore = create<PipelinePreviewStore>((set) => ({
  selectedNodeId: null,
  selectNode: (id) => set({ selectedNodeId: id }),
  exitPreview: () => set({ selectedNodeId: null }),
}));

// ─── Derived selectors (kept as a hook for ergonomics) ────────────────────
export interface PipelinePreviewDerived {
  /** Whether a node is actively being previewed */
  previewActive: boolean;
  /** The currently selected fixture, or null */
  activeFixture: PipelineNodeFixture | null;
  /** Effective `generationStatus` override (null → use real value) */
  mockGenerationStatus: GenerationStatus | null;
  /** Effective `activeChat` override (null → use real value) */
  mockActiveChat: Chat | null;
  /** Effective `assistantLoading` override (null → use real value) */
  mockAssistantLoading: boolean | null;
  /** Ordered node list for the selector UI */
  allNodes: typeof PIPELINE_NODE_FIXTURES;
  /** Select a node */
  selectNode: (id: string) => void;
  /** Exit preview */
  exitPreview: () => void;
}

export function usePipelinePreview(): PipelinePreviewDerived {
  const { selectedNodeId, selectNode, exitPreview } = usePipelinePreviewStore();
  const activeFixture = selectedNodeId
    ? (PIPELINE_NODE_FIXTURE_MAP[selectedNodeId] ?? null)
    : null;

  return {
    previewActive: !!activeFixture,
    activeFixture,
    mockGenerationStatus: activeFixture?.generationStatus ?? null,
    mockActiveChat: activeFixture?.activeChat ?? null,
    mockAssistantLoading: activeFixture ? activeFixture.assistantLoading : null,
    allNodes: PIPELINE_NODE_FIXTURES,
    selectNode,
    exitPreview,
  };
}

/**
 * Dummy provider kept for API compatibility - no longer needed since we use
 * Zustand, but exported so any future JSX wrapping code compiles without
 * changes.
 */
export function PipelinePreviewProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
