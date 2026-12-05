"use client";
import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { useChatStore } from "../stores/chatStore";
import { useErrorStore } from "../stores/errorStore";
import { useUIStore } from "../stores/uiStore";
import { getTodayGroup } from "../utils/dateHelpers";


interface UseChatManagementProps {
  userEmail: string;
  apiUrl: string;
  currentThreadCount: number;
  threadLimit: number;
  threadLimitReached: boolean;
  packageType: string;
  setCurrentThreadCount: (count: number | ((prev: number) => number)) => void;
  setThreadLimit: (limit: number) => void;
  setPackageType: (type: string) => void;
  setThreadLimitReached: (reached: boolean) => void;
  isMobile: boolean;
  setDeleteMessage: (message: string) => void;
  streamReaderRef: React.MutableRefObject<ReadableStreamDefaultReader<Uint8Array> | null>;
  activeStreamThreadIdRef: React.MutableRefObject<string | null>;
  isStreamStoppedRef: React.MutableRefObject<boolean>;
  messagesEndRef: React.RefObject<HTMLDivElement>;
  setShowUpgradeModal?: (show: boolean) => void;
  setThreadLimitModalPlan?: (
    plan: "pro" | "business" | "enterprise" | "hobby" | "free" | null
  ) => void;
  setShowGenerationLimitModal?: (show: boolean) => void;
}

export function useChatManagement({
  userEmail,
  apiUrl,
  currentThreadCount,
  threadLimit,
  threadLimitReached,
  packageType,
  setCurrentThreadCount,
  setThreadLimit,
  setPackageType,
  setThreadLimitReached,
  isMobile,
  setDeleteMessage,
  streamReaderRef,
  activeStreamThreadIdRef,
  isStreamStoppedRef,
  messagesEndRef,
  setShowUpgradeModal,
  setThreadLimitModalPlan,
  setShowGenerationLimitModal,
}: UseChatManagementProps) {
  const router = useRouter();
  const {
    chats,
    activeChatId,
    setChats,
    setActiveChatId,
    setInput,
    setSingleRowTextareaHeight,
    setChatSingleRowTextareaHeight,
    setIsChatStarted,
    setUserScrolled,
    setHasScrolled,
    setIsLoadingThread,
    setIsUserSelection,
    renamingId,
    renameValue,
    setRenamingId,
    setRenameValue,
    setSidebarOpen,
  } = useChatStore();
  const { setLimitError } = useErrorStore();
  const { setShowDeleteModal, setDeleteTargetId, setUpgradeModalSource } = useUIStore();

  const normalizedPackageType = (packageType || "hobby").trim().toLowerCase();
  const canUseProThreadActions = ["pro", "business", "enterprise", "test"].includes(
    normalizedPackageType,
  );

  const hasCreditsRemainingOnServer = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/user-packages?email=${encodeURIComponent(userEmail)}`,
        { cache: "no-store", credentials: "include" },
      );
      if (!res.ok) return true;
      const json = await res.json();
      const pkg = json?.data ?? json ?? null;
      const plan = String(pkg?.package ?? packageType ?? "hobby")
        .trim()
        .toLowerCase();
      if (
        plan === "test" ||
        ["pro", "business", "enterprise"].includes(plan)
      ) {
        return true;
      }
      const used = Number(pkg?.numberOfAICodeGenerations ?? 0);
      const extraRemaining = Math.max(
        0,
        Number(pkg?.extraAICodeGenerations ?? 0),
      );
      const aiGenLimitRaw = Number(pkg?.aiGenLimit);
      const fallbackBaseByPlan =
        {
          hobby: 5,
          free: 5,
          pro: 50,
          business: 500,
          enterprise: 2500,
          test: Number.MAX_SAFE_INTEGER,
        }[plan] ?? 5;
      const totalAvailable = Number.isFinite(aiGenLimitRaw) && aiGenLimitRaw > 0
        ? aiGenLimitRaw
        : fallbackBaseByPlan + extraRemaining;
      if (!Number.isFinite(totalAvailable) || totalAvailable <= 0) return true;
      const reached = used >= totalAvailable;
      return !reached;
    } catch {
      // If this check fails, do not block here; backend remains authoritative.
      return true;
    }
  }, [userEmail, packageType]);

  const handleNewChat = useCallback(async () => {
    // Pro-only: prevent hobby/basic/free from creating new chats via the button
    if (!canUseProThreadActions) {
      setUpgradeModalSource("new_strategy");
      if (setShowUpgradeModal) {
        setThreadLimitModalPlan?.(
          (normalizedPackageType as
            | "pro"
            | "business"
            | "enterprise"
            | "hobby"
            | "free") ??
          "hobby",
        );
        setShowUpgradeModal(true);
      }
      if (isMobile) {
        setSidebarOpen(false);
      }
      return;
    }

    if (setShowGenerationLimitModal) {
      const hasCredits = await hasCreditsRemainingOnServer();
      if (!hasCredits) {
        setShowGenerationLimitModal(true);
        if (isMobile) {
          setSidebarOpen(false);
        }
        return;
      }
    }

    // Check thread limit before allowing new chat (only if credits are available)
    if (threadLimitReached || currentThreadCount >= threadLimit) {
      // Fetch latest thread count to ensure accuracy
      try {
        const res = await fetch(
          `/api/user-packages?email=${encodeURIComponent(userEmail)}`,
          { cache: "no-store" }
        );
        if (res.ok) {
          const json = await res.json();
          const pkg = json?.data ?? json ?? null;
          const plan = ((pkg?.package ?? "hobby") as string).trim().toLowerCase();
          const limit =
            {
              hobby: 1,
              pro: 5,
              business: 20,
              enterprise: Number.MAX_SAFE_INTEGER,
              test: Number.MAX_SAFE_INTEGER,
            }[
            plan
            ] || 1;
          const count = pkg?.numberOfThreads || 0;
          setCurrentThreadCount(count);
          setThreadLimit(limit);
          setPackageType(plan);

          if (plan !== "test" && count >= limit) {
            // Show UpgradePlanModal for all plans (role-based content: Pro = delete or upgrade, Business = delete only, Basic/Free = upgrade)
            if (setShowUpgradeModal) {
              setThreadLimitModalPlan?.(
                plan as
                | "pro"
                | "business"
                | "enterprise"
                | "hobby"
                | "free",
              );
              setShowUpgradeModal(true);
              if (isMobile) {
                setSidebarOpen(false);
              }
              return;
            }
            setLimitError(
              `Thread limit reached. Please delete an existing thread or upgrade your package.`
            );
            if (isMobile) {
              setSidebarOpen(false);
            }
            return;
          }
        }
      } catch (err) {
        // Error handled silently - user sees limit error message
      }
    }

    // Additional check: For Basic/Free users, if they already have a thread, show upgrade modal
    const isHobbyOrFree = packageType === "hobby" || packageType === "free";
    if (isHobbyOrFree && chats.length > 0 && setShowUpgradeModal) {
      setShowUpgradeModal(true);
      // Close sidebar on mobile
      if (isMobile) {
        setSidebarOpen(false);
      }
      return; // Prevent new chat creation
    }

    // If limit not reached, proceed normally

    setLimitError(null);
    setActiveChatId("new");
    setInput("");
    setSingleRowTextareaHeight("auto");
    setChatSingleRowTextareaHeight("auto");
    setIsChatStarted(false);
    // Backend handles type detection, no need to reset frontend state
    // Reset scroll state when starting a new chat
    setUserScrolled(false);
    setHasScrolled(true); // No messages to scroll to, so show immediately

    // Close sidebar on mobile when starting new chat
    if (isMobile) {
      setSidebarOpen(false);
    }

    // Clear any active stream when starting a new chat
    if (streamReaderRef.current) {
      streamReaderRef.current.cancel().catch(() => { });
      streamReaderRef.current = null;
      activeStreamThreadIdRef.current = null;
      isStreamStoppedRef.current = true;
    }
  }, [
    canUseProThreadActions,
    normalizedPackageType,
    threadLimitReached,
    currentThreadCount,
    threadLimit,
    userEmail,
    isMobile,
    setCurrentThreadCount,
    setThreadLimit,
    setPackageType,
    setThreadLimitReached,
    setLimitError,
    setActiveChatId,
    setInput,
    setSingleRowTextareaHeight,
    setChatSingleRowTextareaHeight,
    setIsChatStarted,
    setUserScrolled,
    setHasScrolled,
    setSidebarOpen,
    streamReaderRef,
    activeStreamThreadIdRef,
    isStreamStoppedRef,
    chats,
    setShowUpgradeModal,
    setThreadLimitModalPlan,
    setShowGenerationLimitModal,
    hasCreditsRemainingOnServer,
  ]);

  const handleSelectChat = useCallback(
    async (threadId: string) => {
      // If trying to navigate to "new" chat, check limits
      if (threadId === "new") {
        // Pro-only: block navigation to "new" via UI actions for hobby/basic/free
        if (!canUseProThreadActions) {
          if (setShowUpgradeModal) {
            setThreadLimitModalPlan?.(
              (normalizedPackageType as
                | "pro"
                | "business"
                | "enterprise"
                | "hobby"
                | "free") ?? "hobby",
            );
            setShowUpgradeModal(true);
          }
          if (isMobile) {
            setSidebarOpen(false);
          }
          return;
        }

        if (setShowGenerationLimitModal) {
          const hasCredits = await hasCreditsRemainingOnServer();
          if (!hasCredits) {
            setShowGenerationLimitModal(true);
            if (isMobile) {
              setSidebarOpen(false);
            }
            return;
          }
        }

        // Check thread limit before allowing navigation to new chat (only if credits are available)
        if (threadLimitReached || currentThreadCount >= threadLimit) {
          // Fetch latest thread count to ensure accuracy
          try {
            const res = await fetch(
              `/api/user-packages?email=${encodeURIComponent(userEmail)}`,
              { cache: "no-store" }
            );
            if (res.ok) {
              const json = await res.json();
              const pkg = json?.data ?? json ?? null;
              const plan = ((pkg?.package ?? "hobby") as string).trim().toLowerCase();
              const limit =
                {
                  hobby: 1,
                  pro: 5,
                  business: 20,
                  enterprise: Number.MAX_SAFE_INTEGER,
                  test: Number.MAX_SAFE_INTEGER,
                }[
                plan
                ] || 1;
              setPackageType(plan);
              const count = pkg?.numberOfThreads || 0;
              setCurrentThreadCount(count);
              setThreadLimit(limit);

              if (plan !== "test" && count >= limit) {
                if (setShowUpgradeModal) {
                  setThreadLimitModalPlan?.(
                    plan as
                    | "pro"
                    | "business"
                    | "enterprise"
                    | "hobby"
                    | "free",
                  );
                  setShowUpgradeModal(true);
                  if (isMobile) {
                    setSidebarOpen(false);
                  }
                  return;
                }
                setLimitError(
                  `Thread limit reached. Please delete an existing thread or upgrade your package.`
                );
                setActiveChatId("new");
                if (isMobile) {
                  setSidebarOpen(false);
                }
                return;
              }
            }
          } catch (err) {
            // Error handled silently - user sees limit error message
          }
        }

        // For new chat, no loading animation needed
        setIsLoadingThread(false);
        setActiveChatId(threadId);
        setIsUserSelection(true);
        setUserScrolled(false);
        setHasScrolled(true);

        // Close sidebar on mobile when selecting a chat
        if (isMobile) {
          setSidebarOpen(false);
        }
        return;
      }

      // For existing threads, show loading animation with 1 second delay
      setIsLoadingThread(true);
      setActiveChatId(threadId);
      setIsUserSelection(true); // Mark this as user-initiated

      // Reset scroll state and hide messages during transition
      setUserScrolled(false);
      setHasScrolled(false);

      // Close sidebar on mobile when selecting a chat
      if (isMobile) {
        setSidebarOpen(false);
      }

      // Clear any active stream when switching chats
      if (streamReaderRef.current) {
        streamReaderRef.current.cancel().catch(() => { });
        streamReaderRef.current = null;
        activeStreamThreadIdRef.current = null;
        isStreamStoppedRef.current = true;
      }

      // Pre-scroll the container to bottom while hidden behind skeleton
      requestAnimationFrame(() => {
        if (messagesEndRef.current) {
          const container = messagesEndRef.current.closest(".chat-message-container");
          if (container) {
            container.scrollTo({ top: container.scrollHeight, behavior: "auto" });
          } else {
            messagesEndRef.current.scrollIntoView({
              behavior: "auto",
              block: "end",
            });
          }
        }
      });

      // Smoothly cross-fade from skeleton overlay to content (quick 100ms transition for snappy switching)
      setTimeout(() => {
        setIsLoadingThread(false);
        setHasScrolled(true);
      }, 100);
    },
    [
      canUseProThreadActions,
      normalizedPackageType,
      threadLimitReached,
      currentThreadCount,
      threadLimit,
      userEmail,
      isMobile,
      setPackageType,
      setCurrentThreadCount,
      setThreadLimit,
      setLimitError,
      setActiveChatId,
      setIsLoadingThread,
      setIsUserSelection,
      setUserScrolled,
      setHasScrolled,
      setSidebarOpen,
      streamReaderRef,
      activeStreamThreadIdRef,
      isStreamStoppedRef,
      messagesEndRef,
      chats,
      setShowUpgradeModal,
      setShowGenerationLimitModal,
      hasCreditsRemainingOnServer,
    ]
  );

  const handleDeleteChat = useCallback(
    async (id: string) => {
      // Pro-only: prevent hobby/basic/free from deleting threads
      if (!canUseProThreadActions) {
        setUpgradeModalSource("delete");
        if (setShowUpgradeModal) {
          setThreadLimitModalPlan?.("pro");
          setShowUpgradeModal(true);
        }
        if (isMobile) {
          setSidebarOpen(false);
        }
        return;
      }

      const chat = chats.find((c) => c.id === id);
      setChats((prev) => prev.filter((chat) => chat.id !== id));

      // Navigation behavior based on user plan:
      // - Basic users: Navigate to latest existing thread (if exists)
      // - Pro/Business users: Navigate to latest existing thread (if exists), otherwise welcome view
      const isHobbyOrFree = packageType === "hobby" || packageType === "free";

      if (activeChatId === id) {
        const remainingChats = chats.filter((c) => c.id !== id);
        if (remainingChats.length > 0) {
          // Navigate to the latest thread (first in the list, as they're sorted by createdAt desc)
          const latestThreadId = remainingChats[0].threadId;
          setActiveChatId(latestThreadId || "new");
          setIsChatStarted(true);
        } else {
          // No threads left
          if (isHobbyOrFree) {
            // Basic users: Stay on welcome view (they can create their first thread)
            setActiveChatId("new");
            setIsChatStarted(false);
          } else {
            // Pro/Business users: Go to welcome view
            setActiveChatId("new");
            setIsChatStarted(false);
          }
        }
      }
      // Delete from Next.js API backend if threadId exists
      if (chat && chat.threadId) {
        try {
          // Delete via Next.js API (handles thread deletion and count decrement)
          const res = await fetch(`${apiUrl}/thread/${chat.threadId}`, {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ threadId: chat.threadId, email: userEmail }),
          });
          if (res.ok || res.status === 404) {
            setDeleteMessage("Thread deleted successfully.");
            // Update thread count after deletion
            setCurrentThreadCount((prev) => Math.max(0, prev - 1));
            setThreadLimitReached(false); // Clear limit reached flag since count decreased
            setLimitError(null); // Clear any thread limit errors

            // Immediately purge deleted thread from localStorage cache so it never resurrects
            if (typeof window !== "undefined" && userEmail) {
              try {
                const cachedKey = `pinegen_cached_chats_${userEmail}`;
                const cached = localStorage.getItem(cachedKey);
                if (cached) {
                  const parsed = JSON.parse(cached);
                  if (Array.isArray(parsed)) {
                    const filtered = parsed.filter(
                      (c: any) => c.id !== id && c.threadId !== id && c.threadId !== chat.threadId
                    );
                    localStorage.setItem(cachedKey, JSON.stringify(filtered));
                  }
                }
              } catch { }
            }
          } else {
            setDeleteMessage(
              "Thread deleted locally, but failed to update server."
            );
          }
        } catch (err) {
          setDeleteMessage("Failed to delete thread. Please try again.");
          // Error logged to server via API endpoint
        }
      } else {
        setDeleteMessage("Thread deleted locally.");
      }
      // Auto-hide the message after 5 seconds
      setTimeout(() => setDeleteMessage(""), 5000);
    },
    [
      canUseProThreadActions,
      normalizedPackageType,
      chats,
      activeChatId,
      apiUrl,
      userEmail,
      setChats,
      setActiveChatId,
      setIsChatStarted,
      setDeleteMessage,
      setCurrentThreadCount,
      setThreadLimitReached,
      setLimitError,
      packageType,
    ]
  );

  const handleRenameChat = useCallback(
    async (id: string) => {
      const chat = chats.find((c) => c.id === id || c.threadId === id);
      if (!chat) return;

      const newTitle = (renameValue || "").trim() || chat.title;
      setChats((prev) =>
        prev.map((c) =>
          c.id === id || c.threadId === id || (chat.threadId && c.threadId === chat.threadId)
            ? { ...c, title: newTitle }
            : c
        )
      );
      setRenamingId(null);
      setRenameValue("");
      // Rename in backend if threadId exists
      if (chat.threadId && (renameValue || "").trim()) {
        try {
          await fetch(`${apiUrl}/thread/title`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              threadId: chat.threadId,
              title: newTitle,
            }),
          });
        } catch (error) {
          // Error logged to server via API endpoint
          // Optionally, revert UI state or show error message
        }
      }
    },
    [
      chats,
      renameValue,
      apiUrl,
      setChats,
      setRenamingId,
      setRenameValue,
    ]
  );

  return {
    handleNewChat,
    handleSelectChat,
    handleDeleteChat,
    handleRenameChat,
  };
}

