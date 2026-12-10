"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { LazyMotion, domAnimation, m, AnimatePresence } from "framer-motion";
import { X, ZoomIn, ZoomOut, RotateCcw } from "lucide-react";

interface ImageZoomModalProps {
  src: string;
  alt: string;
  onClose: () => void;
  cropTop?: number;
  cropBottom?: number;
}

const MIN_SCALE = 1;
const MAX_SCALE = 5;
const MOBILE_MAX_SCALE = 3;
const DOUBLE_TAP_DELAY = 300;
const ZOOM_STEP = 0.5;

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

const ImageZoomModal: React.FC<ImageZoomModalProps> = ({
  src,
  alt,
  onClose,
  cropTop = 0,
  cropBottom = 0,
}) => {
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLDivElement>(null);
  const dragStart = useRef({ x: 0, y: 0 });
  const positionRef = useRef({ x: 0, y: 0 });
  const scaleRef = useRef(1);
  const lastPinchDist = useRef<number | null>(null);
  const lastPinchMidpoint = useRef<{ x: number; y: number } | null>(null);
  const pinchOriginScale = useRef(1);
  const lastTapTime = useRef(0);
  const lastTapPos = useRef({ x: 0, y: 0 });
  const animFrameRef = useRef<number | null>(null);
  const isAnimating = useRef(false);

  useEffect(() => {
    setIsMounted(true);

    const updateViewport = () => {
      setIsMobileViewport(window.innerWidth < 768);
    };

    updateViewport();
    window.addEventListener("resize", updateViewport, { passive: true });

    return () => {
      window.removeEventListener("resize", updateViewport);
    };
  }, []);

  useEffect(() => {
    if (!isMounted) return;

    const { body, documentElement } = document;
    const previousBodyOverflow = body.style.overflow;
    const previousBodyTouchAction = body.style.touchAction;
    const previousHtmlOverflow = documentElement.style.overflow;
    const previousHtmlTouchAction = documentElement.style.touchAction;

    body.style.overflow = "hidden";
    body.style.touchAction = "none";
    documentElement.style.overflow = "hidden";
    documentElement.style.touchAction = "none";

    return () => {
      body.style.overflow = previousBodyOverflow;
      body.style.touchAction = previousBodyTouchAction;
      documentElement.style.overflow = previousHtmlOverflow;
      documentElement.style.touchAction = previousHtmlTouchAction;
    };
  }, [isMounted]);

  const maxScale = isMobileViewport ? MOBILE_MAX_SCALE : MAX_SCALE;

  useEffect(() => {
    positionRef.current = position;
  }, [position]);

  useEffect(() => {
    scaleRef.current = scale;
  }, [scale]);

  const clampPosition = useCallback((pos: { x: number; y: number }, s: number) => {
    if (!containerRef.current) return pos;
    const { width: cw, height: ch } = containerRef.current.getBoundingClientRect();
    const maxX = Math.max(0, ((s - 1) * cw) / 2);
    const maxY = Math.max(0, ((s - 1) * ch) / 2);

    return {
      x: Math.min(maxX, Math.max(-maxX, pos.x)),
      y: Math.min(maxY, Math.max(-maxY, pos.y)),
    };
  }, []);

  const animateTo = useCallback(
    (toScale: number, toPos: { x: number; y: number }, duration = 350) => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);

      const startScale = scaleRef.current;
      const startPos = { ...positionRef.current };
      const startTime = performance.now();

      const step = (now: number) => {
        const elapsed = now - startTime;
        const t = Math.min(elapsed / duration, 1);
        const easedT = easeOutCubic(t);

        const newScale = startScale + (toScale - startScale) * easedT;
        const newPos = {
          x: startPos.x + (toPos.x - startPos.x) * easedT,
          y: startPos.y + (toPos.y - startPos.y) * easedT,
        };

        scaleRef.current = newScale;
        positionRef.current = newPos;
        setScale(newScale);
        setPosition(newPos);

        if (t < 1) {
          animFrameRef.current = requestAnimationFrame(step);
        } else {
          isAnimating.current = false;
        }
      };

      isAnimating.current = true;
      animFrameRef.current = requestAnimationFrame(step);
    },
    []
  );

  const handleReset = useCallback(() => {
    animateTo(1, { x: 0, y: 0 });
  }, [animateTo]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "+" || e.key === "=") {
        const next = Math.min(maxScale, scaleRef.current + ZOOM_STEP);
        animateTo(next, clampPosition(positionRef.current, next));
      }
      if (e.key === "-") {
        const next = Math.max(MIN_SCALE, scaleRef.current - ZOOM_STEP);
        animateTo(next, clampPosition(positionRef.current, next));
      }
      if (e.key === "0") handleReset();
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, animateTo, clampPosition, handleReset, maxScale]);

  useEffect(() => {
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      const container = containerRef.current;
      if (!container) return;

      const target = e.target;
      if (!(target instanceof Node) || !container.contains(target)) return;

      e.preventDefault();
      const delta = -e.deltaY;
      const factor = Math.sign(delta) * Math.pow(Math.abs(delta) / 100, 0.8) * 0.4;
      const next = Math.min(maxScale, Math.max(MIN_SCALE, scaleRef.current + factor));
      const clamped = clampPosition(positionRef.current, next);

      setScale(next);
      setPosition(clamped);
      scaleRef.current = next;
      positionRef.current = clamped;
    };

    window.addEventListener("wheel", handleWheel, { passive: false });

    return () => {
      window.removeEventListener("wheel", handleWheel);
    };
  }, [clampPosition, maxScale]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (scaleRef.current <= 1) return;
    e.preventDefault();
    setIsDragging(true);
    dragStart.current = {
      x: e.clientX - positionRef.current.x,
      y: e.clientY - positionRef.current.y,
    };
  }, []);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!isDragging) return;
      const raw = {
        x: e.clientX - dragStart.current.x,
        y: e.clientY - dragStart.current.y,
      };
      const clamped = clampPosition(raw, scaleRef.current);
      setPosition(clamped);
      positionRef.current = clamped;
    },
    [isDragging, clampPosition]
  );

  const handleMouseUp = useCallback(() => setIsDragging(false), []);

  const handleTouchStart = useCallback(
    (e: React.TouchEvent) => {
      if (e.touches.length === 1) {
        const touch = e.touches[0];
        const now = Date.now();
        const tapPos = { x: touch.clientX, y: touch.clientY };

        if (now - lastTapTime.current < DOUBLE_TAP_DELAY) {
          if (scaleRef.current > 1.1) {
            animateTo(1, { x: 0, y: 0 });
          } else {
            animateTo(Math.min(2.5, maxScale), { x: 0, y: 0 });
          }
          lastTapTime.current = 0;
          return;
        }

        lastTapTime.current = now;
        lastTapPos.current = tapPos;
        dragStart.current = {
          x: touch.clientX - positionRef.current.x,
          y: touch.clientY - positionRef.current.y,
        };
        setIsDragging(true);
      }

      if (e.touches.length === 2) {
        const dx = e.touches[1].clientX - e.touches[0].clientX;
        const dy = e.touches[1].clientY - e.touches[0].clientY;
        lastPinchDist.current = Math.hypot(dx, dy);
        lastPinchMidpoint.current = {
          x: (e.touches[0].clientX + e.touches[1].clientX) / 2,
          y: (e.touches[0].clientY + e.touches[1].clientY) / 2,
        };
        pinchOriginScale.current = scaleRef.current;
        setIsDragging(false);
      }
    },
    [animateTo, maxScale]
  );

  const handleTouchMove = useCallback(
    (e: React.TouchEvent) => {
      if (e.touches.length === 1 && isDragging) {
        const touch = e.touches[0];
        const raw = {
          x: touch.clientX - dragStart.current.x,
          y: touch.clientY - dragStart.current.y,
        };
        const clamped = clampPosition(raw, scaleRef.current);
        setPosition(clamped);
        positionRef.current = clamped;
      }

      if (e.touches.length === 2 && lastPinchDist.current !== null) {
        const dx = e.touches[1].clientX - e.touches[0].clientX;
        const dy = e.touches[1].clientY - e.touches[0].clientY;
        const dist = Math.hypot(dx, dy);
        const ratio = dist / lastPinchDist.current;
        const linearScale = scaleRef.current * ratio;
        const damped =
          linearScale < 1
            ? MIN_SCALE + (linearScale - MIN_SCALE) * 0.5
            : linearScale > maxScale
              ? maxScale - (maxScale - linearScale) * 0.3
              : linearScale;
        const next = Math.min(maxScale, Math.max(MIN_SCALE, damped));
        const clamped = clampPosition(positionRef.current, next);

        setScale(next);
        setPosition(clamped);
        scaleRef.current = next;
        positionRef.current = clamped;
        lastPinchDist.current = dist;
      }
    },
    [isDragging, clampPosition, maxScale]
  );

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      if (e.touches.length < 2) {
        lastPinchDist.current = null;
        lastPinchMidpoint.current = null;
      }

      if (e.touches.length === 0) {
        setIsDragging(false);
        if (scaleRef.current < 1) {
          animateTo(1, { x: 0, y: 0 });
        }
      }
    },
    [animateTo]
  );

  const handleZoomIn = () => {
    const next = Math.min(maxScale, scaleRef.current + ZOOM_STEP);
    animateTo(next, clampPosition(positionRef.current, next));
  };

  const handleZoomOut = () => {
    const next = Math.max(MIN_SCALE, scaleRef.current - ZOOM_STEP);
    const pos = next === 1 ? { x: 0, y: 0 } : clampPosition(positionRef.current, next);
    animateTo(next, pos);
  };

  const zoomPercent = Math.round(scale * 100);
  const imageBounds = {
    maxWidth: isMobileViewport ? "96vw" : "90vw",
    maxHeight: isMobileViewport ? "90dvh" : "85vh",
  };

  if (!isMounted) return null;

  return createPortal(
    <LazyMotion features={domAnimation}>
    <AnimatePresence>
      <m.div
        className="fixed inset-0 z-[100200] flex items-center justify-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        style={{ background: "rgba(0,0,0,0.85)" }}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <m.div
          initial={{ scale: 0.88, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.88, opacity: 0 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="relative flex h-full w-full items-center justify-center"
          onClick={(e) => e.stopPropagation()}
        >
          <div
            ref={containerRef}
            className="relative flex h-full w-full items-center justify-center overflow-hidden select-none"
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            style={{
              cursor: scale > 1 ? (isDragging ? "grabbing" : "grab") : "default",
              touchAction: "none",
            }}
            tabIndex={-1}
            onContextMenu={(e) => e.preventDefault()}
          >
            <div
              ref={imageRef}
              style={{
                transform: `translate3d(${position.x}px, ${position.y}px, 0) scale(${scale})`,
                transformOrigin: "center center",
                transition: isDragging ? "none" : undefined,
                maxWidth: imageBounds.maxWidth,
                maxHeight: imageBounds.maxHeight,
                backfaceVisibility: "hidden",
                WebkitBackfaceVisibility: "hidden",
              }}
            >
              <img
                src={src}
                alt={alt}
                draggable={false}
                style={{
                  ...imageBounds,
                  width: "auto",
                  height: "auto",
                  display: "block",
                  objectFit: "contain",
                  borderRadius: "12px",
                  pointerEvents: "none",
                  userSelect: "none",
                  ...(cropTop || cropBottom
                    ? {
                        clipPath: `inset(${cropTop}px 0 ${cropBottom}px 0)`,
                        marginTop: `-${cropTop}px`,
                        marginBottom: `-${cropBottom}px`,
                      }
                    : {}),
                }}
              />
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close zoom modal"
            className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full transition-all duration-200"
            style={{
              background: "rgba(255,255,255,0.08)",
              border: "1px solid rgba(255,255,255,0.15)",
              color: "#fff",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "rgba(255,255,255,0.18)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "rgba(255,255,255,0.08)";
            }}
          >
            <X className="size-5" />
          </button>

          <div
            className="absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full px-4 py-2"
            style={{
              background: "rgba(20,20,20,0.85)",
              border: "1px solid rgba(255,255,255,0.12)",
              backdropFilter: "blur(12px)",
            }}
          >
            <button
              onClick={handleZoomOut}
              disabled={scale <= MIN_SCALE}
              aria-label="Zoom out"
              className="flex h-8 w-8 items-center justify-center rounded-full transition-all duration-150"
              style={{
                color: scale <= MIN_SCALE ? "rgba(255,255,255,0.25)" : "#fff",
                background: "transparent",
              }}
            >
              <ZoomOut className="size-4" />
            </button>

            <span
              className="min-w-[46px] text-center font-mono text-xs tabular-nums"
              style={{ color: "rgba(255,255,255,0.75)" }}
            >
              {zoomPercent}%
            </span>

            <button
              onClick={handleZoomIn}
              disabled={scale >= maxScale}
              aria-label="Zoom in"
              className="flex h-8 w-8 items-center justify-center rounded-full transition-all duration-150"
              style={{
                color: scale >= maxScale ? "rgba(255,255,255,0.25)" : "#fff",
                background: "transparent",
              }}
            >
              <ZoomIn className="size-4" />
            </button>

            <div
              className="mx-1 h-5 w-px"
              style={{ background: "rgba(255,255,255,0.15)" }}
            />

            <button
              onClick={handleReset}
              disabled={scale === 1 && position.x === 0 && position.y === 0}
              aria-label="Reset zoom"
              className="flex h-8 w-8 items-center justify-center rounded-full transition-all duration-150"
              style={{
                color:
                  scale === 1 && position.x === 0 && position.y === 0
                    ? "rgba(255,255,255,0.25)"
                    : "#fff",
                background: "transparent",
              }}
            >
              <RotateCcw className="size-4" />
            </button>
          </div>
        </m.div>
      </m.div>
    </AnimatePresence>
    </LazyMotion>,
    document.body
  );
};

export default ImageZoomModal;
