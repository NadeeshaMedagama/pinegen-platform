"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  FloatingSupportChatBox,
  type FloatingSupportChatBoxProps,
} from "./FloatingSupportChatBox";
import { FloatingSupportChatButton } from "./FloatingSupportChatButton";

export interface FloatingSupportChatPortalProps {
  effectiveShowButton: boolean;
  isOpen: boolean;
  onClose: () => void;
  chatOpen: boolean;
  setChatOpen: React.Dispatch<React.SetStateAction<boolean>>;
  hasNewMessages: boolean;
  effectiveVariant: "landing" | "dashboard";
  isAppRoute: boolean;
  router: { push: (href: string) => void };
  supportHref: string;
  chatBoxProps: Omit<
    FloatingSupportChatBoxProps,
    "open" | "onClose" | "onOpenFullPage"
  >;
}

export function FloatingSupportChatPortal({
  effectiveShowButton,
  isOpen,
  onClose,
  chatOpen,
  setChatOpen,
  hasNewMessages,
  effectiveVariant,
  isAppRoute,
  router,
  supportHref,
  chatBoxProps,
}: FloatingSupportChatPortalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  if (!effectiveShowButton) {
    return (
      <FloatingSupportChatBox
        open={isOpen}
        onClose={onClose}
        onOpenFullPage={() => window.open(supportHref, '_blank')}
        {...chatBoxProps}
      />
    );
  }

  let buttonContainer = document.getElementById(
    "floating-chat-button-container",
  );
  if (!buttonContainer) {
    buttonContainer = document.createElement("div");
    buttonContainer.id = "floating-chat-button-container";
    buttonContainer.style.cssText = `
      position: fixed !important;
      top: 0 !important;
      left: 0 !important;
      width: 100% !important;
      height: 100% !important;
      pointer-events: none !important;
      z-index: 100001 !important;
      transform: translateZ(0) !important;
    `;
    document.body.appendChild(buttonContainer);
  }

  return createPortal(
    <>
      <FloatingSupportChatButton
        onClick={() => setChatOpen(!chatOpen)}
        open={chatOpen}
        hasNewMessages={hasNewMessages}
        variant={effectiveVariant}
        isAppRoute={isAppRoute}
      />
      <FloatingSupportChatBox
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        onOpenFullPage={() => window.open(supportHref, '_blank')}
        {...chatBoxProps}
      />
    </>,
    buttonContainer,
  );
}
