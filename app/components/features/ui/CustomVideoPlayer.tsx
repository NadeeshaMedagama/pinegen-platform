"use client";

import React, { useRef, useState, useEffect, useCallback, useMemo } from "react";

interface CustomVideoPlayerProps {
  src: string;
  poster?: string;
}

export function CustomVideoPlayer({ src, poster }: CustomVideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [isNearViewport, setIsNearViewport] = useState(false);
  const [isInViewport, setIsInViewport] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [isWaiting, setIsWaiting] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [isHovering, setIsHovering] = useState(false);

  const userPausedRef = useRef(false);

  const playPromiseRef = useRef<Promise<void> | null>(null);


  const formattedSrc = useMemo(() => {
    if (!src) return "";
    if (src.includes("#")) return src;
    return `${src}#t=0.001`;
  }, [src]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof window === "undefined" || !("IntersectionObserver" in window)) {
      setIsNearViewport(true);
      setIsInViewport(true);
      return;
    }

    const nearObserver = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting) {
          setIsNearViewport(true);
        }
      },
      {
        rootMargin: "350px 0px 350px 0px",
        threshold: 0,
      }
    );

    nearObserver.observe(el);

    return () => {
      nearObserver.disconnect();
    };
  }, []);


  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof window === "undefined" || !("IntersectionObserver" in window)) {
      return;
    }

    const viewObserver = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        setIsInViewport(entry.isIntersecting);
      },
      {
        rootMargin: "0px 0px 0px 0px",
        threshold: 0.25,
      }
    );

    viewObserver.observe(el);

    return () => {
      viewObserver.disconnect();
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !isNearViewport) return;

    video.muted = isMuted;
    video.defaultMuted = isMuted;
    video.playsInline = true;

    if (isInViewport) {
      if (!userPausedRef.current) {
        const promise = video.play();
        if (promise !== undefined) {
          playPromiseRef.current = promise;
          promise
            .then(() => {
              setIsPlaying(true);
              setIsWaiting(false);
            })
            .catch((err) => {
              if (err?.name !== "AbortError") {
                console.warn("Autoplay interrupted or prevented:", err);
              }
              setIsPlaying(false);
              setIsWaiting(false);
            });
        }
      }
    } else {

      if (!video.paused) {
        if (playPromiseRef.current) {
          playPromiseRef.current
            .then(() => {
              video.pause();
              setIsPlaying(false);
              setIsWaiting(false);
            })
            .catch(() => {
              video.pause();
              setIsPlaying(false);
              setIsWaiting(false);
            });
        } else {
          video.pause();
          setIsPlaying(false);
          setIsWaiting(false);
        }
      }
    }
  }, [isInViewport, isNearViewport, isMuted]);

  const togglePlay = useCallback((e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }

    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      userPausedRef.current = false;
      const promise = video.play();
      if (promise !== undefined) {
        playPromiseRef.current = promise;
        promise
          .then(() => {
            setIsPlaying(true);
            setIsWaiting(false);
          })
          .catch((err) => {
            if (err?.name !== "AbortError") console.error(err);
          });
      }
    } else {
      userPausedRef.current = true;
      video.pause();
      setIsPlaying(false);
      setIsWaiting(false);
    }
  }, []);

  const toggleMute = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const video = videoRef.current;
    if (video) {
      video.muted = !isMuted;
    }
    setIsMuted(!isMuted);
  }, [isMuted]);

  return (
    <div
      ref={containerRef}
      className="relative w-full aspect-video bg-[#1a1a1a] flex items-center justify-center overflow-hidden group cursor-pointer select-none"
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
      onClick={togglePlay}
      onContextMenu={(e) => e.preventDefault()}
    >

      <video
        suppressHydrationWarning
        ref={videoRef}
        src={isNearViewport ? formattedSrc : undefined}
        poster={poster}
        muted={isMuted}
        loop
        playsInline
        preload={isNearViewport ? "metadata" : "none"}
        controlsList="nodownload noplaybackrate"
        disablePictureInPicture
        onContextMenu={(e) => e.preventDefault()}
        className="w-full h-full object-cover pointer-events-none"
        onPlay={() => {
          setIsPlaying(true);
          setIsWaiting(false);
        }}
        onPause={() => setIsPlaying(false)}
        onWaiting={() => {
          if (isInViewport) setIsWaiting(true);
        }}
        onPlaying={() => setIsWaiting(false)}
        onCanPlay={() => setIsWaiting(false)}
        onError={() => {
          if (isNearViewport) {
            setHasError(true);
            setIsWaiting(false);
          }
        }}
      />


      {isWaiting && isInViewport && !hasError && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/20 backdrop-blur-[2px] pointer-events-none">
          <svg className="w-10 h-10 text-white/80 animate-spin" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        </div>
      )}


      {hasError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 text-white">
          <svg className="w-10 h-10 mb-3 text-red-500/80" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span className="text-sm font-medium">Failed to load video</span>
        </div>
      )}


      {!isPlaying && !isWaiting && !hasError && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/20 transition-opacity duration-300 pointer-events-none">
          <div className="w-16 h-16 flex items-center justify-center rounded-full bg-black/50 backdrop-blur-md text-white border border-white/20 transition-transform group-hover:scale-105 shadow-lg">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
              <path d="M8 5.14v13.72a1 1 0 001.5.86l11-6.86a1 1 0 000-1.72l-11-6.86A1 1 0 008 5.14z" />
            </svg>
          </div>
        </div>
      )}

      {/* Controls bar (Bottom) */}
      <div
        className={`absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/90 via-black/40 to-transparent transition-opacity duration-300 flex items-center gap-4 ${isHovering || !isPlaying ? "opacity-100" : "opacity-0"
          }`}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={togglePlay}
          className="text-white/90 hover:text-white transition-colors focus:outline-none flex items-center justify-center w-8 h-8 rounded-full hover:bg-white/10"
          aria-label={isPlaying ? "Pause" : "Play"}
        >
          {isPlaying ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
              <path d="M6 5h4v14H6V5zm8 0h4v14h-4V5z" />
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
              <path d="M8 5v14l11-7L8 5z" />
            </svg>
          )}
        </button>

        <div className="flex-1" />

        <button
          onClick={toggleMute}
          className="text-white/90 hover:text-white transition-colors focus:outline-none flex items-center justify-center w-8 h-8 rounded-full hover:bg-white/10"
          aria-label={isMuted ? "Unmute" : "Mute"}
        >
          {isMuted ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
              <line x1="23" y1="9" x2="17" y2="15"></line>
              <line x1="17" y1="9" x2="23" y2="15"></line>
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}
