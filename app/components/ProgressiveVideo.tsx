'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';

interface ProgressiveVideoProps {
  posterSrc: string;
  videoSrc: string;
  className?: string;
  style?: React.CSSProperties;
}

export default function ProgressiveVideo({ posterSrc, videoSrc, className, style }: ProgressiveVideoProps) {
  const [showVideo, setShowVideo] = useState(false);
  const [videoLoaded, setVideoLoaded] = useState(false);

  useEffect(() => {
    // Delay video loading until after LCP
    const timer = setTimeout(() => {
      // Start loading video in background
      const video = document.createElement('video');
      video.src = videoSrc;
      video.preload = 'auto';
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      
      video.addEventListener('canplay', () => {
        setVideoLoaded(true);
        // Smooth transition to video after it's ready
        setTimeout(() => setShowVideo(true), 100);
      });
      
      video.load();
    }, 2000); // Wait 2 seconds after initial render

    return () => clearTimeout(timer);
  }, [videoSrc]);

  return (
    <div className="relative w-full h-full">
      {/* Always show poster initially for LCP */}
      <Image
        src={posterSrc}
        alt="Hero Background"
        fill
        priority
        fetchPriority="high"
        loading="eager"
        decoding="sync"
        className={`${className} transition-opacity duration-1000 ${showVideo ? 'opacity-0' : 'opacity-100'}`}
        style={style}
        sizes="100vw"
        quality={85}
      />
      
      {/* Show video when ready */}
      {videoLoaded && (
        <video
          src={videoSrc}
          autoPlay
          loop
          muted
          playsInline
          className={`${className} transition-opacity duration-1000 ${showVideo ? 'opacity-100' : 'opacity-0'}`}
          style={{
            ...style,
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
          }}
        >
          <source src={videoSrc} type="video/mp4" />
        </video>
      )}
    </div>
  );
}
