"use client";
import React, { useState, useEffect } from "react";
import { formatRichText } from "./RichTextFormatter";
import { StreamingCursor } from "./StreamingCursor";

interface TypewriterTextProps {
  text: string;
  isStreaming: boolean;
  speed?: number;
  isNewMessage?: boolean; // If false, display immediately without typewriter (for old threads)
}

export const TypewriterText = ({
  text,
  isStreaming,
  speed = 20,
  isNewMessage = true, // Default to true for backward compatibility
}: TypewriterTextProps) => {
  const [displayedText, setDisplayedText] = useState("");
  const [currentIndex, setCurrentIndex] = useState(0);
  // If isNewMessage is false, ALWAYS display text immediately - NO typewriter effect
  useEffect(() => {
    if (!isNewMessage) {
      // For explain/consult/SMALL_TALK types, display text immediately (NO typewriter)
      setDisplayedText(text || "");
      setCurrentIndex((text || "").length);
      return;
    }
    
    // ONLY for code generation (isNewMessage=true): use typewriter effect
    if (!isStreaming) {
      // Streaming stopped, display full text
      setDisplayedText(text || "");
      setCurrentIndex((text || "").length);
    } else {
      // During streaming, reset for typewriter effect
      setDisplayedText("");
      setCurrentIndex(0);
    }
  }, [text, isStreaming, isNewMessage]);

  // Typewriter effect ONLY for code generation (isNewMessage=true AND isStreaming=true)
  useEffect(() => {
    // Completely skip typewriter if isNewMessage is false
    if (!isNewMessage) {
      return;
    }
    
    // Only show typewriter effect for new messages that are streaming
    if (!isStreaming) {
      return;
    }

    if (currentIndex < text.length) {
      const timer = setTimeout(() => {
        setDisplayedText(text.slice(0, currentIndex + 1));
        setCurrentIndex(currentIndex + 1);
      }, speed);

      return () => clearTimeout(timer);
    }
  }, [currentIndex, isStreaming, speed, text.length, isNewMessage]);

  // If isNewMessage is false, always use the full text directly
  const textToDisplay = !isNewMessage ? text : displayedText;

  return (
    <div className="space-y-2 break-words">
      {formatRichText(textToDisplay)}
      {/* Only show cursor when streaming AND typewriter is enabled (code generation) */}
      {isStreaming && isNewMessage && <StreamingCursor />}
    </div>
  );
};
