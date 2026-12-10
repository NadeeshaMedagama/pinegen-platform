"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Socket } from "socket.io-client";
import { logger } from "@/lib/logger";
import {
  X,
  BellOff,
  BellRing,
  Mic,
  Send,
  Sparkles,
  SquareArrowOutUpRight,
  Loader2,
} from "lucide-react";
import { LazyMotion, domAnimation, m, AnimatePresence } from "framer-motion";
import getConfig from "@/app/utils/config";
import { useTranslations } from "next-intl";
import { useLocale } from "@/app/lib/useLocale";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  applyIncomingSupportMessage,
  cleanSupportMessageText,
  mergeChatHistory,
  supportMessageKey,
  type SupportChatMessage,
} from "@/app/lib/supportChatUtils";
import {
  EscalationBanner,
  EscalationPrompt,
  AI_CHAT_AVATAR,
  HUMAN_SUPPORT_AVATAR,
  CLEAR_PROMPT_MESSAGES_PATH,
} from "./floatingSupportChatShared";

export interface FloatingSupportChatBoxProps {
  open: boolean;
  onClose: () => void;
  onOpenFullPage?: () => void;
  socketRef: React.RefObject<Socket | null>;
  userEmail: string | null;
  userId: string | null;
  anonId: string | null;
  isConnected: boolean;
  soundEnabled: boolean;
  toggleSound: () => void;
  playSound: () => void;
  onMarkRead: () => void;
}

type Message = SupportChatMessage;

export function FloatingSupportChatBox({
  open,
  onClose,
  onOpenFullPage,
  socketRef,
  userEmail,
  userId,
  anonId,
  isConnected,
  soundEnabled,
  toggleSound,
  playSound,
  onMarkRead,
}: FloatingSupportChatBoxProps) {
  const t = useTranslations("SupportPage");
  const locale = useLocale();
  const isArabic = locale === "ar";
  const [input, setInput] = useState("");
  const [userPackage, setUserPackage] = useState<string>("hobby");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [chatState, setChatState] = useState<"loading" | "new" | "existing">(
    "loading",
  );
  const [isListening, setIsListening] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [isMultiline, setIsMultiline] = useState(false);
  const [textareaHeight, setTextareaHeight] = useState<number>(32);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<{
    start: () => void;
    stop: () => void;
  } | null>(null);
  const committedTranscriptRef = useRef("");
  const chatBoxRef = useRef<HTMLDivElement>(null);
  const nearBottomRef = useRef(true);

  const shadowDivRef = useRef<HTMLDivElement | null>(null);
  const shadowWideDivRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      if (shadowDivRef.current?.parentNode) {
        shadowDivRef.current.parentNode.removeChild(shadowDivRef.current);
      }
      if (shadowWideDivRef.current?.parentNode) {
        shadowWideDivRef.current.parentNode.removeChild(shadowWideDivRef.current);
      }
    };
  }, []);

  const wasNearBottom = () => {
    if (!messagesContainerRef.current) return true;
    const { scrollTop, scrollHeight, clientHeight } =
      messagesContainerRef.current;
    return scrollHeight - scrollTop - clientHeight <= 80;
  };

  // Scroll to bottom of the chat container when user send a message or isTyping's status change
  const scrollToBottom = useCallback((behavior: ScrollBehavior = "smooth") => {
    requestAnimationFrame(() => {
      const container = messagesContainerRef.current;
      if (!container) {
        return;
      }
      container.scrollTo({
        top: container.scrollHeight, // Scroll to bottom of the chat container
        behavior,
      });
    });
  }, []);

  const handleScroll = () => {
    if (!messagesContainerRef.current) return;
    const nearBottom = wasNearBottom();
    nearBottomRef.current = nearBottom;
  };

  useEffect(() => {
    if (!open || !socketRef.current) return;

    const socket = socketRef.current;

    const handleNewMessage = (data: { chatId: string; message: Message }) => {
      const msg = data.message;

      if (msg.from === "user") return;
      setLoading(false);

      setIsTyping(false);
      setMessages((prev) => applyIncomingSupportMessage(prev, msg));
      scrollToBottom("smooth");
      playSound();
    };

    const handleMessageDeleted = (data: {
      chatId: string;
      messageId: string;
    }) => {
      setMessages((prev) => prev.filter((m) => m._id !== data.messageId));
    };

    const handleMessageUpdated = (data: {
      chatId: string;
      message: Message;
    }) => {
      setMessages((prev) =>
        prev.map((m) =>
          m._id === data.message._id ? { ...m, text: data.message.text } : m,
        ),
      );
    };

    const handleTyping = (data: { isTyping: boolean }) => {
      setIsTyping(data.isTyping);
    };

    socket.on("new-message", handleNewMessage);
    socket.on("message-deleted", handleMessageDeleted);
    socket.on("message-updated", handleMessageUpdated);
    socket.on("typing", handleTyping);

    return () => {
      // Pass the same handler ref so we only remove this effect's listener.
      socket.off("new-message", handleNewMessage);
      socket.off("message-deleted", handleMessageDeleted);
      socket.off("message-updated", handleMessageUpdated);
      socket.off("typing", handleTyping);
    };
  }, [open, playSound, scrollToBottom]);

  useEffect(() => {
    if (!open) return;
    const effectiveAnonId =
      anonId ||
      (typeof window !== "undefined"
        ? localStorage.getItem("anonChatId")
        : null);
    if (!userId && !userEmail && !effectiveAnonId) return;

    setChatState("loading");
    onMarkRead();

    const chatServiceUrl = getConfig().SUPPORT_CHAT_URL;
    const params = new URLSearchParams();
    if (userEmail) params.append("email", userEmail);
    else if (userId) params.append("userId", userId);
    else if (effectiveAnonId) params.append("anonId", effectiveAnonId);
    else {
      setChatState("new");
      return;
    }

    const fetchUrl = `${chatServiceUrl}/api/support-chat?${params.toString()}`;

    // Cancel a stale in-flight request/timer when identity or open state changes,
    // so an older fetch can never overwrite the current conversation.
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      fetch(fetchUrl, { signal: controller.signal })
        .then(async (res) => {
          if (!res.ok) {
            void logger.warn(
              "[Support Chat] Chat history API returned non-OK status",
              {
                status: res.status,
                module: "support-chat",
              },
            );
            return { messages: [] };
          }

          const contentType = res.headers.get("content-type");
          if (!contentType || !contentType.includes("application/json")) {
            void logger.warn(
              "[Support Chat] Chat history API did not return JSON",
              {
                contentType: contentType ?? null,
                module: "support-chat",
              },
            );
            return { messages: [] };
          }

          return res.json();
        })
        .then((data) => {
          const loadedMessages = data.messages || [];
          if (loadedMessages.length > 0) {
            setMessages((prev) => mergeChatHistory(loadedMessages, prev));
            setChatState("existing");
            queueMicrotask(() => scrollToBottom("auto"));
          } else {
            setMessages((prev) => {
              if (prev.length > 0) {
                setChatState("existing");
                return prev;
              }
              setChatState("new");
              return [];
            });
          }
        })
        .catch((err) => {
          if (controller.signal.aborted) return;
          void logger.warn("[Support Chat] Error loading chat history", {
            error: err instanceof Error ? err.message : String(err),
            module: "support-chat",
          });
          setMessages([]);
          setChatState("new");
        });
    }, 500);

    return () => {
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [open, userEmail, userId, anonId, scrollToBottom]);

  useEffect(() => {
    const fetchUserPackage = async () => {
      if (userEmail) {
        try {
          const response = await fetch(
            `/api/user-packages?email=${encodeURIComponent(userEmail)}`,
          );
          if (response.ok) {
            const data = await response.json();
            if (data.package) {
              setUserPackage(data.package);
              // console.log(`✅ User package fetched: ${data.package}`);
            }
          }
        } catch (error) {
          // console.error("❌ Error fetching user package:", error);
        }
      }
    };
    if (open && userEmail) {
      fetchUserPackage();
    }
  }, [open, userEmail]);

  const handleDeleteChat = async () => {
    const effectiveAnonId =
      anonId ||
      (typeof window !== "undefined"
        ? localStorage.getItem("anonChatId")
        : null);
    if (!userEmail && !userId && !effectiveAnonId) return;

    setLoading(true);
    try {
      const chatServiceUrl = getConfig().SUPPORT_CHAT_URL;

      const requestBody: Record<string, string> = {};
      if (userEmail) requestBody.email = userEmail;
      else if (userId) requestBody.userId = userId;
      else if (effectiveAnonId) requestBody.anonId = effectiveAnonId;

      const response = await fetch(`${chatServiceUrl}/api/support-chat`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        throw new Error(`Failed to delete chat: ${response.status}`);
      }

      // Refetch chat history to ensure sync with server
      const params = new URLSearchParams();
      if (userEmail) params.append("email", userEmail);
      else if (userId) params.append("userId", userId);
      else if (effectiveAnonId) params.append("anonId", effectiveAnonId);

      const fetchUrl = `${chatServiceUrl}/api/support-chat?${params.toString()}`;
      const historyRes = await fetch(fetchUrl);

      if (historyRes.ok) {
        const contentType = historyRes.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
          const data = await historyRes.json();
          const loadedMessages = data.messages || [];
          setMessages(loadedMessages);
          setChatState(loadedMessages.length > 0 ? "existing" : "new");
        } else {
          setMessages([]);
          setChatState("new");
        }
      } else {
        setMessages([]);
        setChatState("new");
      }
    } catch (err) {
      logger.error(
        "Support chat: failed to delete chat",
        err instanceof Error ? err : new Error(String(err)),
        {
          context: "FloatingSupportChat.deleteChat",
        },
      );
      setError(t("errorSend"));
      setTimeout(() => setError(""), 3000);
    } finally {
      setLoading(false);
    }
  };

  const clearPromptMessagesOnServer = useCallback(async () => {
    const chatServiceUrl = getConfig().SUPPORT_CHAT_URL;
    const effectiveAnonId =
      anonId ||
      (typeof window !== "undefined"
        ? localStorage.getItem("anonChatId")
        : null);
    const body: Record<string, string> = {};
    if (userEmail) body.email = userEmail;
    else if (userId) body.userId = userId;
    else if (effectiveAnonId) body.anonId = effectiveAnonId;

    if (!chatServiceUrl || Object.keys(body).length === 0) return;

    try {
      const res = await fetch(
        `${chatServiceUrl}${CLEAR_PROMPT_MESSAGES_PATH}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
      );
      if (!res.ok) {
        logger.warn("Clear prompt messages returned non-OK status", {
          status: res.status,
          context: "FloatingSupportChat.clearPromptMessages",
        });
      }
    } catch (err) {
      logger.error(
        "Clear prompt messages request failed",
        err instanceof Error ? err : new Error(String(err)),
        { context: "FloatingSupportChat.clearPromptMessages" },
      );
    }
  }, [userEmail, userId, anonId]);

  const sendMessage = useCallback(
    async (textOverride?: string, forceVisible = false) => {
      const messageText = (textOverride ?? input).trim();
      if (!messageText || loading) return;

      if (isListening && recognitionRef.current) {
        recognitionRef.current.stop();
        recognitionRef.current = null;
        committedTranscriptRef.current = "";
        setIsListening(false);
      }

      const wasAtBottom = wasNearBottom();
      setInput("");
      setLoading(true);

      // Dismiss keyboard on iOS/mobile devices
      try {
        textareaRef.current?.blur();
        if (
          typeof document !== "undefined" &&
          document.activeElement instanceof HTMLElement
        ) {
          document.activeElement.blur();
        }
      } catch {
        // Safe no-op
      }

      setIsMultiline(false);
      setTextareaHeight(32);

      playSound();

      const tempMessage: Message = {
        from: "user",
        text: messageText,
        createdAt: new Date().toISOString(),
        type: "message",
        visibility: forceVisible ? true : textOverride ? false : true,
        isDeleted: false,
        temp: true,
      };
      setMessages((prev) => [...prev, tempMessage]);

      try {
        const chatServiceUrl = getConfig().SUPPORT_CHAT_URL;
        const effectiveAnonId =
          anonId ||
          (typeof window !== "undefined"
            ? localStorage.getItem("anonChatId")
            : null);

        const body: Record<string, unknown> = {
          text: messageText,
          from: "user",
          userType: userEmail || userId ? "verified" : "anonymous",
          userPackage: userPackage,
          type: "message",
          visibility: forceVisible ? true : textOverride ? false : true,
        };
        if (userEmail) body.email = userEmail;
        if (userId) body.userId = userId;
        else if (effectiveAnonId) body.anonId = effectiveAnonId;

        const response = await fetch(`${chatServiceUrl}/api/support-chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });

        if (!response.ok) {
          throw new Error(`Failed to send message: ${response.status}`);
        }

        await response.json();

        setMessages((prev) =>
          prev.map((msg) =>
            msg.temp && msg.text === messageText
              ? { ...msg, temp: false }
              : msg,
          ),
        );

        setChatState("existing");
        return true;
      } catch (err) {
        setIsTyping(false);
        logger.error(
          "Support chat: failed to send message",
          err instanceof Error ? err : new Error(String(err)),
          {
            context: "FloatingSupportChat.sendMessage",
            status: (err as any)?.status,
          },
        );
        setError(t("errorSend"));
        setTimeout(() => setError(""), 3000);
        setMessages((prev) => prev.filter((msg) => !msg.temp));
        setInput(messageText);
        return false;
      } finally {
        setLoading(false);
        if (wasAtBottom) scrollToBottom("smooth");
      }
    },
    [
      input,
      loading,
      isListening,
      userEmail,
      userId,
      anonId,
      userPackage,
      playSound,
      t,
    ],
  );

  // Scroll to end on a new message or typing change, but only when the user is
  // already near the bottom so we don't yank them away while reading older messages.
  useEffect(() => {
    if (nearBottomRef.current) scrollToBottom();
  }, [messages.length, isTyping, scrollToBottom]);

  const autoResizeTextarea = () => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    // Narrow width measurement to prevent infinite expand/collapse loop
    const container = textarea.closest('.rounded-2xl') || textarea.closest('.fixed');
    const containerWidth = container ? container.clientWidth : textarea.offsetWidth + 100;
    const narrowWidth = Math.max(containerWidth - 100, 80);

    let tempDiv = shadowDivRef.current;
    if (!tempDiv) {
      tempDiv = document.createElement("div");
      document.body.appendChild(tempDiv);
      shadowDivRef.current = tempDiv;
    }

    const computedStyle = window.getComputedStyle(textarea);
    
    tempDiv.style.cssText = `
      position: absolute;
      visibility: hidden;
      white-space: pre-wrap;
      word-wrap: break-word;
      width: ${narrowWidth}px;
      font-family: ${computedStyle.fontFamily};
      font-size: ${computedStyle.fontSize};
      font-weight: ${computedStyle.fontWeight};
      line-height: ${computedStyle.lineHeight};
      padding: ${computedStyle.paddingTop} ${computedStyle.paddingRight} ${computedStyle.paddingBottom} ${computedStyle.paddingLeft};
      box-sizing: border-box;
    `;
    tempDiv.textContent = textarea.value || " ";
    
    const textHeight = tempDiv.offsetHeight;

    const isMulti = textHeight > 36 || textarea.value.includes('\n');
    setIsMultiline(isMulti);

    // Calculate height based on actual rendered width
    let wideDiv = shadowWideDivRef.current;
    if (!wideDiv) {
      wideDiv = document.createElement("div");
      document.body.appendChild(wideDiv);
      shadowWideDivRef.current = wideDiv;
    }
    wideDiv.style.cssText = tempDiv.style.cssText;
    wideDiv.style.width = `${textarea.offsetWidth}px`;
    wideDiv.textContent = textarea.value || " ";
    
    const actualHeight = wideDiv.offsetHeight;

    const maxHeight = 80; // Limit max height in the floating panel to about 4 lines of text
    setTextareaHeight(Math.max(32, Math.min(actualHeight, maxHeight)));
  };

  useEffect(() => {
    autoResizeTextarea();
  }, [input]);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea || typeof ResizeObserver === "undefined") return;

    let previousWidth = textarea.clientWidth;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        // Only trigger autoResizeTextarea if the width has actually changed,
        // to avoid triggering resizing layout updates from height changes.
        const width = entry.contentRect.width;
        if (width !== previousWidth) {
          previousWidth = width;
          autoResizeTextarea();
        }
      }
    });

    observer.observe(textarea);
    return () => {
      observer.disconnect();
    };
  }, [open]);

  const toggleMic = useCallback(() => {
    const win = typeof window !== "undefined" ? window : null;
    const SpeechRecognition =
      win &&
      ((win as any).SpeechRecognition || (win as any).webkitSpeechRecognition);

    if (!SpeechRecognition) {
      setError("Speech input is not supported in this browser.");
      setTimeout(() => setError(""), 3000);
      return;
    }

    if (isListening) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
        recognitionRef.current = null;
      }
      committedTranscriptRef.current = "";
      setIsListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = navigator.language || "en-US";

    recognition.onresult = (event: any) => {
      let finalTranscript = "";
      let interimTranscript = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        } else {
          interimTranscript += transcript;
        }
      }
      if (finalTranscript) {
        committedTranscriptRef.current += finalTranscript + " ";
      }
      const toShow = committedTranscriptRef.current + interimTranscript;
      setInput(toShow.trimEnd());
      setTimeout(() => autoResizeTextarea(), 0);
      if (
        chatState === "new" &&
        (committedTranscriptRef.current || interimTranscript)
      ) {
        setChatState("existing");
      }
    };

    recognition.onend = () => {
      if (recognitionRef.current === recognition) {
        try {
          recognition.start();
        } catch {
          recognitionRef.current = null;
          setIsListening(false);
        }
      } else {
        setIsListening(false);
      }
    };

    recognition.onerror = (event: any) => {
      if (event.error !== "aborted" && event.error !== "no-speech") {
        setIsListening(false);
        recognitionRef.current = null;
      }
    };

    committedTranscriptRef.current = input ? input + " " : "";
    try {
      recognition.start();
      recognitionRef.current = recognition;
      setIsListening(true);
    } catch (err) {
      setIsListening(false);
      setError("Could not start microphone.");
      setTimeout(() => setError(""), 3000);
    }
  }, [isListening, input]);

  useEffect(() => {
    if (!open) {
      setIsTyping(false);
      setLoading(false);
      setError("");
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
        recognitionRef.current = null;
        setIsListening(false);
      }
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      const supportButton = document.getElementById("support-btn");

      if (supportButton?.contains(target)) return;
      if (chatBoxRef.current && !chatBoxRef.current.contains(target)) {
        onClose();
      }
    };

    const timeoutId = setTimeout(() => {
      document.addEventListener("mousedown", handleClickOutside);
    }, 100);

    return () => {
      clearTimeout(timeoutId);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open, onClose]);

  const WelcomeMessage = () => (
    <m.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="flex flex-col items-center justify-center py-4 sm:py-8 space-y-3 sm:space-y-4"
    >
      <div className="w-48 h-48 sm:w-64 sm:h-64 flex items-center justify-center">
        <img
          src="/images/chatRobot.gif"
          alt="Chat Robot"
          className="w-full h-full object-contain"
          width={256}
          height={256}
        />
      </div>
      <div className="text-center text-white text-sm sm:text-base font-medium px-4">
        {t("welcomeText")}
      </div>
    </m.div>
  );

  const ChatLoader = () => (
    <m.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="flex flex-col items-center justify-center w-full min-h-[min(280px,45vh)] bg-transparent py-8 sm:py-12 shrink-0"
    >
      <div className="three-body">
        <div className="three-body__dot" />
        <div className="three-body__dot" />
        <div className="three-body__dot" />
      </div>
      <style jsx>{`
        .three-body {
          --uib-size: 35px;
          --uib-speed: 0.8s;
          --uib-color: #5d3fd3;
          position: relative;
          display: inline-block;
          height: var(--uib-size);
          width: var(--uib-size);
          animation: spin78236 calc(var(--uib-speed) * 2.5) infinite linear;
        }

        .three-body__dot {
          position: absolute;
          height: 100%;
          width: 30%;
        }

        .three-body__dot:after {
          content: "";
          position: absolute;
          height: 0%;
          width: 100%;
          padding-bottom: 100%;
          background-color: var(--uib-color);
          border-radius: 50%;
        }

        .three-body__dot:nth-child(1) {
          bottom: 5%;
          left: 0;
          transform: rotate(60deg);
          transform-origin: 50% 85%;
        }

        .three-body__dot:nth-child(1)::after {
          bottom: 0;
          left: 0;
          animation: wobble1 var(--uib-speed) infinite ease-in-out;
          animation-delay: calc(var(--uib-speed) * -0.3);
        }

        .three-body__dot:nth-child(2) {
          bottom: 5%;
          right: 0;
          transform: rotate(-60deg);
          transform-origin: 50% 85%;
        }

        .three-body__dot:nth-child(2)::after {
          bottom: 0;
          left: 0;
          animation: wobble1 var(--uib-speed) infinite
            calc(var(--uib-speed) * -0.15) ease-in-out;
        }

        .three-body__dot:nth-child(3) {
          bottom: -5%;
          left: 0;
          transform: translateX(116.666%);
        }

        .three-body__dot:nth-child(3)::after {
          top: 0;
          left: 0;
          animation: wobble2 var(--uib-speed) infinite ease-in-out;
        }

        @keyframes spin78236 {
          0% {
            transform: rotate(0deg);
          }
          100% {
            transform: rotate(360deg);
          }
        }

        @keyframes wobble1 {
          0%,
          100% {
            transform: translateY(0%) scale(1);
            opacity: 1;
          }
          50% {
            transform: translateY(-66%) scale(0.65);
            opacity: 0.8;
          }
        }

        @keyframes wobble2 {
          0%,
          100% {
            transform: translateY(0%) scale(1);
            opacity: 1;
          }
          50% {
            transform: translateY(66%) scale(0.65);
            opacity: 0.8;
          }
        }
      `}</style>
    </m.div>
  );

  const chatBubbleStyles =
    ".chat-bubble-admin{background:#1a1a1a;padding:0.85rem 1.1rem;border-radius:0px 15px 15px 15px;max-width:88%;min-width:40px;width:fit-content;border:1px solid rgba(255,255,255,0.06);box-shadow:0 4px 15px rgba(0,0,0,0.1);font-size:13.5px;line-height:1.55;color:#e5e7eb;letter-spacing:0.01em;overflow-wrap:break-word;word-break:normal;white-space:pre-wrap;box-sizing:border-box;}" +
    ".chat-bubble-user{background:radial-gradient(circle at 100% 100%, #6773F4 0%, #3541ED 100%);padding:0.8rem 1.1rem;border-radius:15px 15px 15px 15px;max-width:88%;min-width:40px;width:fit-content;box-shadow:0 4px 15px rgba(53, 65, 237, 0.15);font-size:13.5px;line-height:1.55;color:white;letter-spacing:0.01em;overflow-wrap:break-word;word-break:normal;white-space:pre-wrap;box-sizing:border-box;}" +
    ".chat-bubble-typing{background:#1a1a1a;padding:0.85rem 1.1rem;border-radius:0px 15px 15px 15px;display:inline-flex;align-items:center;justify-content:center;border:1px solid rgba(255,255,255,0.06)}" +
    ".support-ui-scrollbar{scrollbar-width:thin;scrollbar-color:#2a2a2a transparent;}" +
    ".support-ui-scrollbar::-webkit-scrollbar{width:3px;height:3px;}" +
    ".support-ui-scrollbar::-webkit-scrollbar-track{background:transparent;}" +
    ".support-ui-scrollbar::-webkit-scrollbar-thumb{background-color:#2a2a2a;border-radius:9999px;border:none;}" +
    ".support-ui-scrollbar::-webkit-scrollbar-thumb:hover{background-color:#2a2a2a;border:none;}";

  return (
    <LazyMotion features={domAnimation}>
    <>
      <style dangerouslySetInnerHTML={{ __html: chatBubbleStyles }} />
      <AnimatePresence>
        {open && (
          <m.div
            ref={chatBoxRef}
            initial={{
              opacity: 0,
              scale: 0.8,
              y: 40,
              x: 20,
              transformOrigin: "bottom right",
            }}
            animate={{
              opacity: 1,
              scale: 1,
              y: 0,
              x: 0,
            }}
            exit={{
              opacity: 0,
              scale: 0.85,
              y: 30,
              x: 15,
              transformOrigin: "bottom right",
            }}
            transition={{
              type: "spring",
              stiffness: 300,
              damping: 20,
              mass: 0.8,
              duration: 0.6,
            }}
            className={`fixed bottom-20 left-3 right-3 sm:inset-auto sm:bottom-[76px] lg:bottom-[94px] sm:right-4 sm:left-auto z-[500] w-auto sm:w-[380px] lg:w-[400px] h-[65vh] max-h-[440px] sm:h-[480px] lg:h-[520px] sm:max-h-[calc(100%-120px)] bg-[#0A0909] rounded-2xl sm:rounded-3xl flex flex-col overflow-hidden transition-all duration-300 ease-in-out`}
            style={{ pointerEvents: "auto" }}
            data-modal="true"
            dir={isArabic ? "rtl" : "ltr"}
          >
            <m.div
              className="h-14 sm:h-16 w-full relative overflow-hidden rounded-t-2xl sm:rounded-t-3xl"
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, duration: 0.4, ease: "easeOut" }}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-[#3541ED] to-[#767EF6]" />

              <div className="relative h-full flex items-center justify-between px-3 sm:px-4">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <img
                    src={AI_CHAT_AVATAR}
                    alt=""
                    className="w-9 h-9 sm:w-10 sm:h-10 flex-shrink-0 object-contain"
                    width={40}
                    height={40}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-white text-sm sm:text-base leading-tight">
                      PineGen AI
                    </div>
                    <div className="text-white/80 text-xs leading-tight">
                      {isConnected
                        ? (isArabic ? "وكيل الدعم بالذكاء الاصطناعي" : "AI Support Agent")
                        : (isArabic ? "جاري الاتصال..." : "Connecting...")}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  {onOpenFullPage && (
                    <m.button
                      whileTap={{ scale: 0.98 }}
                      onClick={onOpenFullPage}
                      className="text-white/90 hover:opacity-80 p-1.5"
                      aria-label="Open support in full page"
                    >
                      <SquareArrowOutUpRight
                        size={18}
                        className="sm:w-5 sm:h-5"
                        strokeWidth={1.75}
                      />
                    </m.button>
                  )}
                  {/* <m.button
                    whileTap={{ scale: 0.98 }}
                    onClick={handleDeleteChat}
                    className="text-white/90 hover:opacity-80 hover:text-red-400 p-1.5"
                    aria-label="Delete chat"
                    disabled={loading || chatState === "new"}
                  >
                    <Trash2
                      size={18}
                      className="sm:w-5 sm:h-5"
                      strokeWidth={1.75}
                    />
                  </m.button> */}
                  <m.button
                    whileTap={{ scale: 0.98 }}
                    onClick={toggleSound}
                    className="relative text-white/90 hover:opacity-80 p-1.5"
                    aria-label={
                      soundEnabled ? "Mute chat sounds" : "Enable chat sounds"
                    }
                  >
                    {soundEnabled ? (
                      <BellRing
                        size={18}
                        className="sm:w-5 sm:h-5"
                        strokeWidth={1.75}
                      />
                    ) : (
                      <BellOff
                        size={18}
                        className="sm:w-5 sm:h-5"
                        strokeWidth={1.75}
                      />
                    )}
                  </m.button>

                  <m.button
                    whileTap={{ scale: 0.98 }}
                    onClick={onClose}
                    className="text-white/90 hover:opacity-80 p-1.5"
                    aria-label="Close chat"
                  >
                    <X size={20} className="sm:w-6 sm:h-6" strokeWidth={1.75} />
                  </m.button>
                </div>
              </div>
            </m.div>

            {/* Messages area - native scroll */}
            <div
              ref={messagesContainerRef}
              onScroll={handleScroll}
              className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-3 sm:px-5 py-3 sm:py-5 bg-[#0A0909] relative support-ui-scrollbar overscroll-contain"
              style={{
                WebkitOverflowScrolling: "touch",
                touchAction: "pan-y",
              }}
            >
              <AnimatePresence mode="wait">
                {chatState === "loading" && <ChatLoader key="loading" />}

                {chatState === "new" && messages.length === 0 && (
                  <WelcomeMessage key="new-chat" />
                )}
                {(chatState === "existing" || messages.length > 0) && (
                  <m.div
                    key="existing-chat"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.3, ease: "easeOut" }}
                    className="space-y-10"
                  >
                    {messages.map((msg, i) => {
                      if (msg.visibility === false) return null;

                      if (msg.type === "banner") {
                        return (
                          <m.div
                            key={supportMessageKey(msg, i)}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.12 }}
                          >
                            <EscalationBanner label={t("escalationBanner")} />
                          </m.div>
                        );
                      }

                      if (msg.type === "prompt") {
                        return (
                          <m.div
                            key={supportMessageKey(msg, i)}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.12 }}
                          >
                            <EscalationPrompt
                              title={t("escalationPrompt")}
                              keepChattingLabel={t("escalationKeepChatting")}
                              connectLabel={t("escalationConnect")}
                              onKeepChattingWithAi={async () => {
                                setMessages((prev) =>
                                  prev.filter((m) => m.type !== "prompt"),
                                );
                                try {
                                  await clearPromptMessagesOnServer();
                                } catch (cleanupError) {
                                  logger.error("Failed to clear prompt on server:", cleanupError instanceof Error ? cleanupError : new Error(String(cleanupError)), {
                                    context: "FloatingSupportChatBox.onKeepChattingWithAi",
                                  });
                                }
                              }}
                              onConnectToSupport={async () => {
                                try {
                                  const success = await sendMessage("connect to support");
                                  if (!success) throw new Error("Failed to send connect message");
                                  setMessages((prev) =>
                                    prev.filter((m) => m.type !== "prompt"),
                                  );
                                  try {
                                    await clearPromptMessagesOnServer();
                                  } catch (cleanupError) {
                                    logger.error("Failed to clear prompt on server:", cleanupError instanceof Error ? cleanupError : new Error(String(cleanupError)), {
                                      context: "FloatingSupportChatBox.onConnectToSupport",
                                    });
                                  }
                                } catch (err) {
                                  logger.error("Error in onConnectToSupport:", err instanceof Error ? err : new Error(String(err)), {
                                    context: "FloatingSupportChatBox.onConnectToSupport",
                                  });
                                }
                              }}
                            />
                          </m.div>
                        );
                      }

                      if (msg.from === "aiToAdmin") return null;

                      if (msg.from === "user") {
                        return (
                          <m.div
                            key={supportMessageKey(msg, i)}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.12 }}
                            className="flex mb-3 justify-end"
                          >
                            <div className="flex flex-col items-end w-full">
                              <div
                                className={`chat-bubble-user ${msg.temp ? "opacity-70" : ""} `}
                              >
                                {cleanSupportMessageText(msg.text ?? "")}
                              </div>
                            </div>
                          </m.div>
                        );
                      }

                      if (msg.from === "ai") {
                        return (
                          <m.div
                            key={supportMessageKey(msg, i)}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.12 }}
                            className="flex mb-3 justify-start"
                          >
                            <div className="flex items-start gap-2 w-full max-w-full">
                              <div className="w-8 h-8 rounded-full bg-[#1e1e1e] border border-white/10 overflow-hidden flex items-center justify-center flex-shrink-0 shadow-md">
                                <img
                                  src={AI_CHAT_AVATAR}
                                  alt="AI"
                                  className="w-full h-full object-cover"
                                  width={32}
                                  height={32}
                                />
                              </div>
                              <div className="flex flex-col items-start min-w-0 flex-1 relative">
                                <span className="text-[10px] font-medium text-[#C8CAF4] absolute -top-5 left-0">
                                  AI Chat Bot
                                </span>
                                <div
                                  className={`chat-bubble-admin ${msg.temp ? "opacity-70" : ""}`}
                                >
                                  <div className="whitespace-normal space-y-3 overflow-x-auto">
                                    <Markdown remarkPlugins={[remarkGfm]}
                                      components={{
                                        ul: ({ node, ...props }) => (
                                          <ul
                                            className="my-0 list-outside pl-5 [list-style-type:disc]"
                                            {...props}
                                          />
                                        ),
                                        ol: ({ node, ...props }) => (
                                          <ol
                                            className="my-0 list-outside pl-5 [list-style-type:decimal]"
                                            {...props}
                                          />
                                        ),
                                        li: ({ node, ...props }) => (
                                          <li
                                            className="my-2 py-0 leading-snug [&>p]:my-0"
                                            {...props}
                                          />
                                        ),
                                      }}
                                    >
                                      {cleanSupportMessageText(msg.text ?? "")}
                                    </Markdown>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </m.div>
                        );
                      }

                      if (msg.from === "admin") {
                        return (
                          <m.div
                            key={supportMessageKey(msg, i)}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.12 }}
                            className="flex mb-3 justify-start"
                          >
                            <div className="flex items-start gap-2 w-full max-w-full">
                              <div className="w-8 h-8 rounded-full bg-[#2E2F3A] border border-white/10 overflow-hidden flex items-center justify-center flex-shrink-0 shadow-md">
                                <img
                                  src={HUMAN_SUPPORT_AVATAR}
                                  alt="Support"
                                  className="w-full h-full object-cover object-top"
                                  width={32}
                                  height={32}
                                />
                              </div>
                              <div className="flex flex-col items-start min-w-0 flex-1 relative">
                                <span className="text-[10px] font-medium text-[#C8CAF4] absolute -top-5 left-0">
                                  Support Team
                                </span>
                                <div
                                  className={`chat-bubble-admin ${msg.temp ? "opacity-70" : ""}`}
                                >
                                  {cleanSupportMessageText(msg.text ?? "")}
                                </div>
                              </div>
                            </div>
                          </m.div>
                        );
                      }

                      return null;
                    })}

                    {isTyping && (
                      <m.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex mb-3 justify-start"
                      >
                        {/* Typing bubble - avatar outside-left, name above */}
                        <div className="flex items-start gap-2">
                          <div className="w-8 h-8 rounded-full bg-[#1e1e1e] border border-white/10 overflow-hidden flex items-center justify-center flex-shrink-0 shadow-md mt-5">
                            <img
                              src={AI_CHAT_AVATAR}
                              alt="AI"
                              className="w-full h-full object-cover"
                              width={32}
                              height={32}
                            />
                          </div>
                          <div className="flex flex-col items-start">
                            <span className="text-[10px] font-medium text-white/50 mb-1 ml-0.5">
                              AI Chat Bot
                            </span>
                            <div className="chat-bubble-typing">
                              <span className="flex gap-1.5">
                                <span className="w-1.5 h-1.5 bg-white/50 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                                <span className="w-1.5 h-1.5 bg-white/50 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                                <span className="w-1.5 h-1.5 bg-white/50 rounded-full animate-bounce"></span>
                              </span>
                            </div>
                          </div>
                        </div>
                      </m.div>
                    )}
                  </m.div>
                )}
              </AnimatePresence>
              <div ref={messagesEndRef} />
            </div>

            <m.div
              className="p-3 sm:p-4 bg-[#0A0909] border-t border-white/10"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.4, ease: "easeOut" }}
            >
              <m.div
                initial={false}
                animate={{ borderRadius: 16 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className={`bg-[#1f1f1f] flex flex-wrap pl-4 pr-3 py-2.5 items-end ${
                  isMultiline ? "gap-y-2.5 justify-between" : "gap-3"
                }`}
              >
                {/* Sparkles Icon */}
                <m.div
                  layout="position"
                  className={`flex items-center h-8 flex-shrink-0 ${isMultiline ? "order-2" : "order-1"}`}
                >
                  <Sparkles
                    size={18}
                    className="text-[#C5C7F2]"
                    strokeWidth={1.75}
                  />
                </m.div>

                {/* Textarea - No layout prop so width snaps instantly without text wobble */}
                <textarea
                  ref={textareaRef}
                  placeholder={t("inputPlaceholder")}
                  className={`outline-none bg-transparent resize-none overflow-y-auto text-sm text-white placeholder:text-white/50 whitespace-pre-wrap leading-5 py-1.5 support-ui-scrollbar ${loading ? "cursor-not-allowed" : ""} ${
                    isMultiline ? "order-1 w-full" : "order-2 flex-1"
                  }`}
                  style={{
                    height: `${textareaHeight}px`,
                    minHeight: "32px",
                    maxHeight: "80px",
                  }}
                  rows={1}
                  value={input}
                  onChange={(e) => {
                    setInput(e.target.value);
                    autoResizeTextarea();

                    if (
                      chatState === "new" &&
                      e.target.value.trim().length > 0
                    ) {
                      setChatState("existing");
                    } else if (
                      chatState === "existing" &&
                      e.target.value.trim().length === 0 &&
                      messages.length === 0
                    ) {
                      setChatState("new");
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      if (!loading) {
                        sendMessage();
                      }
                    }
                  }}
                  disabled={loading}
                />

                {/* Mic and Send Icons */}
                <m.div
                  layout="position"
                  className={`flex items-center gap-1 h-8 flex-shrink-0 ${isMultiline ? "order-3" : "order-3 ml-2"}`}
                >
                  <m.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={toggleMic}
                    className={`flex-shrink-0 p-1.5 rounded-full transition-colors ${
                      isListening ? "text-red-400 bg-red-500/20" : "text-white/60 hover:text-white/90"
                    }`}
                    aria-label={
                      isListening ? "Stop microphone" : "Start voice input"
                    }
                  >
                    <Mic size={18} strokeWidth={1.75} />
                  </m.button>
                  <m.button
                    whileTap={{ scale: 0.98 }}
                    onClick={() => void sendMessage()}
                    disabled={loading || !input.trim()}
                    className="text-white/60 hover:text-white/90 transition-colors p-1.5 disabled:opacity-50"
                    aria-label="Send message"
                  >
                    <Send size={18} strokeWidth={1.75} />
                  </m.button>
                </m.div>
              </m.div>
            </m.div>

            {error && (
              <div className="text-red-400 text-center py-2 text-sm border-t border-white/10 bg-red-500/10 backdrop-blur-sm">
                {error}
              </div>
            )}
          </m.div>
        )}
      </AnimatePresence>
    </>
    </LazyMotion>
  );
}
