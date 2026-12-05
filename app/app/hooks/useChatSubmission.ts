"use client";
import { useCallback, useRef } from "react";
import { useChatStore } from "../stores/chatStore";
import { useErrorStore } from "../stores/errorStore";
import { getTodayGroup } from "../utils/dateHelpers";
import { PromptType } from "../../components/PromptTypeSelector";
import { isExplanationRequest } from "../utils/promptTypes";
import type { GenerationStatus } from "../types/chat";


interface UseChatSubmissionProps {
  userEmail: string;
  apiUrl: string;
  aiCodeGenLimitReached: boolean;
  packageType: string;
  sendMessageToAssistant: (
    threadId: string | null,
    userQuery: string,
    isRetry?: boolean,
    retryMessageIndex?: number | null,
    userSelectedType?: PromptType | null,
    isUserSelected?: boolean,
    images?: string[] | null,
  ) => Promise<void>;
  setSendButtonState: (state: "idle" | "generating" | "compiling") => void;
  setShowGenerationLimitModal: (show: boolean) => void;
  setShowUpgradeModal?: (show: boolean) => void;
  setThreadLimitModalPlan?: (
    plan: "pro" | "business" | "enterprise" | "hobby" | "free" | null,
  ) => void;
  isRequestInProgress: () => boolean;
  lastFailedInput: string;
  inputTextareaRef: React.RefObject<HTMLTextAreaElement>;
  chatInputTextareaRef: React.RefObject<HTMLTextAreaElement>;
  activeStreamThreadIdRef: React.MutableRefObject<string | null>;
  setGenerationStatus?: React.Dispatch<React.SetStateAction<GenerationStatus>>;
}

export function useChatSubmission({
  userEmail,
  apiUrl,
  aiCodeGenLimitReached,
  packageType,
  sendMessageToAssistant,
  setSendButtonState,
  setShowGenerationLimitModal,
  setShowUpgradeModal,
  setThreadLimitModalPlan,
  isRequestInProgress,
  lastFailedInput,
  inputTextareaRef,
  chatInputTextareaRef,
  activeStreamThreadIdRef,
  setGenerationStatus,
}: UseChatSubmissionProps) {
  const submissionLockRef = useRef(false);
  const {
    chats,
    activeChatId,
    input,
    attachedImages,
    clearAttachedImages,
    setChats,
    setActiveChatId,
    setInput,
    setSingleRowTextareaHeight,
    setChatSingleRowTextareaHeight,
    setIsChatStarted,
    setUserScrolled,
    setHasScrolled,
    setNewlySubmittedMessageIndex,
  } = useChatStore();
  const { setLimitError } = useErrorStore();

  const isCreditLimitReachedFromPackage = useCallback(
    (pkg: any): boolean => {
      const plan = String(pkg?.package ?? packageType ?? "hobby")
        .trim()
        .toLowerCase();
      if (plan === "test") return false;
      
      // Pro, Business, and Enterprise users are never blocked from generation
      // (They fallback to an optimized model when premium credits are exhausted)
      if (["pro", "business", "enterprise"].includes(plan)) {
        return false;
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
        }[plan as "hobby" | "free"] ?? 5;
      const totalAvailable = Number.isFinite(aiGenLimitRaw) && aiGenLimitRaw > 0
        ? aiGenLimitRaw
        : fallbackBaseByPlan + extraRemaining;

      if (!Number.isFinite(totalAvailable) || totalAvailable <= 0) {
        // Fail open on malformed package rows; backend remains authoritative.
        return false;
      }
      return used >= totalAvailable;
    },
    [packageType],
  );

  // Thread log saving disabled – no-op to avoid sending data to threadlogs
  const saveQueryToThreadLogs = useCallback(
    async (_threadId: string, _userQuery: string, _messageType: string) => {
      return;
    },
    [],
  );

  const submitPrompt = useCallback(
    async (
      promptOverride?: string,
      addToLatestThread?: boolean,
      forceNewMessage?: boolean,
      imagesOverride?: string[] | null,
    ) => {
      let userQuery = promptOverride !== undefined ? promptOverride : input;
      const effectiveImages =
        imagesOverride !== undefined ? imagesOverride : attachedImages;

      if (!userQuery.trim()) {
        return;
      }
      // Prevent multiple concurrent requests
      if (submissionLockRef.current || isRequestInProgress()) return;
      submissionLockRef.current = true;
      try {

      setLimitError(null);
      setSendButtonState("generating");
      setIsChatStarted(true); // Switch out of Welcome View immediately
      setInput(""); // Always clear input immediately on submit
      clearAttachedImages();
      setUserScrolled(false);
      setHasScrolled(true);
      setGenerationStatus?.({
        stage: "preparing",
        phase: "start",
        message: "Preparing Your Request",
        progress: 10,
        isCompiling: false,
        isRegenerating: false,
      });

      // OpenPanel funnel step: app -> input prompt -> send
      setSingleRowTextareaHeight("auto");
      setChatSingleRowTextareaHeight("auto");

      // Dismiss virtual keyboard on iOS/mobile devices when submitting
      try {
        inputTextareaRef.current?.blur();
        chatInputTextareaRef.current?.blur();
        if (
          typeof document !== "undefined" &&
          document.activeElement instanceof HTMLElement
        ) {
          document.activeElement.blur();
        }
      } catch {
        // Safe no-op if DOM is not accessible
      }

      // Reset textarea height to default after sending message
      setTimeout(() => {
        // Handle both WelcomeView and main chat textarea refs
        const textareaToReset =
          inputTextareaRef.current || chatInputTextareaRef.current;
        if (textareaToReset) {
          textareaToReset.style.height = "24px";
        }
      }, 0);

      // IMMEDIATELY add user message to chat UI (optimistic update)
      const userMessageTimestamp = new Date().toISOString();
      const isExplainPrompt = isExplanationRequest(userQuery);
      const userMessage = {
        query: userQuery,
        images: effectiveImages && effectiveImages.length > 0 ? effectiveImages : undefined,
        code: "",
        image_url: "",
        explanation: "",
        type: isExplainPrompt ? "Explain" : "",
        timestamp: userMessageTimestamp,
        overview: null,
        eligible: false,
      };

      // When adding from floating bar or when single-thread plan (hobby/free) already has a thread, reuse existing thread
      const isHobbyOrFree = packageType === "hobby" || packageType === "free";
      const shouldAddToLatest =
        (addToLatestThread || (isHobbyOrFree && chats.length > 0)) &&
        chats.length > 0;
      const effectiveThreadId = shouldAddToLatest
        ? chats[0].threadId
        : activeChatId;
      if (shouldAddToLatest && activeChatId !== chats[0].threadId) {
        setActiveChatId(chats[0].threadId);
      }

      // Track the index of the newly submitted message for animation
      const chat = chats.find((c) => c.threadId === effectiveThreadId);
      const currentMessagesCount = chat?.messages.length || 0;
      if (
        !forceNewMessage &&
        chat &&
        chat.messages.length > 0 &&
        !chat.messages[chat.messages.length - 1].code &&
        !chat.messages[chat.messages.length - 1].image_url &&
        lastFailedInput
      ) {
        // Update the failed message with new query
        setChats((prevChats) =>
          prevChats.map((c) =>
            c.threadId === effectiveThreadId
              ? {
                  ...c,
                  messages: c.messages.map((msg, idx, arr) =>
                    idx === arr.length - 1
                      ? {
                          ...msg,
                          query: userQuery,
                          images: effectiveImages && effectiveImages.length > 0 ? effectiveImages : msg.images,
                          code: "",
                          image_url: "",
                          explanation: "",
                          type: "",
                          overview: null,
                          eligible: false,
                        }
                      : msg,
                  ),
                }
              : c,
          ),
        );
        // Save retry query to threadLogs
        await saveQueryToThreadLogs(effectiveThreadId, userQuery, "retry");
        // Retry: isUserSelected = false (user hasn't confirmed type yet)
        await sendMessageToAssistant(
          effectiveThreadId,
          userQuery,
          true,
          chat.messages.length - 1,
          null, // Backend handles type detection
          false,
          effectiveImages,
        );
        return;
      }

      // If in new chat mode (and not adding to latest), create temporary chat entry with message first
      if (effectiveThreadId === "new") {
        // For Basic/Free users: Check if they already have a thread before creating
        const isHobbyOrFree = packageType === "hobby" || packageType === "free";
        if (isHobbyOrFree && chats.length > 0) {
          setSendButtonState("idle");
          setIsChatStarted(false);
          setGenerationStatus?.({
            stage: "idle",
            phase: null,
            message: "",
            isCompiling: false,
            isRegenerating: false,
          });
          if (setShowUpgradeModal) {
            setThreadLimitModalPlan?.(packageType as "hobby" | "free");
            setShowUpgradeModal(true);
            return;
          }
          setLimitError(
            "You've reached the thread limit for your plan. Please upgrade to create multiple threads.",
          );
          return;
        }

        // Create temporary chat entry immediately with user message (instant optimistic UI)
        const tempThreadId = `temp-${Date.now()}`;
        const initialTitle = (() => {
          const firstLine = userQuery.split("\n")[0].trim();
          if (firstLine.length <= 36) return firstLine;
          const truncated = firstLine.slice(0, 36);
          const lastSpace = truncated.lastIndexOf(" ");
          return (lastSpace > 14 ? truncated.slice(0, lastSpace) : truncated).trim();
        })();
        const tempChat = {
          id: tempThreadId,
          title: initialTitle,
          dateGroup: getTodayGroup(),
          messages: [userMessage],
          threadId: tempThreadId,
          createdAt: userMessageTimestamp,
        };
        setChats((prevChats) => [tempChat, ...prevChats]);
        setActiveChatId(tempThreadId);
        // Set the newly submitted message index for animation
        setNewlySubmittedMessageIndex(0);
        // Clear the flag after animation completes
        setTimeout(() => setNewlySubmittedMessageIndex(null), 800);

        // For Pro/Business/Test users, proactively check thread limits before calling /thread/create
        try {
          const res = await fetch(
            `/api/user-packages?email=${encodeURIComponent(userEmail)}`,
            { cache: "no-store" },
          );
          if (res.ok) {
            const json = await res.json();
            const pkg = json?.data ?? json ?? null;
            const plan = ((pkg?.package ?? packageType ?? "hobby") as string)
              .toLowerCase()
              .trim();
            const limit =
              {
                hobby: 1,
                pro: 5,
                business: 20,
                enterprise: Number.MAX_SAFE_INTEGER,
                test: Number.MAX_SAFE_INTEGER,
              }[plan] || 1;
            const count = pkg?.numberOfThreads || 0;
            const isLimitReachedOnServer = isCreditLimitReachedFromPackage(pkg);

            if (isLimitReachedOnServer) {
              setLimitError(
                "AI code generation limit reached. Please renew your plan or buy extra credits.",
              );
              setChats((prevChats) =>
                prevChats.filter((c) => c.threadId !== tempThreadId),
              );
              setActiveChatId("new");
              setIsChatStarted(false);
              setSendButtonState("idle");
              setGenerationStatus?.({
                stage: "idle",
                phase: null,
                message: "",
                isCompiling: false,
                isRegenerating: false,
              });
              setShowGenerationLimitModal(true);
              setInput(userQuery); // Restore input so it's not lost
              return;
            }

            // If at or above limit (for all non-test plans), show the existing upgrade/thread-limit modal
            if (plan !== "test" && count >= limit) {
              setChats((prevChats) =>
                prevChats.filter((c) => c.threadId !== tempThreadId),
              );
              setActiveChatId("new");
              setIsChatStarted(false);
              setSendButtonState("idle");
              setGenerationStatus?.({
                stage: "idle",
                phase: null,
                message: "",
                isCompiling: false,
                isRegenerating: false,
              });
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
              } else {
                setLimitError(
                  "Thread limit reached. Please delete an existing thread or upgrade your package.",
                );
              }
              return;
            }
          }
        } catch {
          // Ignore pre-check errors; backend will still enforce limits if needed
        }

        let threadId = null;
        try {
          // Create thread via Next.js API (handles thread creation and limit checking)
          const res = await fetch(`${apiUrl}/thread/create`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: userEmail }),
          });
          const data = await res.json();
          if (res.status === 403) {
            const err =
              data.error && String(data.error).trim().toLowerCase();
            const isThreadLimit =
              data.threadLimitReached === true ||
              err === "thread_limit_reached" ||
              (!!err && err.includes("thread limit"));
            if (isThreadLimit && setShowUpgradeModal) {
              const plan = (
                data.packageType ??
                packageType ??
                "hobby"
              )
                .trim()
                .toLowerCase();
              setThreadLimitModalPlan?.(
                plan as
                  | "pro"
                  | "business"
                  | "enterprise"
                  | "hobby"
                  | "free",
              );
              setShowUpgradeModal(true);
            } else if (isHobbyOrFree && setShowUpgradeModal) {
              setThreadLimitModalPlan?.(packageType as "hobby" | "free");
              setShowUpgradeModal(true);
            } else {
              setLimitError(
                data.error || "Thread or code generation limit reached.",
              );
            }
            setChats((prevChats) =>
              prevChats.filter((c) => c.threadId !== tempThreadId),
            );
            setActiveChatId("new");
            setSendButtonState("idle");
            setIsChatStarted(false);
            setGenerationStatus?.({
              stage: "idle",
              phase: null,
              message: "",
              isCompiling: false,
              isRegenerating: false,
            });
            return;
          }
          if (!res.ok) {
            const detail =
              (data && (data.detail || data.error)) || "Failed to create thread.";
            const detailStr = String(detail);
            const isThreadLimit400 =
              res.status === 400 &&
              detailStr.toLowerCase().includes("thread creation limit reached");

            if (isThreadLimit400 && setShowUpgradeModal) {
              // Try to infer plan from detail message, then fall back to response/packageType
              const match = detailStr.match(/plan '([^']+)'/i);
              const inferredPlan =
                (match && match[1]) ||
                data.packageType ||
                packageType ||
                "hobby";
              const normalizedPlan = String(inferredPlan).trim().toLowerCase();

              setThreadLimitModalPlan?.(
                normalizedPlan as
                  | "pro"
                  | "business"
                  | "enterprise"
                  | "hobby"
                  | "free",
              );
              setShowUpgradeModal(true);
            } else {
              setLimitError(detailStr);
            }
            // Remove the temporary chat entry on error
            setChats((prevChats) =>
              prevChats.filter((c) => c.threadId !== tempThreadId),
            );
            setActiveChatId("new");
            setSendButtonState("idle");
            setIsChatStarted(false);
            setGenerationStatus?.({
              stage: "idle",
              phase: null,
              message: "",
              isCompiling: false,
              isRegenerating: false,
            });
            return;
          }
          threadId = data.threadId;
          // Store the threadId in ref for use in stop handler
          if (threadId) {
            activeStreamThreadIdRef.current = threadId;
          }
          // Update the temporary chat with the real threadId
          if (threadId) {
            setChats((prevChats) =>
              prevChats.map((c) =>
                c.threadId === tempThreadId
                  ? {
                      ...c,
                      id: threadId,
                      threadId: threadId,
                    }
                  : c,
              ),
            );
            setActiveChatId(threadId);
          }
        } catch (err) {
          setLimitError("Failed to create thread.");
          // Remove the temporary chat entry on error
          setChats((prevChats) =>
            prevChats.filter((c) => c.threadId !== tempThreadId),
          );
          setActiveChatId("new");
          setSendButtonState("idle");
          setIsChatStarted(false);
          setGenerationStatus?.({
            stage: "idle",
            phase: null,
            message: "",
            isCompiling: false,
            isRegenerating: false,
          });
          return;
        }
        if (!threadId) {
          // Remove the temporary chat entry if no threadId
          setChats((prevChats) =>
            prevChats.filter((c) => c.threadId !== tempThreadId),
          );
          setActiveChatId("new");
          setSendButtonState("idle");
          setIsChatStarted(false);
          setGenerationStatus?.({
            stage: "idle",
            phase: null,
            message: "",
            isCompiling: false,
            isRegenerating: false,
          });
          return;
        }
        // Save query to threadLogs before sending to assistant
        await saveQueryToThreadLogs(threadId, userQuery, "new_thread");

        // Continue to send message below
        // First send: isUserSelected = false (user hasn't confirmed type yet)
        await sendMessageToAssistant(
          threadId,
          userQuery,
          false,
          null,
          null, // Backend handles type detection
          false,
          effectiveImages,
        );
        return;
      }

      // Existing chat logic (for threads already in sidebar, or latest thread when addToLatestThread)
      const chatObj = chats.find((c) => c.threadId === effectiveThreadId);
      if (!chatObj) return;
      const threadIdObj = chatObj.threadId;

      // Add user message immediately to existing chat
      setChats((prevChats) =>
        prevChats.map((c) =>
          c.threadId === effectiveThreadId
            ? {
                ...c,
                messages: [...c.messages, userMessage],
                lastMessageAt: userMessageTimestamp,
              }
            : c,
        ),
      );
      // Set the newly submitted message index for animation
      setNewlySubmittedMessageIndex(currentMessagesCount);
      // Clear the flag after animation completes
      setTimeout(() => setNewlySubmittedMessageIndex(null), 800);

      // Save query to threadLogs before sending to assistant
      await saveQueryToThreadLogs(threadIdObj, userQuery, "existing_thread");

      // First send: isUserSelected = false (user hasn't confirmed type yet)
      await sendMessageToAssistant(
        threadIdObj,
        userQuery,
        false,
        null,
        null, // Backend handles type detection
        false,
        effectiveImages,
      );
      } finally {
        submissionLockRef.current = false;
      }
    },
    [
      input,
      attachedImages,
      clearAttachedImages,
      activeChatId,
      chats,
      aiCodeGenLimitReached,
      lastFailedInput,
      sendMessageToAssistant,
      setSendButtonState,
      setShowGenerationLimitModal,
      isRequestInProgress,
      setChats,
      setActiveChatId,
      setInput,
      setSingleRowTextareaHeight,
      setChatSingleRowTextareaHeight,
      setIsChatStarted,
      setUserScrolled,
      setHasScrolled,
      setNewlySubmittedMessageIndex,
      setLimitError,
      saveQueryToThreadLogs,
      userEmail,
      apiUrl,
      packageType,
      setShowUpgradeModal,
      setThreadLimitModalPlan,
      inputTextareaRef,
      chatInputTextareaRef,
      activeStreamThreadIdRef,
      isCreditLimitReachedFromPackage,
    ],
  );

  const handleSubmit = useCallback(
    async (
      e: React.FormEvent,
      promptOverride?: string,
      addToLatestThread?: boolean,
      forceNewMessage?: boolean,
      imagesOverride?: string[] | null,
    ) => {
      e.preventDefault();
      await submitPrompt(promptOverride, addToLatestThread, forceNewMessage, imagesOverride);
    },
    [submitPrompt],
  );

  const releaseSubmissionGate = useCallback(() => {
    submissionLockRef.current = false;
  }, []);

  return {
    handleSubmit,
    submitPrompt,
    saveQueryToThreadLogs,
    releaseSubmissionGate,
  };
}
