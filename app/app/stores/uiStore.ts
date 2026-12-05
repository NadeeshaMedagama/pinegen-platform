"use client";
import { create } from "zustand";

interface UIState {
  // Modals
  showPricingModal: boolean;
  setShowPricingModal: (show: boolean) => void;
  showFirstVisitModal: boolean;
  setShowFirstVisitModal: (show: boolean) => void;
  showPromptBuilder: boolean;
  setShowPromptBuilder: (show: boolean) => void;
  showGenerationLimitModal: boolean;
  setShowGenerationLimitModal: (show: boolean) => void;
  showUpgradeModal: boolean;
  setShowUpgradeModal: (show: boolean) => void;
  upgradeModalSource: "new_strategy" | "delete" | null;
  setUpgradeModalSource: (source: "new_strategy" | "delete" | null) => void;
  showExtraCreditsInPricing: boolean;
  setShowExtraCreditsInPricing: (show: boolean) => void;
  showDeleteModal: boolean;
  setShowDeleteModal: (show: boolean) => void;
  showCancelModal: boolean;
  setShowCancelModal: (show: boolean) => void;
  settingsOpen: boolean;
  setSettingsOpen: (show: boolean) => void;
  settingsInitialTab: string | null;
  setSettingsInitialTab: (tab: string | null) => void;

  // Profile menu
  profileMenuOpen: boolean;
  setProfileMenuOpen: (open: boolean) => void;
  profileMenuPosition: { left: number; bottom: number };
  setProfileMenuPosition: (position: { left: number; bottom: number }) => void;

  // Other menus
  learnMenuOpen: boolean;
  setLearnMenuOpen: (open: boolean) => void;
  complianceMenuOpen: boolean;
  setComplianceMenuOpen: (open: boolean) => void;
  connectMenuOpen: boolean;
  setConnectMenuOpen: (open: boolean) => void;
  helpMenuOpen: boolean;
  setHelpMenuOpen: (open: boolean) => void;

  // Images
  zoomedImage: string | null;
  setZoomedImage: (image: string | null) => void;
  loadedImages: Set<string>;
  setLoadedImages: (
    images: Set<string> | ((prev: Set<string>) => Set<string>)
  ) => void;

  // Delete state
  deleteTargetId: string | null;
  setDeleteTargetId: (id: string | null) => void;
  deleteMessage: string;
  setDeleteMessage: (message: string) => void;
}

export const useUIStore = create<UIState>((set) => ({
  // Modals
  showPricingModal: false,
  setShowPricingModal: (show) => set({ showPricingModal: show }),
  showFirstVisitModal: false,
  setShowFirstVisitModal: (show) => set({ showFirstVisitModal: show }),
  showPromptBuilder: false,
  setShowPromptBuilder: (show) => set({ showPromptBuilder: show }),
  showGenerationLimitModal: false,
  setShowGenerationLimitModal: (show) =>
    set({ showGenerationLimitModal: show }),
  showUpgradeModal: false,
  setShowUpgradeModal: (show) => set({ showUpgradeModal: show }),
  upgradeModalSource: "new_strategy",
  setUpgradeModalSource: (source) => set({ upgradeModalSource: source }),
  showExtraCreditsInPricing: false,
  setShowExtraCreditsInPricing: (show) =>
    set({ showExtraCreditsInPricing: show }),
  showDeleteModal: false,
  setShowDeleteModal: (show) => set({ showDeleteModal: show }),
  showCancelModal: false,
  setShowCancelModal: (show) => set({ showCancelModal: show }),
  settingsOpen: false,
  setSettingsOpen: (show) => set({ settingsOpen: show }),
  settingsInitialTab: null,
  setSettingsInitialTab: (tab) => set({ settingsInitialTab: tab }),

  // Profile menu
  profileMenuOpen: false,
  setProfileMenuOpen: (open) => set({ profileMenuOpen: open }),
  profileMenuPosition: { left: 0, bottom: 0 },
  setProfileMenuPosition: (position) => set({ profileMenuPosition: position }),

  // Other menus
  learnMenuOpen: false,
  setLearnMenuOpen: (open) => set({ learnMenuOpen: open }),
  complianceMenuOpen: false,
  setComplianceMenuOpen: (open) => set({ complianceMenuOpen: open }),
  connectMenuOpen: false,
  setConnectMenuOpen: (open) => set({ connectMenuOpen: open }),
  helpMenuOpen: false,
  setHelpMenuOpen: (open) => set({ helpMenuOpen: open }),

  // Images
  zoomedImage: null,
  setZoomedImage: (image) => set({ zoomedImage: image }),
  loadedImages: new Set<string>(),
  setLoadedImages: (images) =>
    set((state) => ({
      loadedImages:
        typeof images === "function" ? images(state.loadedImages) : images,
    })),

  // Delete state
  deleteTargetId: null,
  setDeleteTargetId: (id) => set({ deleteTargetId: id }),
  deleteMessage: "",
  setDeleteMessage: (message) => set({ deleteMessage: message }),
}));
