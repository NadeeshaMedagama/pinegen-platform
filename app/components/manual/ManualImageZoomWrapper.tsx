"use client";

import React, { useEffect, useRef, useState } from "react";
import ImageZoomModal from "@/app/components/landing/ImageZoomModal";

interface ManualImageZoomWrapperProps {
  children: React.ReactNode;
}

export default function ManualImageZoomWrapper({ children }: ManualImageZoomWrapperProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoomedImage, setZoomedImage] = useState<{ src: string; alt: string } | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Handle clicks to trigger zoom modal
    const handleImgClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const img = target.closest("img.zoom-processed") as HTMLImageElement | null;
      if (img) {
        setZoomedImage({ src: img.src, alt: img.alt || "PineGen AI" });
      }
    };

    container.addEventListener("click", handleImgClick);

    return () => {
      container.removeEventListener("click", handleImgClick);
    };
  }, []);

  return (
    <div ref={containerRef} className="w-full h-full">
      {children}
      {zoomedImage && (
        <ImageZoomModal
          src={zoomedImage.src}
          alt={zoomedImage.alt}
          onClose={() => setZoomedImage(null)}
        />
      )}
    </div>
  );
}
