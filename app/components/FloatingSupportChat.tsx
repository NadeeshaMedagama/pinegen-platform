"use client";

import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { io, Socket } from "socket.io-client";
import { logger } from "@/lib/logger";
import getConfig from "@/app/utils/config";
import { type SupportChatMessage } from "@/app/lib/supportChatUtils";
import { resolveSupportRoute } from "@/app/lib/supportRoute";
import { FloatingSupportChatPortal } from "./FloatingSupportChatPortal";

interface SupportChatProps {
  isOpen: boolean;
  onClose: () => void;
  variant?: "landing" | "dashboard";
  showButton?: boolean;
  sidebarCollapsed?: boolean;
  socketUrl?: string;
  socketPath?: string;
  onUnreadChange?: (hasUnread: boolean) => void;
}

export const FloatingSupportChat: React.FC<SupportChatProps> = ({
  isOpen,
  onClose,
  variant = "landing",
  showButton = true,
  sidebarCollapsed = false,
  socketUrl,
  socketPath = "/socket.io/",
  onUnreadChange,
}) => {
  const pathname = usePathname();

  const isAppRoute = pathname?.startsWith("/app");
  // Keep these flags in refs so socket event handlers don't capture stale values.
  const isAppRouteRef = useRef(isAppRoute);
  useEffect(() => {
    isAppRouteRef.current = isAppRoute;
  }, [isAppRoute]);

  const isOpenRef = useRef(isOpen);
  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  const effectiveVariant = isAppRoute ? "dashboard" : variant;
  const effectiveShowButton = isAppRoute ? false : showButton;
  const [chatOpen, setChatOpen] = useState(false);
  const chatOpenRef = useRef(chatOpen);

  useEffect(() => {
    chatOpenRef.current = chatOpen;
  }, [chatOpen]);

  const [hasNewMessages, setHasNewMessages] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("supportChatHasUnread") === "true";
    }
    return false;
  });

  useEffect(() => {
    onUnreadChange?.(hasNewMessages);
  }, [hasNewMessages, onUnreadChange]);

  const [soundEnabled, setSoundEnabled] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("chatSoundEnabled") !== "false";
    }
    return true;
  });
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const playSound = useCallback(() => {
    if (!soundEnabledRef.current) return;
    if (!audioRef.current && typeof window !== "undefined") {
      audioRef.current = new Audio("/sounds/chatSound.mp3");
      audioRef.current.volume = 0.35;
    }
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => { });
    }
  }, []);

  const toggleSound = () => {
    const newValue = !soundEnabled;
    setSoundEnabled(newValue);
    soundEnabledRef.current = newValue;
    localStorage.setItem("chatSoundEnabled", newValue.toString());
  };

  const [userEmail, setUserEmail] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem("chatUserEmail");
  });
  const [userId, setUserId] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem("chatUserId");
  });
  const [anonId, setAnonId] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    let anon = localStorage.getItem("anonChatId");
    if (!anon) {
      const maybeRandomUUID = (globalThis as any)?.crypto?.randomUUID;
      anon =
        typeof maybeRandomUUID === "function"
          ? maybeRandomUUID.call((globalThis as any).crypto)
          : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem("anonChatId", anon);
    }
    return anon;
  });

  const identityRef = useRef({ userEmail, userId, anonId });
  identityRef.current = { userEmail, userId, anonId };

  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    let anon = localStorage.getItem("anonChatId");
    if (!anon) {
      const maybeRandomUUID = (globalThis as any)?.crypto?.randomUUID;
      anon =
        typeof maybeRandomUUID === "function"
          ? maybeRandomUUID.call((globalThis as any).crypto)
          : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem("anonChatId", anon);
    }

    const fetchUser = async () => {
      try {
        const res = await fetch("/api/auth/user", { method: "GET" });
        if (res.ok) {
          const data = await res.json();
          setUserEmail(data.user?.email || null);
          setUserId(data.user?.id || null);
          if (data.user?.id) localStorage.setItem("chatUserId", data.user.id);
          if (data.user?.email) localStorage.setItem("chatUserEmail", data.user.email);
          // Any verified identity (id or email) should drop the anon id so chat
          // history stays under one identity instead of fragmenting.
          if (data.user?.id || data.user?.email) {
            localStorage.removeItem("anonChatId");
            setAnonId(null);
          } else {
            setAnonId(anon);
          }
        } else {
          localStorage.removeItem("chatUserId");
          localStorage.removeItem("chatUserEmail");
          setUserEmail(null);
          setUserId(null);
          setAnonId(anon);
        }
      } catch (error) {
        logger.error("Support chat: error fetching user data", error, {
          context: "FloatingSupportChat.fetchUserData",
        });
        setAnonId(anon);
      }
    };

    fetchUser();
  }, []);

  // Socket lifecycle: only recreate when socketUrl/socketPath change (not on user identity change).
  // This prevents "WebSocket closed before connection" - we avoid disconnect() during effect re-runs.
  useEffect(() => {
    const url = socketUrl || getConfig().SUPPORT_CHAT_URL;
    const socket = io(url, {
      path: socketPath,
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      setIsConnected(true);
      const room =
        identityRef.current.userEmail ||
        identityRef.current.userId ||
        identityRef.current.anonId ||
        (typeof window !== "undefined" ? localStorage.getItem("anonChatId") : null);
      if (room) {
        socket.emit("join-chat", room);
      }
    });

    socket.on("disconnect", () => setIsConnected(false));

    socket.on("connect_error", (error) => {
      logger.error("Support chat: socket connection error", error, {
        context: "FloatingSupportChat.socket",
        url: url || getConfig().SUPPORT_CHAT_URL,
      });
      setIsConnected(false);
    });

    socket.on("new-message", (data: { chatId: string; message: SupportChatMessage }) => {
      const msg = data.message;

      // On /app routes the visible panel open/close is controlled by `isOpen` prop,
      // not by `chatOpen` (which is only used on non-/app floating-button mode).
      const isChatOpen = isAppRouteRef.current
        ? isOpenRef.current
        : chatOpenRef.current;

      if (msg.from === "user") return;
      if (msg.visibility === false) return;

      if (!isChatOpen) {
        setHasNewMessages(true);
        localStorage.setItem("supportChatHasUnread", "true");
        playSound();
      }
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
      setIsConnected(false);
    };
  }, [socketUrl, socketPath, playSound]);

  // Join room when socket is connected and user identity is available
  useEffect(() => {
    const room =
      userEmail ||
      userId ||
      anonId ||
      (typeof window !== "undefined" ? localStorage.getItem("anonChatId") : null);
    if (socketRef.current?.connected && room) {
      socketRef.current.emit("join-chat", room);
    }
  }, [userEmail, userId, anonId, isConnected]);

  const router = useRouter();
  const supportHref = resolveSupportRoute(pathname ?? "/");
  const markChatRead = useCallback(() => {
    setHasNewMessages(false);
    localStorage.removeItem("supportChatHasUnread");
  }, []);

  const chatBoxProps = {
    socketRef,
    userEmail,
    userId,
    anonId,
    isConnected,
    soundEnabled,
    toggleSound,
    playSound,
    onMarkRead: markChatRead,
  };

  return (
    <FloatingSupportChatPortal
      effectiveShowButton={effectiveShowButton}
      isOpen={isOpen}
      onClose={onClose}
      chatOpen={chatOpen}
      setChatOpen={setChatOpen}
      hasNewMessages={hasNewMessages}
      effectiveVariant={effectiveVariant}
      isAppRoute={isAppRoute}
      router={router}
      supportHref={supportHref}
      chatBoxProps={chatBoxProps}
    />
  );
};

export default React.memo(FloatingSupportChat);
