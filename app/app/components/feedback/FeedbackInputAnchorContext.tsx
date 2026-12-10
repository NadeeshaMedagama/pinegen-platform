"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { DEFAULT_INPUT_AREA_HEIGHT_PX } from "./feedbackInputAnchor";

type FeedbackInputAnchorContextValue = {
  inputAreaHeight: number;
  registerInputArea: (element: HTMLElement | null) => void;
};

const FeedbackInputAnchorContext =
  createContext<FeedbackInputAnchorContextValue | null>(null);

export function FeedbackInputAnchorProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [inputAreaHeight, setInputAreaHeight] = useState(
    DEFAULT_INPUT_AREA_HEIGHT_PX,
  );
  const observerRef = useRef<ResizeObserver | null>(null);
  const frameRef = useRef<number | null>(null);

  const registerInputArea = useCallback((element: HTMLElement | null) => {
    observerRef.current?.disconnect();
    observerRef.current = null;

    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }

    if (!element) return;

    const updateHeight = () => {
      setInputAreaHeight(element.offsetHeight);
    };

    updateHeight();

    const observer = new ResizeObserver(() => {
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
      }
      frameRef.current = requestAnimationFrame(() => {
        frameRef.current = null;
        updateHeight();
      });
    });

    observer.observe(element);
    observerRef.current = observer;
  }, []);

  useEffect(() => {
    return () => {
      observerRef.current?.disconnect();
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
      }
    };
  }, []);

  const value = useMemo(
    () => ({ inputAreaHeight, registerInputArea }),
    [inputAreaHeight, registerInputArea],
  );

  return (
    <FeedbackInputAnchorContext.Provider value={value}>
      {children}
    </FeedbackInputAnchorContext.Provider>
  );
}

export function useFeedbackInputAnchor() {
  const context = useContext(FeedbackInputAnchorContext);
  if (!context) {
    return {
      inputAreaHeight: DEFAULT_INPUT_AREA_HEIGHT_PX,
      registerInputArea: () => {},
    };
  }
  return context;
}

export function useRegisterFeedbackInputArea<T extends HTMLElement>() {
  const { registerInputArea } = useFeedbackInputAnchor();

  return useCallback(
    (node: T | null) => {
      registerInputArea(node);
    },
    [registerInputArea],
  );
}
