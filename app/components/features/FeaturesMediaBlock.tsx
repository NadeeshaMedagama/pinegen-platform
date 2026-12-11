import React from "react";
import Image from "next/image";
import { CustomVideoPlayer } from "./ui/CustomVideoPlayer";

interface FeaturesMediaBlockProps {
  imageUrl?: string;
  videoUrl?: string;
  mediaCaption?: string;
  altText?: string;
}

export function FeaturesMediaBlock({
  imageUrl,
  videoUrl,
  mediaCaption,
  altText,
}: FeaturesMediaBlockProps) {
  if (!imageUrl && !videoUrl) return null;

  // Placeholder mode for video
  if (videoUrl === "placeholder") {
    return (
      <div className="w-full max-w-5xl mx-auto mt-2 mb-8 rounded-2xl overflow-hidden bg-[#262626] border border-white/5 aspect-video flex items-center justify-center shadow-xl">
         {/* Blank space for video as requested */}
      </div>
    );
  }

  return (
    <div className="w-full max-w-5xl mx-auto mt-2 mb-8 rounded-2xl overflow-hidden bg-[#2D2C2C]/50 border border-white/5 shadow-xl">
      {videoUrl ? (
        <CustomVideoPlayer src={videoUrl} poster={imageUrl} />
      ) : imageUrl ? (
        <div className="relative w-full aspect-video">
          <Image
            src={imageUrl}
            alt={altText || mediaCaption || "Feature media"}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 100vw, 1000px"
          />
        </div>
      ) : null}
      {mediaCaption && (
        <div className="p-3 bg-[#1E1E1E] text-center text-sm text-[#A0A0A0]">
          {mediaCaption}
        </div>
      )}
    </div>
  );
}
