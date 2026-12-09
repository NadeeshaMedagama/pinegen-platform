'use client';

import React, { useState, useRef, useEffect } from 'react';
import Image from 'next/image';

interface LazyYouTubePlayerProps {
  videoId: string;
  title?: string;
  className?: string;
  autoplay?: boolean;
  muted?: boolean;
  controls?: boolean;
  loop?: boolean;
  onReady?: (player: any) => void;
  onStateChange?: (event: any) => void;
  onPlayerReady?: (player: any) => void;
}

declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}

const LazyYouTubePlayer: React.FC<LazyYouTubePlayerProps> = ({
  videoId,
  title = 'YouTube Video',
  className = '',
  autoplay = false,
  muted = true,
  controls = false,
  loop = false,
  onReady,
  onStateChange,
  onPlayerReady,
}) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isAPIReady, setIsAPIReady] = useState(false);
  const [player, setPlayer] = useState<unknown>(null);
  const playerRef = useRef<HTMLDivElement>(null);
  const thumbnailUrl = `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;

  // Load YouTube API when needed
  useEffect(() => {
    if (isLoaded && typeof window !== 'undefined' && !window.YT) {
      const tag = document.createElement('script');
      tag.src = process.env.NEXT_PUBLIC_YOUTUBE_API_URL || 'https://www.youtube.com/iframe_api';
      tag.async = true;
      const firstScriptTag = document.getElementsByTagName('script')[0];
      firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag);

      window.onYouTubeIframeAPIReady = () => {
        setIsAPIReady(true);
      };
    } else if (window?.YT) {
      setIsAPIReady(true);
    }
  }, [isLoaded]);

  // Initialize player when API is ready
  useEffect(() => {
    if (isLoaded && isAPIReady && playerRef.current && !player) {
      const ytPlayer = new window.YT.Player(playerRef.current, {
        videoId: videoId,
        width: '100%',
        height: '100%',
        playerVars: {
          autoplay: autoplay ? 1 : 0,
          mute: muted ? 1 : 0,
          controls: controls ? 1 : 0,
          modestbranding: 1,
          rel: 0,
          showinfo: 0,
          loop: loop ? 1 : 0,
          playlist: loop ? videoId : undefined,
        },
        events: {
          onReady: (event: any) => {
            setPlayer(event.target);
            if (muted) {
              event.target.mute();
            }
            if (autoplay) {
              event.target.playVideo();
            }
            onReady?.(event.target);
            onPlayerReady?.(event.target);
          },
          onStateChange: (event: any) => {
            onStateChange?.(event);
          },
        },
      });
    }
  }, [isLoaded, isAPIReady, videoId, autoplay, muted, controls, loop, player, onReady, onStateChange]);

  const handleLoadVideo = () => {
    setIsLoaded(true);
  };

  if (!isLoaded) {
    return (
      <div className={`relative cursor-pointer group ${className}`} onClick={handleLoadVideo}>
        {/* Thumbnail Image */}
        <div className="relative w-full h-full">
          <Image
            src={thumbnailUrl}
            alt={title}
            fill
            className="object-cover rounded-lg"
            sizes="(max-width: 768px) 100%, (max-width: 1200px) 50%, 33%"
            priority={false}
          />
          
          {/* Dark overlay */}
          <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors duration-300 rounded-lg"></div>
          
          {/* Play button overlay */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="relative">
              {/* Outer ring with animation */}
              <div className="w-20 h-20 bg-red-600/90 backdrop-blur-sm rounded-full flex items-center justify-center border-2 border-white/30 group-hover:scale-110 transition-transform duration-300">
                {/* YouTube play icon */}
                <svg 
                  className="w-8 h-8 text-white ml-1" 
                  fill="currentColor" 
                  viewBox="0 0 24 24"
                >
                  <path d="M8 5v14l11-7z"/>
                </svg>
              </div>
              
              {/* Animated pulse ring */}
              <div className="absolute inset-0 w-20 h-20 border-2 border-red-500/50 rounded-full animate-ping"></div>
            </div>
          </div>
          
          {/* "Click to play" text */}
          <div className="absolute bottom-4 left-4 right-4">
            <div className="bg-black/60 backdrop-blur-sm rounded-lg px-3 py-2 text-white text-sm font-medium">
              <div className="flex items-center space-x-2">
                <svg className="w-4 h-4 text-red-500" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M23.498 6.186a2.999 2.999 0 00-2.115-2.115C19.505 3.546 12 3.546 12 3.546s-7.505 0-9.383.525A2.999 2.999 0 00.502 6.186C0 8.064 0 12 0 12s0 3.936.502 5.814a2.999 2.999 0 002.115 2.115c1.878.525 9.383.525 9.383.525s7.505 0 9.383-.525a2.999 2.999 0 002.115-2.115C24 15.936 24 12 24 12s0-3.936-.502-5.814z"/>
                  <path fill="white" d="M9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                </svg>
                <span>Click to play demo</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative ${className}`}>
      {/* Loading state */}
      {!player && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-900 rounded-lg">
          <div className="flex flex-col items-center space-y-3">
            <div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
            <span className="text-white/70 text-sm">Loading video...</span>
          </div>
        </div>
      )}
      
      {/* YouTube Player Container */}
      <div
        ref={playerRef}
        className="w-full h-full"
      />
    </div>
  );
};

export default LazyYouTubePlayer;
