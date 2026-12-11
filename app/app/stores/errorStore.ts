"use client";
import { create } from "zustand";

interface ErrorState {
  limitError: string | null;
  setLimitError: (error: string | null) => void;
  creditLimitMessage: { type: "warning" | "error"; message: string } | null;
  setCreditLimitMessage: (
    message: { type: "warning" | "error"; message: string } | null
  ) => void;
  generationError: string;
  setGenerationError: (error: string) => void;
  lastFailedInput: string;
  setLastFailedInput: (input: string) => void;
  lastFailedThreadId: string | null;
  setLastFailedThreadId: (threadId: string | null) => void;
  voiceError: string | null;
  setVoiceError: (error: string | null) => void;
  charLimitError: boolean;
  setCharLimitError: (error: boolean) => void;
}

export const useErrorStore = create<ErrorState>((set) => ({
  limitError: null,
  setLimitError: (error) => set({ limitError: error }),
  creditLimitMessage: null,
  setCreditLimitMessage: (message) => set({ creditLimitMessage: message }),
  generationError: "",
  setGenerationError: (error) => set({ generationError: error }),
  lastFailedInput: "",
  setLastFailedInput: (input) => set({ lastFailedInput: input }),
  lastFailedThreadId: null,
  setLastFailedThreadId: (threadId) => set({ lastFailedThreadId: threadId }),
  voiceError: null,
  setVoiceError: (error) => set({ voiceError: error }),
  charLimitError: false,
  setCharLimitError: (error) => set({ charLimitError: error }),
}));
