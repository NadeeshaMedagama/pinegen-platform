"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

/** Stable ids for site-wide mutually exclusive overlays (dropdowns, mobile sidebars, etc.). */
export const EXCLUSIVE_PANEL_IDS = {
  HEADER_MOBILE_MENU: "header-mobile-menu",
  HEADER_HELP: "header-help",
  HEADER_LANGUAGE: "header-language",
  HEADER_RESOURCES: "header-resources",
  HEADER_FEATURES: "header-features",
  HEADER_LEARN_IN_DEPTH: "header-learn-in-depth",
  HEADER_AFFILIATE: "header-affiliate",
  BLOG_TOC_MOBILE: "blog-toc-mobile",
  LEARN_IN_DEPTH_TOC_MOBILE: "learn-in-depth-toc-mobile",
  RESOURCES_FILTERS_SIDEBAR: "resources-filters-sidebar",
  MANUAL_MOBILE_SIDEBAR: "manual-mobile-sidebar",
} as const;

export type ExclusivePanelId =
  (typeof EXCLUSIVE_PANEL_IDS)[keyof typeof EXCLUSIVE_PANEL_IDS];

type ExclusivePanelContextValue = {
  activePanelId: ExclusivePanelId | null;
  openPanel: (id: ExclusivePanelId) => void;
  /** With an id, clears only if that panel is active. With no id, clears any active panel. */
  closePanel: (id?: ExclusivePanelId) => void;
};

const ExclusivePanelContext = createContext<ExclusivePanelContextValue | null>(
  null,
);

export function ExclusivePanelProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [activePanelId, setActivePanelId] = useState<ExclusivePanelId | null>(
    null,
  );

  const openPanel = useCallback((id: ExclusivePanelId) => {
    setActivePanelId(id);
  }, []);

  const closePanel = useCallback((id?: ExclusivePanelId) => {
    setActivePanelId((prev) => {
      if (id === undefined) return null;
      return prev === id ? null : prev;
    });
  }, []);

  const value = useMemo(
    () => ({ activePanelId, openPanel, closePanel }),
    [activePanelId, openPanel, closePanel],
  );

  return (
    <ExclusivePanelContext.Provider value={value}>
      {children}
    </ExclusivePanelContext.Provider>
  );
}

export function useExclusivePanel() {
  const ctx = useContext(ExclusivePanelContext);
  if (!ctx) {
    throw new Error("useExclusivePanel must be used within ExclusivePanelProvider");
  }
  return ctx;
}

/** Toggle a single panel id against the global exclusive slot. */
export function useExclusivePanelToggle(panelId: ExclusivePanelId) {
  const { activePanelId, openPanel, closePanel } = useExclusivePanel();
  const isOpen = activePanelId === panelId;
  const toggle = useCallback(() => {
    if (isOpen) closePanel(panelId);
    else openPanel(panelId);
  }, [isOpen, openPanel, closePanel, panelId]);
  const close = useCallback(() => closePanel(panelId), [closePanel, panelId]);
  return { isOpen, toggle, close };
}
