"use client";
import { create } from "zustand";
import { ChatMessage, Chat } from "../types/chat";
import { MAX_TEXTAREA_HEIGHT } from "../utils/constants";

export type { Chat };

interface ChatState {
  // Chat data
  chats: Chat[];
  activeChatId: string;
  setChats: (chats: Chat[] | ((prev: Chat[]) => Chat[])) => void;
  setActiveChatId: (id: string) => void;

  // Input state
  input: string;
  setInput: (input: string) => void;
  attachedImages: string[];
  setAttachedImages: (images: string[] | ((prev: string[]) => string[])) => void;
  addAttachedImage: (image: string) => void;
  removeAttachedImage: (index: number) => void;
  clearAttachedImages: () => void;

  // UI state
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;

  // Input UI state
  showMultiRowInput: boolean;
  setShowMultiRowInput: (show: boolean) => void;
  textareaHeight: number;
  setTextareaHeight: (height: number) => void;
  singleRowTextareaHeight: number | "auto";
  setSingleRowTextareaHeight: (height: number | "auto") => void;
  chatSingleRowTextareaHeight: number | "auto";
  setChatSingleRowTextareaHeight: (height: number | "auto") => void;

  // Chat state
  isChatStarted: boolean;
  setIsChatStarted: (started: boolean) => void;
  userScrolled: boolean;
  setUserScrolled: (scrolled: boolean) => void;
  hasScrolled: boolean;
  setHasScrolled: (scrolled: boolean) => void;

  // Menu state
  menuOpenId: string | null;
  setMenuOpenId: (id: string | null) => void;
  renamingId: string | null;
  setRenamingId: (id: string | null) => void;
  renameValue: string;
  setRenameValue: (value: string) => void;

  // Loading state
  loadingThreads: boolean;
  setLoadingThreads: (loading: boolean) => void;
  isLoadingThread: boolean;
  setIsLoadingThread: (loading: boolean) => void;
  isUserSelection: boolean;
  setIsUserSelection: (selection: boolean) => void;

  // Message state
  newlySubmittedMessageIndex: number | null;
  setNewlySubmittedMessageIndex: (index: number | null) => void;
}

export const useChatStore = create<ChatState>((set) => ({

  chats: [],
  activeChatId: "new",
  setChats: (chats) =>
    set((state) => ({
      chats: typeof chats === "function" ? chats(state.chats) : chats,
    })),
  setActiveChatId: (id) => {
    if (typeof window !== "undefined") {
      if (id && id !== "new") {
        localStorage.setItem("lastActiveThreadId", id);
      }
      else {
        localStorage.removeItem("lastActiveThreadId");
      }
    }
    set({ activeChatId: id });
  },

  // Input state
  input: "",
  setInput: (input) =>
    set((state) => (state.input === input ? state : { input })),
  attachedImages: [],
  setAttachedImages: (images) =>
    set((state) => ({
      attachedImages:
        typeof images === "function" ? images(state.attachedImages) : images,
    })),
  addAttachedImage: (image) =>
    set((state) => ({
      attachedImages: [...state.attachedImages, image],
    })),
  removeAttachedImage: (index) =>
    set((state) => ({
      attachedImages: state.attachedImages.filter((_, i) => i !== index),
    })),
  clearAttachedImages: () => set({ attachedImages: [] }),

  // UI state
  sidebarOpen: false,
  setSidebarOpen: (open) =>
    set((state) => (state.sidebarOpen === open ? state : { sidebarOpen: open })),
  sidebarCollapsed:
    typeof window !== "undefined" &&
    Boolean(
      localStorage.getItem("pendingAppPrompt")?.trim() ||
        new URLSearchParams(window.location.search).get("prompt")?.trim(),
    ),
  setSidebarCollapsed: (collapsed) =>
    set((state) =>
      state.sidebarCollapsed === collapsed ? state : { sidebarCollapsed: collapsed }
    ),

  // Input UI state
  showMultiRowInput: false,
  setShowMultiRowInput: (show) =>
    set((state) =>
      state.showMultiRowInput === show ? state : { showMultiRowInput: show }
    ),
  textareaHeight: MAX_TEXTAREA_HEIGHT,
  setTextareaHeight: (height) =>
    set((state) =>
      state.textareaHeight === height ? state : { textareaHeight: height }
    ),
  singleRowTextareaHeight: "auto",
  setSingleRowTextareaHeight: (height) =>
    set((state) =>
      state.singleRowTextareaHeight === height
        ? state
        : { singleRowTextareaHeight: height }
    ),
  chatSingleRowTextareaHeight: "auto",
  setChatSingleRowTextareaHeight: (height) =>
    set((state) =>
      state.chatSingleRowTextareaHeight === height
        ? state
        : { chatSingleRowTextareaHeight: height }
    ),

  // Chat state
  isChatStarted: false,
  setIsChatStarted: (started) =>
    set((state) =>
      state.isChatStarted === started ? state : { isChatStarted: started }
    ),
  userScrolled: false,
  setUserScrolled: (scrolled) =>
    set((state) =>
      state.userScrolled === scrolled ? state : { userScrolled: scrolled }
    ),
  hasScrolled: false,
  setHasScrolled: (scrolled) =>
    set((state) =>
      state.hasScrolled === scrolled ? state : { hasScrolled: scrolled }
    ),

  // Menu state
  menuOpenId: null,
  setMenuOpenId: (id) =>
    set((state) => (state.menuOpenId === id ? state : { menuOpenId: id })),
  renamingId: null,
  setRenamingId: (id) =>
    set((state) => (state.renamingId === id ? state : { renamingId: id })),
  renameValue: "",
  setRenameValue: (value) =>
    set((state) => (state.renameValue === value ? state : { renameValue: value })),

  // Loading state
  loadingThreads: true,
  setLoadingThreads: (loading) => set({ loadingThreads: loading }),
  isLoadingThread: false,
  setIsLoadingThread: (loading) => set({ isLoadingThread: loading }),
  isUserSelection: false,
  setIsUserSelection: (selection) => set({ isUserSelection: selection }),

  // Message state
  newlySubmittedMessageIndex: null,
  setNewlySubmittedMessageIndex: (index) =>
    set({ newlySubmittedMessageIndex: index }),
}));
