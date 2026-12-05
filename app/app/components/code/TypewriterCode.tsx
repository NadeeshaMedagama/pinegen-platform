"use client";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { motion } from "framer-motion";
import { highlightPineScript, getTokenColor } from "./SyntaxHighlighter";
import { StreamingCursor } from "../utils/StreamingCursor";

interface TypewriterCodeProps {
  code: string;
  isStreaming: boolean;
  /** When true, mirror backend chunks immediately (refining / bug-fix streams). */
  liveStream?: boolean;
  speed?: number;
  resetKey?: number | null;
  isNewMessage?: boolean;
  onRenderComplete?: () => void;
}

const SCROLL_BOTTOM_THRESHOLD = 24;
const MIN_CODE_ROWS = 4;
const MAX_CODE_ROWS = 15;
const CODE_ROW_HEIGHT_PX = 26;
const CODE_VERTICAL_PADDING_PX = 24;

const getCodeRenderKey = (resetKey: number | null, code: string) =>
  `${resetKey ?? "no-reset"}:${code.length}:${code.slice(0, 32)}:${code.slice(-32)}`;



export const TypewriterCode = ({
  code,
  isStreaming,
  liveStream = false,
  speed = 30,
  resetKey = null,
  isNewMessage = true,
  onRenderComplete,
}: TypewriterCodeProps) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const measuredContainerRef = useRef<HTMLDivElement>(null);
  const prevCodeRef = useRef("");
  const prevResetKeyRef = useRef<number | null>(null);
  const notifiedCompleteKeyRef = useRef<string | null>(null);
  const onRenderCompleteRef = useRef(onRenderComplete);
  const wrapColumnsRef = useRef(90);
  const [displayedCode, setDisplayedCode] = useState("");
  const [revealedChars, setRevealedChars] = useState(0);
  const currentCodeRef = useRef(code);
  /** User is visually at bottom of code scroller (fades + jump chip). */
  const [atCodeBottom, setAtCodeBottom] = useState(true);
  const [showTopFade, setShowTopFade] = useState(false);
  const [showBottomFade, setShowBottomFade] = useState(false);
  /**
   * When true, new streamed content may auto-scroll the code viewport to bottom.
   * Only cleared by explicit user scroll away from bottom, or set true on CTA / reset.
   */
  const followStreamScrollRef = useRef(true);

  useEffect(() => {
    onRenderCompleteRef.current = onRenderComplete;
  }, [onRenderComplete]);

  const getIsAtBottom = useCallback((element: HTMLDivElement) => {
    return (
      element.scrollHeight - element.scrollTop - element.clientHeight <=
      SCROLL_BOTTOM_THRESHOLD
    );
  }, []);

  /** Top/bottom fades only - never updates follow intent or atCodeBottom (avoids layout/resize races). */
  const syncFadesFromScroller = useCallback(
    (element: HTMLDivElement) => {
      const isAtBottom = getIsAtBottom(element);
      const canScroll = element.scrollHeight > element.clientHeight + 1;
      const nextTopFade = canScroll && element.scrollTop > 6;
      const nextBottomFade = canScroll && !isAtBottom;
      setShowTopFade((prev) => (prev === nextTopFade ? prev : nextTopFade));
      setShowBottomFade((prev) =>
        prev === nextBottomFade ? prev : nextBottomFade,
      );
    },
    [getIsAtBottom],
  );

  const scrollToLatest = useCallback(
    (mode: "auto" | "cta" = "cta") => {
      const element = scrollContainerRef.current;
      if (!element) return;

      element.scrollTo({
        top: Math.max(element.scrollHeight - element.clientHeight, 0),
        behavior: mode === "cta" ? "smooth" : "auto",
      });
      followStreamScrollRef.current = true;
      setAtCodeBottom((prev) => (prev ? prev : true));
      requestAnimationFrame(() => {
        const el = scrollContainerRef.current;
        if (!el) return;
        syncFadesFromScroller(el);
      });
    },
    [syncFadesFromScroller],
  );

  useEffect(() => {
    const resetKeyChanged =
      resetKey !== null && resetKey !== prevResetKeyRef.current;
    const codeChanged = code !== prevCodeRef.current;
    const isCodeReset =
      codeChanged &&
      (code.length < prevCodeRef.current.length ||
        (prevCodeRef.current.length > 10 &&
          !code.startsWith(prevCodeRef.current.slice(0, 10))));

    if (resetKeyChanged || isCodeReset) {
      setDisplayedCode("");
      setRevealedChars(0);
      followStreamScrollRef.current = true;
      setAtCodeBottom(true);
      notifiedCompleteKeyRef.current = null;
    }

    prevCodeRef.current = code;
    prevResetKeyRef.current = resetKey;
  }, [code, resetKey]);

  useEffect(() => {
    currentCodeRef.current = code;
    if (revealedChars > code.length) {
      setRevealedChars(code.length);
    }
  }, [code, revealedChars]);

  useEffect(() => {
    if (!isNewMessage || !isStreaming || liveStream) {
      setDisplayedCode(code);
      setRevealedChars(code.length);
    }
  }, [code, isNewMessage, isStreaming, liveStream]);

  useEffect(() => {
    if (!isNewMessage || !isStreaming || liveStream) {
      return;
    }

    let rafId: number;
    let lastTime: number | null = null;
    const delay = Math.max(10, speed / 2);

    const loop = (time: number) => {
      if (lastTime === null) {
        lastTime = time;
      }
      const elapsed = time - lastTime;
      
      if (elapsed >= delay) {
        lastTime = time - (elapsed % delay); // Keep cadence
        
        setRevealedChars((current) => {
          const target = currentCodeRef.current.length;
          if (current >= target) return current;

          const lag = target - current;
          const charStep = lag > 500 ? 15 : lag > 200 ? 8 : lag > 50 ? 3 : 1;
          return Math.min(current + charStep, target);
        });
      }
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [isNewMessage, isStreaming, liveStream, speed]);

  useEffect(() => {
    const targetCode = currentCodeRef.current;
    const nextVisibleCode = targetCode.slice(0, revealedChars);
    if (nextVisibleCode !== displayedCode) {
      setDisplayedCode(nextVisibleCode);
    }
  }, [revealedChars, displayedCode]);

  useEffect(() => {
    if (!followStreamScrollRef.current) return;

    const frame = window.requestAnimationFrame(() => {
      scrollToLatest("auto");
    });

    return () => window.cancelAnimationFrame(frame);
  }, [displayedCode, scrollToLatest]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const el = scrollContainerRef.current;
      if (el) syncFadesFromScroller(el);
    });

    return () => window.cancelAnimationFrame(frame);
  }, [displayedCode, isStreaming, syncFadesFromScroller]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const el = scrollContainerRef.current;
      if (el) syncFadesFromScroller(el);
    });

    return () => window.cancelAnimationFrame(frame);
  }, [displayedCode, isStreaming, syncFadesFromScroller]);

  const handleNestedWheel = useCallback(
    (event: React.WheelEvent<HTMLDivElement>) => {
      const element = scrollContainerRef.current;
      if (!element) return;

      const deltaY = event.deltaY;
      if (deltaY === 0) return;

      const scrollingDown = deltaY > 0;
      const canScrollDown =
        element.scrollTop + element.clientHeight < element.scrollHeight - 1;
      const canScrollUp = element.scrollTop > 0;
      const canConsume = scrollingDown ? canScrollDown : canScrollUp;

      if (canConsume) {
        event.stopPropagation();
      }
    },
    [],
  );

  useEffect(() => {
    if (!onRenderCompleteRef.current) return;
    if (isStreaming) return;
    if (!code) return;
    if (displayedCode !== code) return;

    const renderKey = getCodeRenderKey(resetKey, code);
    if (notifiedCompleteKeyRef.current === renderKey) return;

    notifiedCompleteKeyRef.current = renderKey;
    onRenderCompleteRef.current();
  }, [code, displayedCode, isStreaming, resetKey]);

  const renderedCode = useMemo(() => {
    if (!displayedCode) {
      return isStreaming ? <StreamingCursor /> : null;
    }

    const hasTrailingNewline = displayedCode.endsWith("\n");
    const lines = displayedCode.split("\n");
    const result: React.ReactNode[] = [];
    let visualLineNumber = 1;

    for (let lineIdx = 0; lineIdx < lines.length; lineIdx += 1) {
      const line = lines[lineIdx];
      const isLastLine = lineIdx === lines.length - 1;
      const isLastLineWithNewline = isLastLine && hasTrailingNewline;
      const tokens = highlightPineScript(line);

      result.push(
        <div
          key={`line-${lineIdx}`}
            style={{
              lineHeight: "1.6",
              minHeight: "1.6em",
              display: "grid",
              gridTemplateColumns: "44px 1fr",
              alignItems: "start",
            }}
          >
            <span
              style={{
                color: "#6B7280",
                userSelect: "none",
                textAlign: "right",
                paddingRight: "12px",
                letterSpacing: "0.2px",
                borderRight: "1px solid rgba(107, 114, 128, 0.24)",
                marginRight: "12px",
              }}
            >
              {visualLineNumber}
            </span>
            <span>
              {tokens.length > 0 ? (
                <>
                  {tokens.map((token, tokenIndex) => (
                    <span
                      key={`line-${lineIdx}-token-${tokenIndex}`}
                      style={{
                        color: getTokenColor(token.type, token.text),
                        letterSpacing: "0.3px",
                      }}
                    >
                      {token.text}
                    </span>
                  ))}
                  {isStreaming &&
                    isLastLine &&
                    !isLastLineWithNewline && (
                      <span className="inline-block">
                        <StreamingCursor />
                      </span>
                    )}
                </>
              ) : (
                <>
                  {isStreaming &&
                    isLastLine &&
                    !isLastLineWithNewline && (
                      <span className="inline-block">
                        <StreamingCursor />
                      </span>
                    )}
                  {!isStreaming && (
                    <span style={{ color: "#FFFFFF", letterSpacing: "0.3px" }}>
                      {"\u00A0"}
                    </span>
                  )}
                </>
              )}
            </span>
          </div>,
        );

        visualLineNumber += 1;

      if (isStreaming && isLastLineWithNewline) {
        result.push(
          <div
            key={`line-${lineIdx}-cursor`}
            style={{
              lineHeight: "1.6",
              minHeight: "1.6em",
              display: "grid",
              gridTemplateColumns: "44px 1fr",
              alignItems: "start",
            }}
          >
            <span
              style={{
                color: "#6B7280",
                userSelect: "none",
                textAlign: "right",
                paddingRight: "12px",
                letterSpacing: "0.2px",
                borderRight: "1px solid rgba(107, 114, 128, 0.24)",
                marginRight: "12px",
              }}
            >
              {visualLineNumber}
            </span>
            <span className="inline-block">
              <StreamingCursor />
            </span>
          </div>,
        );
      }
    }

    return result;
  }, [displayedCode, isStreaming]);

  const visibleCodeRows = useMemo(() => {
    if (!displayedCode) return MIN_CODE_ROWS;
    const rowCount = Math.max(displayedCode.split("\n").length, 1);
    return Math.min(Math.max(rowCount, MIN_CODE_ROWS), MAX_CODE_ROWS);
  }, [displayedCode]);

  const codeViewportHeightPx =
    visibleCodeRows * CODE_ROW_HEIGHT_PX + CODE_VERTICAL_PADDING_PX;

  return (
    <div
      className="relative overflow-hidden rounded-lg"
      style={{ height: `${codeViewportHeightPx}px` }}
    >
      <div
        ref={scrollContainerRef}
        className="code-scroll-container code-scrollbar h-full overflow-y-auto overflow-x-hidden"
        style={{
          scrollbarGutter: "stable",
          overscrollBehaviorY: "auto",
          scrollBehavior: "auto",
        }}
        onWheel={handleNestedWheel}
        onScroll={(event) => {
          const element = event.currentTarget;
          const isAtBottom = getIsAtBottom(element);
          followStreamScrollRef.current = isAtBottom;
          setAtCodeBottom(isAtBottom);
          syncFadesFromScroller(element);
        }}
      >
        <div ref={measuredContainerRef} className="min-w-max">
          <code
            style={{
              display: "block",
              minHeight: "100%",
              contain: "layout style paint",
              willChange: isStreaming ? "contents" : "auto",
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
              transform: "translateZ(0)",
              WebkitTransform: "translateZ(0)",
              paddingTop: "1em",
              paddingLeft: "0.5em",
              paddingRight: "0.9em",
              paddingBottom: isStreaming ? "3.2em" : "1em",
              boxSizing: "border-box",
              lineHeight: "1.6",
              letterSpacing: "0.3px",
              minWidth: "max-content",
            }}
          >
            <div
              style={{
                display: "block",
                whiteSpace: "pre",
                wordBreak: "normal",
                minWidth: "100%",
                width: "max-content",
              }}
            >
              {renderedCode}
            </div>
          </code>
        </div>
      </div>

      <motion.div
        className="pointer-events-none absolute inset-x-0 top-0 h-8 bg-gradient-to-b from-[#2a2a2a] via-[#2a2a2a]/90 to-transparent"
        animate={{ opacity: showTopFade ? 1 : 0 }}
        transition={{ duration: 0.18, ease: "easeOut" }}
      />

      <motion.div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#2a2a2a] via-[#2a2a2a]/92 to-transparent"
        animate={{ opacity: showBottomFade ? 1 : 0 }}
        transition={{ duration: 0.18, ease: "easeOut" }}
      />

      {isStreaming && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center bg-gradient-to-t from-[#2a2a2a] via-[#2a2a2a]/92 to-transparent px-4 pb-3 pt-8">
          <motion.button
            type="button"
            onClick={() => scrollToLatest("cta")}
            className="pointer-events-auto inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/6 px-3 py-1.5 text-[11px] text-white/80 backdrop-blur-sm transition hover:border-white/20 hover:bg-white/10 hover:text-white"
            animate={{ opacity: atCodeBottom ? 0.72 : 1 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            aria-label="Scroll to latest generated line"
          >
            {[0, 1, 2].map((dot) => (
              <motion.span
                key={dot}
                className="h-1.5 w-1.5 rounded-full bg-current"
                animate={{
                  y: [0, -2.5, 0],
                  opacity: [0.45, 1, 0.45],
                  scale: [0.92, 1, 0.92],
                }}
                transition={{
                  duration: 0.9,
                  ease: "easeInOut",
                  repeat: Infinity,
                  delay: dot * 0.14,
                }}
              />
            ))}
          </motion.button>
        </div>
      )}

    </div>
  );
};
