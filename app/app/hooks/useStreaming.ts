"use client";
import { useCallback, useEffect, useRef } from "react";
import React from "react";
import { PromptType } from "../../components/PromptTypeSelector";
import {
  getBackendType,
  getFrontendType,
  getDatabaseTypeFromBackend,
  BackendPromptType,
} from "../../utils/promptTypeMappings";
import { Chat, GenerationStatus, GenerationStatusLogEntry } from "../types/chat";
import { isCompilationError } from "../utils/messageState";
import { socketService, SOCKET_EVENTS } from "../services/socketService";
import {
  streamPhaseStatusMessage,
  type StreamCodePhase,
  type StreamClarificationPollData,
} from "../types/aiStream";
import { isExplanationRequest } from "../utils/promptTypes";

export function deriveStageFromMessage(message: string, currentStage: string): string {
  const msg = message.toLowerCase();
  
  if (msg.includes("keyword") || msg.includes("search")) {
    return "extracting_keywords";
  }
  if (msg.includes("extracting requirements") || msg.includes("analyzing requirements") || msg.includes("processing requirements")) {
    return "extracting_requirements";
  }
  if (msg.includes("checklist") && msg.includes("generat")) {
    return "generating_checklist";
  }
  if (msg.includes("validating requirements") || msg.includes("checklist validation")) {
    return "validating_requirements";
  }
  if (msg.includes("repairing requirements") || msg.includes("repairing code")) {
    return "repairing_requirements";
  }
  if (msg.includes("code compilation started") || msg.includes("validating your script") || msg.includes("compiling")) {
    return "compiling";
  }
  if (msg.includes("fixing build errors") || msg.includes("refining") || msg.includes("bugfix")) {
    return "fixing_build_errors";
  }
  if (msg.includes("searching for trading logics") || msg.includes("trading logic")) {
    return "searching_for_trading_logics";
  }
  if (msg.includes("analyzing output")) {
    return "analyzing_output";
  }
  
  return currentStage;
}

export function sanitizeStatusMessage(message: string): string {
  if (!message || typeof message !== "string") return "";
  const trimmed = message.trim();
  const lower = trimmed.toLowerCase();

  if (lower.includes("user intent is identified") || lower.includes("intent is identified")) {
    return "Analyzing trading idea";
  }
  if (lower === "extracting requirements" || lower === "extracting_requirements") {
    return "Extracting strategy requirements";
  }
  if (lower.includes("searching for trading logics") || lower.includes("trading logic")) {
    return "Searching trading patterns";
  }
  if (lower.includes("generating checklist")) {
    return "Building validation checklist";
  }
  if (lower.includes("validating requirements")) {
    return "Validating strategy requirements";
  }
  if (lower.includes("repairing requirements")) {
    return "Refining strategy requirements";
  }
  if (lower.includes("code compilation started")) {
    return "Compiling with TradingView v6";
  }
  if (lower.includes("fixing build errors")) {
    return "Fixing compiler issues";
  }
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}


interface LogEntry {
  message: string;
  level: string;
  context?: any;
  timestamp: string;
}

class BatchedLogger {
  private logBuffer: LogEntry[] = [];
  private flushTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly BATCH_SIZE = 10; // Send when buffer reaches this size
  private readonly FLUSH_INTERVAL = 2000; // Send every 2 seconds
  private readonly MAX_BUFFER_SIZE = 50; // Prevent unbounded growth

  /**
   * Add a log entry to the buffer
   * @param immediate - If true, send immediately (for critical logs like errors)
   */
  addLog(entry: LogEntry, immediate: boolean = false): void {
    // For critical logs (errors), send immediately
    if (immediate || entry.level === "error") {
      this.sendLogImmediate(entry);
      return;
    }

    // Prevent buffer overflow
    if (this.logBuffer.length >= this.MAX_BUFFER_SIZE) {
      // Flush existing buffer and add new entry
      this.flush();
    }

    this.logBuffer.push(entry);

    // Auto-flush when batch size is reached
    if (this.logBuffer.length >= this.BATCH_SIZE) {
      this.flush();
    } else {
      // Schedule flush if not already scheduled
      if (!this.flushTimer) {
        this.flushTimer = setTimeout(() => {
          this.flush();
        }, this.FLUSH_INTERVAL);
      }
    }
  }

  /**
   * Send a single log immediately (for critical errors)
   */
  private sendLogImmediate(entry: LogEntry): void {
    fetch("/api/frontend-log", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(entry),
    }).catch(() => {
      // Silently fail - don't break the flow if logging fails
    });
  }

  /**
   * Flush all buffered logs in a single batch
   */
  flush(): void {
    if (this.logBuffer.length === 0) {
      if (this.flushTimer) {
        clearTimeout(this.flushTimer);
        this.flushTimer = null;
      }
      return;
    }

    // Clear timer
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }

    // Send all logs in batch
    const logsToSend = [...this.logBuffer];
    this.logBuffer = [];

    // Send batch as single request (if API supports it) or multiple parallel requests
    // For now, we'll send them in parallel but batched to reduce overhead
    Promise.all(
      logsToSend.map((entry) =>
        fetch("/api/frontend-log", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(entry),
        }).catch(() => { }),
      ),
    ).catch(() => {
      // Silently fail
    });
  }

  /**
   * Clear buffer without sending (e.g., on stream cancellation)
   */
  clear(): void {
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
    this.logBuffer = [];
  }
}

// Helper function to get device type
const getDeviceType = () => {
  if (typeof navigator !== "undefined") {
    const ua = navigator.userAgent;
    if (
      /Mobi|Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)
    ) {
      return "mobile";
    }
  }
  return "desktop"; // Changed from "pc" to match validation schema: "desktop" | "mobile" | "tablet" | "unknown"
};

interface UseStreamingProps {
  setAssistantLoading: (loading: boolean) => void;
  setGenerationError: (error: string) => void;
  setLastFailedInput: (input: string) => void;
  setLastFailedThreadId: (threadId: string | null) => void;
  setLimitError: (error: string | null) => void;
  setShowGenerationLimitModal?: (show: boolean) => void;
  setCreditLimitMessage: (
    message: { type: "warning" | "error"; message: string } | null,
  ) => void;
  setSendButtonState: (
    state:
      | "idle"
      | "generating"
      | "compiling"
      | ((
        prev: "idle" | "generating" | "compiling",
      ) => "idle" | "generating" | "compiling"),
  ) => void;
  setGenerationStatus: (
    status: GenerationStatus | ((prev: GenerationStatus) => GenerationStatus),
  ) => void;
  setIsPreparingStatusConfirmed: (confirmed: boolean) => void;
  setCanShowStopButton: (show: boolean) => void;
  setGenerationStatusLog: (
    log:
      | GenerationStatusLogEntry[]
      | ((prev: GenerationStatusLogEntry[]) => GenerationStatusLogEntry[])
  ) => void;
  setChats: (chats: Chat[] | ((prev: Chat[]) => Chat[])) => void;
  setCodeResetKey: (key: number | ((prev: number) => number)) => void;
  setIsServerBusy: (busy: boolean) => void;
  setShowServerBusyAlert: (show: boolean) => void;
  lastImageUrlRef: React.MutableRefObject<string | null>;
  currentImageGenerationThreadIdRef: React.MutableRefObject<string | null>;
  stopButtonDelayTimerRef: React.MutableRefObject<ReturnType<
    typeof setTimeout
  > | null>;
  promptStartTimeRef: React.MutableRefObject<string | null>;
  streamReaderRef: React.MutableRefObject<ReadableStreamDefaultReader<Uint8Array> | null>;
  activeStreamThreadIdRef: React.MutableRefObject<string | null>;
  isStreamStoppedRef: React.MutableRefObject<boolean>;
  exhaustedCompileRef: React.MutableRefObject<boolean>;
  exhaustedSavedRef: React.MutableRefObject<boolean>;
  userEmail: string;
  apiUrl: string;
  packageType: string;
  generationStatus: GenerationStatus;
  afterGeneration: () => void;
}

export function useStreaming({
  setAssistantLoading,
  setGenerationError,
  setLastFailedInput,
  setLastFailedThreadId,
  setLimitError,
  setShowGenerationLimitModal,
  setCreditLimitMessage,
  setSendButtonState,
  setGenerationStatus,
  setIsPreparingStatusConfirmed,
  setCanShowStopButton,
  setGenerationStatusLog,
  setChats,
  setCodeResetKey,
  setIsServerBusy,
  setShowServerBusyAlert,
  lastImageUrlRef,
  currentImageGenerationThreadIdRef,
  stopButtonDelayTimerRef,
  promptStartTimeRef,
  streamReaderRef,
  activeStreamThreadIdRef,
  isStreamStoppedRef,
  exhaustedCompileRef,
  exhaustedSavedRef,
  userEmail,
  apiUrl,
  packageType,
  generationStatus,
  afterGeneration,
}: UseStreamingProps) {
  // Create batched logger instance (persists across renders)
  const batchedLoggerRef = useRef<BatchedLogger | null>(null);
  if (!batchedLoggerRef.current) {
    batchedLoggerRef.current = new BatchedLogger();
  }
  const batchedLogger = batchedLoggerRef.current;
  // Synchronous single-flight lock to prevent duplicate/parallel submissions.
  const requestLockRef = useRef(false);
  // Bumped on each new stream and on stop so stale async work cannot clobber state.
  const streamGenerationRef = useRef(0);
  const socketStreamCleanupRef = useRef<(() => void) | null>(null);
  const generationStatusRef = useRef<GenerationStatus>(generationStatus);
  useEffect(() => {
    generationStatusRef.current = generationStatus;
  }, [generationStatus]);

  /**
   * Prod-safe stop/reset that makes the UI immediately usable again.
   *
   * Important: This intentionally releases the single-flight lock and resets the
   * request lifecycle state even if the previous async stream loop is still
   * unwinding. Downstream stream handlers must tolerate late events by checking
   * cancellation / request identity (handled via reader cancellation + stop ref).
   */
  const stopActiveStream = useCallback(async () => {
    // Invalidate any in-flight async stream work (read loop, finally blocks, etc.).
    streamGenerationRef.current += 1;

    // Mark stopped first so any loops can bail quickly.
    isStreamStoppedRef.current = true;

    // Tear down socket stream listeners for the cancelled request.
    if (socketStreamCleanupRef.current) {
      try {
        socketStreamCleanupRef.current();
      } catch {
        // Cleanup should never block stop.
      } finally {
        socketStreamCleanupRef.current = null;
      }
    }

    // Cancel local stream reader to stop processing immediately.
    if (streamReaderRef.current) {
      try {
        await streamReaderRef.current.cancel();
      } catch {
        // Reader may already be cancelled/closed.
      } finally {
        streamReaderRef.current = null;
      }
    }

    // Clear stop button timer if any.
    if (stopButtonDelayTimerRef.current) {
      clearTimeout(stopButtonDelayTimerRef.current);
      stopButtonDelayTimerRef.current = null;
    }

    // Clear stream-scoped refs so next run starts cleanly.
    activeStreamThreadIdRef.current = null;
    lastImageUrlRef.current = null;
    currentImageGenerationThreadIdRef.current = null;

    // Reset UI lifecycle state.
    setAssistantLoading(false);
    setIsPreparingStatusConfirmed(false);
    setCanShowStopButton(false);
    setSendButtonState("idle");
    setGenerationStatus((prev) => ({
      ...prev,
      stage: "idle",
      phase: null,
      message: "",
      progress: 0,
      isCompiling: false,
      isRegenerating: false,
    }));

    // Drop any buffered logs from the cancelled stream.
    batchedLogger.clear();

    // Most critical: release single-flight lock so the user can submit again.
    requestLockRef.current = false;
  }, [
    activeStreamThreadIdRef,
    batchedLogger,
    currentImageGenerationThreadIdRef,
    isStreamStoppedRef,
    lastImageUrlRef,
    setAssistantLoading,
    setCanShowStopButton,
    setGenerationStatus,
    setIsPreparingStatusConfirmed,
    setSendButtonState,
    stopButtonDelayTimerRef,
    streamReaderRef,
  ]);

  const sendMessageToAssistant = useCallback(
    async (
      threadId: string | null,
      userQuery: string,
      isRetry = false,
      retryMessageIndex: number | null = null,
      userSelectedType: PromptType | null = null,
      isUserSelected: boolean = true,
      images?: string[] | null,
    ) => {
      if (requestLockRef.current) {
        batchedLogger.addLog({
          message: "Skipped duplicate request: stream already active",
          level: "warn",
          context: {
            threadId,
            isRetry,
            userQueryLength: userQuery?.length ?? 0,
          },
          timestamp: new Date().toISOString(),
        });
        return;
      }

      const streamGeneration = ++streamGenerationRef.current;
      isStreamStoppedRef.current = false;
      requestLockRef.current = true;
      try {
        setGenerationError("");
        setLastFailedInput("");
        setLastFailedThreadId(null);
        setLimitError(null);
        setCreditLimitMessage(null); // Clear credit limit message when submitting new request
        setSendButtonState("generating");
        // Reset compile-exhaustion flags per request (they're refs and otherwise can leak between runs)
        exhaustedCompileRef.current = false;
        exhaustedSavedRef.current = false;

        // Clear previous generation's image URL to prevent stale images from appearing
        lastImageUrlRef.current = null;
        currentImageGenerationThreadIdRef.current = null;

        // Reset generation status - show "Preparing Your Request" or "Explaining..." immediately
        const isExplainPrompt =
          userSelectedType === "explain" ||
          isExplanationRequest(userQuery, userSelectedType);

        setGenerationStatus({
          stage: isExplainPrompt ? "generating" : "preparing",
          phase: isExplainPrompt ? "explaining" : null,
          message: isExplainPrompt ? "Explaining..." : "Preparing Your Request",
          intent: isExplainPrompt ? "EXPLAIN" : null,
          isCompiling: false,
          isRegenerating: false,
          stageStartedAt: Date.now(),
        });
        // Reset backend confirmation flag - stop button will be disabled until backend confirms
        setIsPreparingStatusConfirmed(false);
        // Stop is available for the whole stream (no artificial delay)
        setCanShowStopButton(true);
        if (stopButtonDelayTimerRef.current) {
          clearTimeout(stopButtonDelayTimerRef.current);
          stopButtonDelayTimerRef.current = null;
        }
        // Reset status log
        setGenerationStatusLog([
          {
            time: new Date().toISOString(),
            type: "status",
            stage: isExplainPrompt ? "generating" : "preparing",
            phase: isExplainPrompt ? "explaining" : null,
            message: isExplainPrompt ? "Explaining..." : "Preparing Your Request",
          },
        ]);
        const deviceType = getDeviceType();
        // Record the time when the prompt was sent
        promptStartTimeRef.current = new Date().toISOString();
        const streamStartTime = Date.now();

        // Log stream initiation to server/terminal (batched)
        batchedLogger.addLog({
          message: "[STREAM] Starting stream request",
          level: "info",
          context: {
            threadId,
            userQueryLength: userQuery.length,
            userSelectedType,
            isRetry,
            timestamp: promptStartTimeRef.current,
            userEmail: userEmail?.substring(0, 10) + "...",
          },
          timestamp: new Date().toISOString(),
        });

        // Pre-check AI code generation limit before starting code generation
        try {
          // Ensure email is valid before making request
          if (
            !userEmail ||
            typeof userEmail !== "string" ||
            !userEmail.trim()
          ) {
            batchedLogger.addLog({
              message: "Invalid or missing userEmail, skipping pre-check",
              level: "warn",
              context: { threadId },
              timestamp: new Date().toISOString(),
            });
            // Continue without pre-check if email is invalid
          } else {
            // Ensure deviceType is valid (desktop, mobile, tablet, or unknown)
            const validDeviceTypes = [
              "desktop",
              "mobile",
              "tablet",
              "unknown",
            ] as const;
            const validDeviceType = validDeviceTypes.includes(deviceType as any)
              ? deviceType
              : "desktop"; // Default to desktop if invalid

            // Build request body matching validation schema exactly
            // Schema: email (required), promptInput (optional), generatedCode (optional), deviceType (optional)
            const requestBody: {
              email: string;
              promptInput?: string;
              deviceType?: string;
            } = {
              email: userEmail.trim().toLowerCase(), // Email validation expects lowercase
            };

            // Only include optional fields if they have values
            if (userQuery && userQuery.trim()) {
              requestBody.promptInput = userQuery.trim();
            }

            // Include deviceType (optional but recommended)
            requestBody.deviceType = validDeviceType;

            const preCheckRes = await fetch("/api/ai/generate", {
              method: "POST",
              credentials: "include",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify(requestBody),
            });

            if (preCheckRes.status === 403) {
              let message = "AI code generation limit reached.";
              try {
                const data = await preCheckRes.json();
                if (data.error) {
                  message = data.error.replace(
                    "Please wait for your next billing cycle or contact support.",
                    "Please renew your plan.",
                  );
                }
              } catch {
                // Ignore JSON parse errors here
              }

              setLimitError(message);
              setShowGenerationLimitModal?.(true);
              setAssistantLoading(false);
              setLastFailedInput(userQuery);
              return;
            }

            // Handle validation errors (400 Bad Request)
            if (preCheckRes.status === 400) {
              try {
                const errorData = await preCheckRes.json();
                batchedLogger.addLog(
                  {
                    message: "Validation error from /api/ai/generate",
                    level: "error",
                    context: {
                      errorData,
                      details: errorData.details,
                      requestBody,
                      threadId,
                      userEmail,
                    },
                    timestamp: new Date().toISOString(),
                  },
                  true,
                ); // Send immediately for errors
              } catch {
                // Ignore JSON parse errors
              }
              // Don't block the flow on validation errors - continue with generation
              // The backend will handle the limit check during actual generation
            } else if (!preCheckRes.ok) {
              // Log other errors but don't block
              batchedLogger.addLog({
                message: `Pre-check returned status ${preCheckRes.status}, continuing anyway`,
                level: "warn",
                context: { status: preCheckRes.status, threadId, userEmail },
                timestamp: new Date().toISOString(),
              });
            }
          }
        } catch (err) {
          batchedLogger.addLog(
            {
              message: "Error checking code generation limit",
              level: "error",
              context: {
                error: err instanceof Error ? err.message : String(err),
                errorStack: err instanceof Error ? err.stack : undefined,
                threadId,
                userEmail,
              },
              timestamp: new Date().toISOString(),
            },
            true,
          ); // Send immediately for errors
          // Don't block the flow on pre-check errors - continue with generation
          // The backend will handle the limit check during actual generation
        }
        // Note: User message is already added optimistically in handleSubmit/handleSubmitWithPrompt
        // before this function is called, so we skip adding it here for non-retry cases.
        if (isRetry) {
          // On retry, clear code/image for the failed message
          setChats((prevChats) =>
            prevChats.map((chat) => {
              if (chat.threadId === threadId && retryMessageIndex !== null) {
                const updatedMessages = chat.messages.map((msg, idx) =>
                  idx === retryMessageIndex
                    ? {
                      ...msg,
                      code: "",
                      image_url: "",
                      explanation: "",
                      type: "",
                      overview: null,
                      eligible: false,
                    }
                    : msg,
                );
                return { ...chat, messages: updatedMessages };
              }
              return chat;
            }),
          );
        }
        // Call FastAPI /event/stream
        // Declare stream metrics at the start for error handling
        let eventCount = 0;
        let bytesReceived = 0;
        let firstEventTime: number | null = null;
        let lastEventTime: number | null = null;

        // Backend handles type detection - always send null
        const backendType = null;

        let socketStreamCleanup: (() => void) | null = null;
        try {
          const requestPrepTime = Date.now();
          const socket = await socketService.connect(apiUrl);
          const sid = socket.id;

          // Log to application logs instead of console (batched)
          batchedLogger.addLog({
            message: "Sending to backend",
            level: "info",
            context: {
              threadId,
              userQuery: userQuery.substring(0, 100) + "...",
              backendType: null, // Backend handles type detection
              userEmail,
              queryLength: userQuery.length,
              isRetry,
              prepTime: requestPrepTime - streamStartTime,
            },
            timestamp: new Date().toISOString(),
          });

          const requestBody: {
            thread_id: string | null;
            user_prompt: string;
            user_selected_type: null;
            sid: string;
            images?: string[] | null;
          } = {
            thread_id: threadId || null, // Ensure thread_id is explicitly set (can be null for new threads)
            user_prompt: userQuery,
            user_selected_type: null, // Backend handles type detection
            sid,
            ...(images && images.length > 0 ? { images } : {}),
          };

          const socketStream = socketService.createEventReadableStream({
            eventName: SOCKET_EVENTS.AI_STREAM,
            threadId: threadId || undefined,
          });
          socketStreamCleanup = socketStream.cleanup;
          socketStreamCleanupRef.current = socketStream.cleanup;

          const fetchStartTime = Date.now();
          const response = await fetch(`${apiUrl}/event/stream`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(requestBody),
          });

          const fetchDuration = Date.now() - fetchStartTime;
          const responseStatus = response.status;
          const responseOk = response.ok;

          // Log to application logs instead of console (batched)
          batchedLogger.addLog({
            message: "Request sent to backend",
            level: responseOk ? "info" : "warn",
            context: {
              url: `${apiUrl}/event/stream`,
              requestBody,
              threadIdType: typeof threadId,
              threadIdValue: threadId,
              userEmail,
              responseStatus,
              responseOk,
              fetchDuration,
              contentType: response.headers.get("content-type"),
            },
            timestamp: new Date().toISOString(),
          });

          if (response.status === 403) {
            const data = await response.json();
            const errorMessage =
              data.error?.replace(
                "Please wait for your next billing cycle or contact support.",
                "Please renew your plan.",
              ) || "AI code generation limit reached.";
            const limitType = data.limit_type || "unknown";
            const remainingQuota = data.remaining || 0;
            const resetTime = data.reset_at || "unknown";

            batchedLogger.addLog(
              {
                message: `❌ RATE LIMIT EXCEEDED: ${errorMessage} (${limitType} limit)`,
                level: "error",
                context: {
                  errorType: "Rate Limit / Quota Exceeded (HTTP 403)",
                  limitType,
                  remainingQuota,
                  resetTime,
                  status: response.status,
                  error: errorMessage,
                  threadId,
                  userEmail,
                  userQuery: userQuery.substring(0, 150),
                  fullResponseData: data,
                  endpoint: `${apiUrl}/event/stream`,
                  timeSinceStart: Date.now() - streamStartTime,
                  requestMetadata: {
                    userSelectedType: backendType,
                    queryLength: userQuery.length,
                  },
                },
                timestamp: new Date().toISOString(),
              },
              true,
            ); // Send immediately for errors

            setLimitError(errorMessage);
            setAssistantLoading(false);
            socketStreamCleanup?.();
            return;
          }

          // Handle other HTTP errors
          if (!response.ok && response.status !== 403) {
            let errorBody = null;
            try {
              const contentType = response.headers.get("content-type");
              if (contentType && contentType.includes("application/json")) {
                errorBody = await response.clone().json();
              } else {
                const text = await response.clone().text();
                errorBody = text.substring(0, 500);
              }
            } catch (e) {
              errorBody = "Could not parse error response";
            }

            const errorCategory =
              response.status >= 500
                ? "Server Error"
                : response.status >= 400
                  ? "Client Error"
                  : "Unknown Error";

            batchedLogger.addLog(
              {
                message: `❌ HTTP ${errorCategory}: ${response.status} ${response.statusText} - ${errorBody?.message || errorBody?.error || "Request failed"}`,
                level: "error",
                context: {
                  errorType: `HTTP ${errorCategory} (${response.status})`,
                  errorCategory,
                  status: response.status,
                  statusText: response.statusText,
                  errorBody,
                  threadId,
                  userEmail,
                  userQuery: userQuery.substring(0, 150),
                  endpoint: `${apiUrl}/event/stream`,
                  contentType: response.headers.get("content-type"),
                  timeSinceStart: Date.now() - streamStartTime,
                  requestMetadata: {
                    userSelectedType: backendType,
                    queryLength: userQuery.length,
                    hasThreadId: !!threadId,
                  },
                },
                timestamp: new Date().toISOString(),
              },
              true,
            ); // Send immediately for errors
          }
          // Parse SSE stream
          let code = "";
          let image_url = "";
          let explanation = ""; // Track explanation from explain node events
          let isTextStreaming = false; // Track if we're currently streaming text (type 4 chunks)
          let currentIntent: string | null = null; // Track current intent (EXPLAIN, CONSULT, SMALL_TALK, etc.)
          let requestCost: number | null = null; // Request cost (credits) from stream event type 101
          let usageRecorded = false;

          /** Per 8→9 session: append-only buffer; `code` mirrors buffer while streaming. */
          let streamCodePhase: StreamCodePhase = null;
          let codeStreamBuffer = "";
          let isCodeStreamActive = false;
          /** Throttle code UI flushes so thousands of chunks don't freeze the renderer. */
          let lastCodeUiFlushAt = 0;
          const CODE_UI_FLUSH_INTERVAL_MS = 60;

          const pushCodeToUi = (
            displayCode: string,
            streaming: boolean,
            extra?: Record<string, unknown>,
          ) => {
            const isExplain =
              currentIntent === "EXPLAIN" ||
              userSelectedType === "explain" ||
              isExplanationRequest(
                userQuery,
                userSelectedType,
                currentIntent,
                generationStatusRef.current?.phase,
              );
            if (isExplain) {
              return;
            }

            setChats((prevChats) =>
              prevChats.map((chat) => {
                if (chat.threadId !== threadId) return chat;
                return {
                  ...chat,
                  messages: chat.messages.map((msg, idx, arr) =>
                    idx === arr.length - 1
                      ? {
                        ...msg,
                        code: displayCode,
                        isStreaming: streaming,
                        codeStreamPhase: streamCodePhase,
                        type: msg.type || "Generate",
                        ...extra,
                      }
                      : msg,
                  ),
                };
              }),
            );
          };

          const recordGenerationUsage = async (
            responseTypeForDb: string,
            codeSnapshot: string,
            explanationSnapshot: string,
          ) => {
            if (usageRecorded || !userEmail) return;
            try {
              const repliedAt = new Date().toISOString();
              const res = await fetch("/api/ai/generate", {
                method: "POST",
                credentials: "include",
                headers: {
                  "Content-Type": "application/json",
                  Accept: "text/event-stream",
                },
                body: JSON.stringify({
                  email: userEmail,
                  promptInput: userQuery,
                  generatedCode: codeSnapshot || "",
                  explanation: explanationSnapshot || "",
                  finalizeUsage: true,
                  responseType: responseTypeForDb || "Generate",
                  deviceType,
                  promptedAt: promptStartTimeRef?.current,
                  repliedAt,
                }),
              });
              if (res.status === 403) {
                const data = await res.json().catch(() => ({}));
                setLimitError(
                  data.error?.replace(
                    "Please wait for your next billing cycle or contact support.",
                    "Please renew your plan.",
                  ) || "AI code generation limit reached.",
                );
                setShowGenerationLimitModal?.(true);
              }
              if (res.ok) {
                usageRecorded = true;
              }
            } catch (err) {
              // Keep stream UX resilient; backend quota save can be retried next successful request.
              fetch("/api/frontend-log", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  message: "Failed to record AI generation usage",
                  level: "error",
                  context: {
                    error: err instanceof Error ? err.message : String(err),
                    threadId,
                    userEmail,
                  },
                  timestamp: new Date().toISOString(),
                }),
              }).catch(() => { });
            }
          };

          // Reset stream metrics for this stream
          eventCount = 0;
          bytesReceived = 0;
          firstEventTime = null;
          lastEventTime = null;
          // Watchdog: long prompts can be silent for extended periods.
          // Keep the stream alive much longer before considering it stalled.
          let inactivityTimer: ReturnType<typeof setTimeout> | null = null;
          const STREAM_INACTIVITY_TIMEOUT_MS = 10 * 60 * 1000; // 10 minutes
          const resetInactivityTimer = () => {
            if (inactivityTimer) clearTimeout(inactivityTimer);
            inactivityTimer = setTimeout(() => {
              // Safety fallback: end loading states if backend stream stalls
              // Only use image_url from current generation, not stale ref from previous generations
              const candidateUrl = image_url;
              if (candidateUrl) {
                const preloader = new Image();
                let imageTimeout: ReturnType<typeof setTimeout> | null = null;
                const finalize = () => {
                  if (imageTimeout) clearTimeout(imageTimeout);
                };
                preloader.onload = finalize;
                preloader.onerror = finalize;
                imageTimeout = setTimeout(finalize, 30000);
                preloader.src = candidateUrl;
                // Also attach the image URL to the last message if it's missing
                setChats((prevChats) =>
                  prevChats.map((chat) => {
                    if (chat.threadId === threadId) {
                      const updated = chat.messages.map((m, idx, arr) =>
                        idx === arr.length - 1
                          ? {
                            ...m,
                            code,
                            image_url: candidateUrl,
                            isStreaming: false,
                          }
                          : m,
                      );
                      return { ...chat, messages: updated };
                    }
                    return chat;
                  }),
                );
              }
              // Record generation once if we have code but 'done' didn't arrive
              void recordGenerationUsage(
                currentIntent || "Generate",
                code,
                explanation,
              );
              setAssistantLoading(false);
            }, STREAM_INACTIVITY_TIMEOUT_MS);
          };
          resetInactivityTimer();
          if (socketStream.stream) {
            const reader = socketStream.stream.getReader();
            streamReaderRef.current = reader; // Store reader in ref for cancellation
            // Store the exact threadId that was sent to backend (as string, not null)
            activeStreamThreadIdRef.current = threadId
              ? String(threadId)
              : null;
            isStreamStoppedRef.current = false; // Reset stop flag for new stream

            const streamReaderStartTime = Date.now();

            // Log to application logs (server/terminal) - batched
            batchedLogger.addLog({
              message: "Stream started, stored threadId for stop",
              level: "info",
              context: {
                storedThreadId: activeStreamThreadIdRef.current,
                originalThreadId: threadId,
                threadIdType: typeof threadId,
                userEmail,
                timeSinceStart: streamReaderStartTime - streamStartTime,
              },
              timestamp: new Date().toISOString(),
            });
            const decoder = new TextDecoder("utf-8");
            let buffer = "";
            let iterationCount = 0;
            const MAX_ITERATIONS = Number.POSITIVE_INFINITY; // Avoid cutting off long-running production streams
            const startTime = Date.now();
            const MAX_DURATION = 60 * 60 * 1000; // 60 minutes max safety cap
            while (true) {
              if (streamGeneration !== streamGenerationRef.current) {
                break;
              }
              iterationCount++;
              // Safety check to prevent infinite loops (log via batch only - do not POST to error-log to avoid stream disruption)
              if (
                iterationCount > MAX_ITERATIONS ||
                Date.now() - startTime > MAX_DURATION
              ) {
                batchedLogger.addLog(
                  {
                    message:
                      "Stream loop safety limits reached (connection kept open until backend closes)",
                    level: "warn",
                    context: {
                      iterations: iterationCount,
                      duration: Date.now() - startTime,
                      userEmail,
                      threadId,
                      eventCount,
                      bytesReceived,
                    },
                    timestamp: new Date().toISOString(),
                  },
                  true,
                );
                break;
              }
              // Check if stream was manually stopped
              if (isStreamStoppedRef.current) {
                const stopTime = Date.now();

                // Log to application logs (server/terminal) - batched
                batchedLogger.addLog({
                  message: "Stream loop breaking - stop requested",
                  level: "info",
                  context: {
                    threadId,
                    eventCount,
                    bytesReceived,
                    timeSinceStart: stopTime - streamStartTime,
                    userEmail,
                  },
                  timestamp: new Date().toISOString(),
                });
                break;
              }
              let readResult;
              try {
                readResult = await reader.read();
              } catch (readError) {
                // Reader was cancelled, break out of loop
                const readErrorTime = Date.now();

                const readErrorMsg =
                  readError instanceof Error
                    ? readError.message
                    : String(readError);
                const wasManualStop = isStreamStoppedRef.current;
                const errorReason = wasManualStop
                  ? "User stopped generation"
                  : readErrorMsg.includes("cancel")
                    ? "Stream cancelled"
                    : readErrorMsg.includes("abort")
                      ? "Stream aborted"
                      : "Reader error";

                // Log to application logs (server/terminal) - batched
                batchedLogger.addLog({
                  message: `⚠️ STREAM READ ERROR: ${errorReason} - ${readErrorMsg}`,
                  level: wasManualStop ? "info" : "warn",
                  context: {
                    errorType: "Stream Reader Error",
                    errorReason,
                    wasManualStop,
                    error: readErrorMsg,
                    errorStack:
                      readError instanceof Error ? readError.stack : undefined,
                    threadId,
                    userEmail,
                    streamMetrics: {
                      eventCount,
                      timeSinceStart: readErrorTime - streamStartTime,
                      durationFormatted: `${((readErrorTime - streamStartTime) / 1000).toFixed(2)}s`,
                      bytesReceived,
                    },
                    isStreamStopped: isStreamStoppedRef.current,
                  },
                  timestamp: new Date().toISOString(),
                });
                break;
              }

              const { value, done } = readResult;
              if (done) {
                const streamEndTime = Date.now();
                const totalDuration = streamEndTime - streamStartTime;

                // Flush all batched logs when stream completes
                batchedLogger.addLog({
                  message: "Stream completed",
                  level: "info",
                  context: {
                    threadId,
                    eventCount,
                    bytesReceived,
                    totalDuration,
                    codeLength: code.length,
                    explanationLength: explanation.length,
                    hasImage: !!image_url,
                    userEmail,
                  },
                  timestamp: new Date().toISOString(),
                });
                // Flush all remaining logs
                batchedLogger.flush();

                streamReaderRef.current = null; // Clear reader ref when stream completes
                activeStreamThreadIdRef.current = null; // Clear threadId ref when stream completes
                isStreamStoppedRef.current = false; // Reset stop flag
                setSendButtonState("idle");
                setCanShowStopButton(false);
                setIsPreparingStatusConfirmed(false);
                setAssistantLoading(false);
                setGenerationStatus((prev) => ({
                  ...prev,
                  stage: "idle",
                  phase: null,
                  message:
                    prev.phase === "success" || prev.stage === "compiling"
                      ? "Script Validated Successfully!"
                      : "Completed",
                  progress: 100,
                  isCompiling: false,
                  isRegenerating: false,
                  stageStartedAt: null,
                }));

                break;
              }

              bytesReceived += value.length;
              buffer += decoder.decode(value, { stream: true });
              const events = buffer.split("\n\n");
              buffer = events.pop() || "";
              for (const event of events) {
                if (!event.trim()) continue;
                const dataLine = event
                  .split("\n")
                  .find((l) => l.startsWith("data: "));
                if (!dataLine) continue;

                const eventTime = Date.now();
                if (!firstEventTime) firstEventTime = eventTime;
                lastEventTime = eventTime;
                eventCount++;

                let eventData;
                try {
                  eventData = JSON.parse(dataLine.replace("data: ", ""));
                } catch (parseError) {
                  const errorMsg =
                    parseError instanceof Error
                      ? parseError.message
                      : String(parseError);
                  const malformedData = dataLine.substring(0, 200);
                  const parseErrorType = errorMsg.includes("JSON")
                    ? "Invalid JSON"
                    : errorMsg.includes("Unexpected")
                      ? "Unexpected Token"
                      : "Parse Error";

                  batchedLogger.addLog(
                    {
                      message: `❌ PARSE ERROR: Failed to parse event data - ${parseErrorType}: ${errorMsg}`,
                      level: "error",
                      context: {
                        errorType: "Event Data Parse Error",
                        parseErrorType,
                        error: errorMsg,
                        malformedData,
                        dataLength: dataLine.length,
                        eventNumber: eventCount,
                        threadId,
                        userEmail,
                        timeSinceStart: Date.now() - streamStartTime,
                        streamMetrics: {
                          eventCount,
                          bytesReceived,
                        },
                      },
                      timestamp: new Date().toISOString(),
                    },
                    true,
                  ); // Send immediately for errors
                  continue;
                }

                // Reset watchdog on every event
                resetInactivityTimer();


                // Log event received (throttled for high-frequency events) to server/terminal - batched
                if (
                  eventCount % 10 === 0 ||
                  eventData.type === "completed" ||
                  eventData.type === "error"
                ) {
                  batchedLogger.addLog({
                    message: `[STREAM] Event received (type ${eventData.type})`,
                    level: "info",
                    context: {
                      eventNumber: eventCount,
                      type: eventData.type,
                      timeSinceStart: eventTime - streamStartTime,
                      timeSinceLastEvent:
                        lastEventTime && eventCount > 1
                          ? eventTime - (lastEventTime || eventTime)
                          : null,
                      threadId,
                      userEmail,
                    },
                    timestamp: new Date().toISOString(),
                  });
                }

                // New event stream format: events have type (number) and data fields
                const eventType = eventData.type; // Now a number (0-26)
                const eventPayload = eventData.data || {};

                // Type 0 - Stream started
                if (eventType === 0) {
                  setCanShowStopButton(true);
                  batchedLogger.addLog({
                    message: "[STREAM] Stream started (type 0)",
                    level: "info",
                    context: {
                      threadId,
                      userEmail,
                      eventNumber: eventCount,
                      timeSinceStart: eventTime - streamStartTime,
                    },
                    timestamp: new Date().toISOString(),
                  });
                }

                // Type 1 - Backend status text only (never hijack stage / progress UI)
                else if (eventType === 1) {
                  let statusMessage =
                    typeof eventPayload.status === "string"
                      ? eventPayload.status.trim()
                      : "";
                  if (statusMessage.toLowerCase().includes("code compilation started")) {
                    statusMessage = statusMessage.replace(/code compilation started/gi, "Code compilation started");
                  }
                  if (!statusMessage) {
                    // eslint-disable-next-line no-continue
                    continue;
                  }

                  const rawProgress = eventPayload.progress;
                  const progressValue =
                    typeof rawProgress === "number" &&
                      !Number.isNaN(rawProgress)
                      ? Math.max(0, Math.min(100, rawProgress))
                      : null;

                  if (eventCount % 5 === 0) {
                    batchedLogger.addLog({
                      message: "[STREAM] Status (type 1)",
                      level: "info",
                      context: {
                        threadId,
                        userEmail,
                        status: statusMessage,
                        progress: progressValue,
                        eventNumber: eventCount,
                        streamCodePhase,
                        timeSinceStart: eventTime - streamStartTime,
                      },
                      timestamp: new Date().toISOString(),
                    });
                  }

                  // Map status text to explicit stage for better UI mapping
                  setGenerationStatus((prev) => {
                    const isCoreStage = prev.stage === "generating" || prev.stage === "compiling" || prev.stage === "regenerating" || prev.stage === "error";
                    const derivedStage = deriveStageFromMessage(statusMessage, prev.stage) as any;
                    
                    // Allow transitioning out of core stages ONLY for specific forward-progression stages
                    // This prevents generic messages (like "searching") from pulling the state backward
                    const isForwardStage = [
                      "validating_requirements", 
                      "repairing_requirements", 
                      "compiling", 
                      "fixing_build_errors", 
                      "analyzing_output"
                    ].includes(derivedStage);

                    const newStage = (isCoreStage && !isForwardStage) ? prev.stage : derivedStage;
                    const stageChanged = newStage !== prev.stage;
                    
                    const cleanMessage = sanitizeStatusMessage(statusMessage);
                    return {
                      ...prev,
                      stage: newStage,
                      message: cleanMessage,
                      progress: progressValue ?? prev.progress,
                      // Stamp the real client-side time when a new stage begins
                      stageStartedAt: stageChanged ? Date.now() : prev.stageStartedAt,
                    };
                  });
                }

                // Type 2 - Error
                else if (eventType === 2) {
                  const errorMessage =
                    eventPayload.message ||
                    "Something went wrong. Please try again.";

                  batchedLogger.addLog(
                    {
                      message: `❌ BACKEND ERROR (type 2): ${errorMessage}`,
                      level: "error",
                      context: {
                        errorType: "Backend Stream Error (Type 2)",
                        errorMessage,
                        errorCode: eventPayload.code || "UNKNOWN",
                        errorDetails: eventPayload.details || null,
                        threadId,
                        userEmail,
                        eventNumber: eventCount,
                        timeSinceStart: eventTime - streamStartTime,
                        userQuery: userQuery.substring(0, 100),
                        fullPayload: eventPayload,
                        bytesReceived,
                        lastEventTime,
                        streamHealth: {
                          totalEvents: eventCount,
                          avgEventTime:
                            eventCount > 0
                              ? (eventTime - streamStartTime) / eventCount
                              : 0,
                        },
                      },
                      timestamp: new Date().toISOString(),
                    },
                    true,
                  ); // Send immediately for errors

                  setGenerationError(errorMessage);
                  setLastFailedInput(userQuery);
                  setLastFailedThreadId(threadId);
                }

                // Type 3 - Code chunk (append-only; never mutate past buffer)
                else if (eventType === 3) {
                  const codeChunk =
                    typeof eventPayload.chunk === "string"
                      ? eventPayload.chunk
                      : "";
                  if (!codeChunk) {
                    // eslint-disable-next-line no-continue
                    continue;
                  }

                  if (!isCodeStreamActive) {
                    isCodeStreamActive = true;
                    codeStreamBuffer = "";
                  }

                  codeStreamBuffer += codeChunk;
                  code = codeStreamBuffer;

                  if (eventCount % 20 === 0 || codeChunk.length > 500) {
                    batchedLogger.addLog({
                      message: "[STREAM] Code chunk received (type 3)",
                      level: "info",
                      context: {
                        threadId,
                        userEmail,
                        streamCodePhase,
                        chunkSize: codeChunk.length,
                        totalCodeLength: code.length,
                        eventNumber: eventCount,
                        timeSinceStart: eventTime - streamStartTime,
                      },
                      timestamp: new Date().toISOString(),
                    });
                  }

                  // Throttle UI writes: thousands of chunks would otherwise thrash
                  // React/highlighter and make the stream look frozen. type 9 does the final flush.
                  const nowMs = Date.now();
                  if (nowMs - lastCodeUiFlushAt >= CODE_UI_FLUSH_INTERVAL_MS) {
                    lastCodeUiFlushAt = nowMs;
                    pushCodeToUi(code, true);
                  }
                }

                // Type 4 - Text chunk (explanation / consult)
                else if (eventType === 4) {
                  // Accumulate text chunks for explain/consult - DO NOT update UI yet
                  // Wait until all chunks are received (type 11) before displaying
                  const textChunk = eventPayload.chunk || "";
                  explanation += textChunk;

                  // Log every 20th chunk to reduce spam (increased from 10)
                  if (eventCount % 20 === 0 || textChunk.length > 500) {
                    batchedLogger.addLog({
                      message:
                        "[STREAM] Text chunk received (type 4) - accumulating",
                      level: "info",
                      context: {
                        threadId,
                        userEmail,
                        chunkSize: textChunk.length,
                        totalTextLength: explanation.length,
                        eventNumber: eventCount,
                        timeSinceStart: eventTime - streamStartTime,
                        intent: currentIntent,
                      },
                      timestamp: new Date().toISOString(),
                    });
                  }

                  // DO NOT update UI here - wait for type 11 (end text stream) to display full text
                }

                // Type 5 - User intent
                else if (eventType === 5) {
                  const intent = eventPayload.intent || "";
                  currentIntent = intent; // Store current intent for text streaming

                  batchedLogger.addLog({
                    message: "[STREAM] User intent received (type 5)",
                    level: "info",
                    context: { intent, threadId, userEmail },
                    timestamp: new Date().toISOString(),
                  });

                  const isExplain = intent.toUpperCase() === "EXPLAIN";
                  setGenerationStatus((prev) => ({
                    ...prev,
                    intent: intent,
                    phase: isExplain ? "explaining" : prev.phase,
                    message: isExplain ? "Explaining..." : prev.message,
                  }));

                  if (isExplain) {
                    setChats((prevChats) =>
                      prevChats.map((chat) => {
                        if (chat.threadId === threadId) {
                          const updatedMessages = chat.messages.map(
                            (msg, idx, arr) =>
                              idx === arr.length - 1
                                ? { ...msg, type: "Explain" }
                                : msg,
                          );
                          return { ...chat, messages: updatedMessages };
                        }
                        return chat;
                      }),
                    );
                  }
                }

                // Type 6 - Finished result
                else if (eventType === 6) {
                  const success = eventPayload.success;
                  const imageUrl = eventPayload.image_url;
                  const generatedCode = eventPayload.generated_code;
                  const maxValidations =
                    eventPayload.maximum_validations_occurred;
                  const attemptCount = eventPayload.current_attempt_count;
                  const resultIntent = eventPayload.intent || currentIntent; // Get intent from result or use current
                  const resultText = eventPayload.text || null; // Get full text for explain/consult paths
                  const backtestData = eventPayload.backtest || null; // Extract backtesting data

                  // Update current intent if provided in result
                  if (resultIntent) {
                    currentIntent = resultIntent;
                  }

                  // For explain/consult paths, use the text field if provided
                  if (
                    resultText &&
                    (resultIntent === "EXPLAIN" ||
                      resultIntent === "CONSULT" ||
                      resultIntent === "SMALL_TALK")
                  ) {
                    explanation = resultText;
                  }

                  // Process backtesting data if available
                  let overviewData = null;
                  let isEligibleForBacktest = false;
                  if (backtestData) {
                    // Map backtest data to the format expected by the UI
                    const totalPnlUsd = backtestData.total_pnl_usd ?? 0;
                    const totalPnlPercentage =
                      backtestData.total_pnl_percentage ?? 0;
                    const maxDrawdown = backtestData.max_equity_drawdown ?? 0;
                    const maxDrawdownPct =
                      backtestData.max_equity_drawdown_percentage ?? 0;
                    const totalTrades = backtestData.total_trades ?? 0;
                    const profitableTradesPct =
                      backtestData.profitable_trades_percentage ?? 0;
                    const profitFactor = backtestData.profit_factor ?? 0;

                    // Format values for display matching V3 design specifications
                    const formatPnl = (usd: number, pct: number) => {
                      if (usd === 0 && pct === 0) return "-";
                      const sign = usd >= 0 ? "+" : "-";
                      const absUsd = Math.round(Math.abs(usd));
                      const formattedUsd = absUsd.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
                      const pctSign = pct >= 0 ? "+" : "-";
                      const absPct = Math.abs(pct).toFixed(2);
                      return `${sign}$${formattedUsd} (${pctSign}${absPct}%)`;
                    };

                    const formatDrawdown = (value: number) => {
                      if (value === 0) return "-";
                      const absVal = Math.round(Math.abs(value));
                      const formattedVal = absVal.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
                      return `-$${formattedVal}`;
                    };

                    const formatDrawdownPct = (pct: number) => {
                      if (pct === 0) return "-";
                      return `-${Math.abs(pct).toFixed(2)}%`;
                    };

                    const formatWinRate = (pct: number) => {
                      return `${pct.toFixed(2)}%`;
                    };

                    const formatProfitFactor = (factor: number) => {
                      // Return "0.00" for zero to ensure proper numeric parsing in UI
                      return factor.toFixed(2);
                    };

                    overviewData = {
                      total_pnl: formatPnl(totalPnlUsd, totalPnlPercentage),
                      max_drawdown_value: formatDrawdown(maxDrawdown),
                      max_drawdown_pct: formatDrawdownPct(maxDrawdownPct),
                      total_trades:
                        totalTrades > 0 ? totalTrades.toString() : "0",
                      win_rate: formatWinRate(profitableTradesPct),
                      profit_factor: formatProfitFactor(profitFactor),
                      profitable_trades_fraction:
                        backtestData.profitable_trades_fraction ||
                        (totalTrades > 0
                          ? `${Math.round((profitableTradesPct / 100) * totalTrades)}/${totalTrades}`
                          : "0/0"),
                    };

                    // Mark as eligible if backtest data is present (always show when data is available)
                    isEligibleForBacktest = true;
                  }

                  fetch("/api/frontend-log", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      message: "[STREAM] Finished result received (type 6)",
                      level: success ? "info" : "warn",
                      context: {
                        threadId,
                        userEmail,
                        success,
                        hasImage: !!imageUrl,
                        hasCode: !!generatedCode,
                        codeLength: generatedCode?.length || 0,
                        maxValidations,
                        attemptCount,
                        intent: resultIntent,
                        hasText: !!resultText,
                        textLength: resultText?.length || 0,
                        explanationLength: explanation.length,
                        eventNumber: eventCount,
                        timeSinceStart: eventTime - streamStartTime,
                      },
                      timestamp: new Date().toISOString(),
                    }),
                  }).catch(() => { });

                  const isExplain =
                    resultIntent === "EXPLAIN" ||
                    currentIntent === "EXPLAIN" ||
                    isExplanationRequest(
                      userQuery,
                      userSelectedType,
                      resultIntent || currentIntent,
                      generationStatusRef.current?.phase,
                    );

                  // Handle explain/consult/SMALL_TALK paths - set final text immediately (NO typewriter effect)
                  // Always stop streaming for these intents, regardless of whether resultText is provided
                  if (
                    isExplain ||
                    resultIntent === "EXPLAIN" ||
                    resultIntent === "CONSULT" ||
                    resultIntent === "SMALL_TALK"
                  ) {
                    // Use resultText if provided, otherwise use accumulated explanation
                    const finalText = resultText || explanation;
                    if (resultText) {
                      explanation = resultText;
                    }

                    // Determine message type for display
                    let messageType = "Other";
                    if (isExplain || resultIntent === "EXPLAIN") {
                      messageType = "Explain";
                    } else if (
                      resultIntent === "CONSULT" ||
                      resultIntent === "SMALL_TALK"
                    ) {
                      messageType = "Consult";
                    }

                    // Skip text bubble update for poll responses (text is null by design)
                    if (resultText === null && explanation === "") {
                      // Poll path: no-op here, type 30 already handled the UI update
                    } else {
                      // Immediately stop streaming and display text (NO typewriter effect)
                      setChats((prevChats) =>
                        prevChats.map((chat) => {
                          if (chat.threadId === threadId) {
                            const updatedMessages = chat.messages.map(
                              (msg, idx, arr) =>
                                idx === arr.length - 1
                                  ? {
                                    ...msg,
                                    code: isExplain ? "" : msg.code,
                                    explanation: finalText,
                                    isStreaming: false, // NO streaming = NO typewriter effect
                                    type: messageType,
                                    overview: isExplain ? null : overviewData,
                                    eligible: isExplain ? false : isEligibleForBacktest,
                                  }
                                  : msg,
                            );
                            return { ...chat, messages: updatedMessages };
                          }
                          return chat;
                        }),
                      );
                    }
                  }

                  // Final code from result - only apply if NOT explain
                  if (!isExplain && success && generatedCode) {
                    const shouldApplyResult =
                      !isCodeStreamActive ||
                      generatedCode.length >= codeStreamBuffer.length;
                    if (shouldApplyResult) {
                      code = generatedCode;
                      codeStreamBuffer = generatedCode;
                      pushCodeToUi(generatedCode, false, {
                        overview: overviewData,
                        eligible: isEligibleForBacktest,
                        compileError: "",
                        compiled: true,
                      });
                    } else {
                      pushCodeToUi(code, false, {
                        overview: overviewData,
                        eligible: isEligibleForBacktest,
                        compileError: "",
                        compiled: true,
                      });
                    }
                  }
                  if (imageUrl) {
                    image_url = imageUrl;
                    lastImageUrlRef.current = imageUrl;
                    currentImageGenerationThreadIdRef.current = threadId;
                  }

                  // Handle compilation failure (type 6 with success=false): show compile-error UI and stop streaming so UI doesn't hang.
                  // Treat any failed result as compilation error (do not require maxValidations so we always display correctly).
                  if (!success) {
                    const finalErrors =
                      eventPayload.errors ||
                      eventPayload.compilation_errors ||
                      [];
                    let errorMessage =
                      "We tried multiple variations, but couldn't compile your script. Please try rephrasing your request.";
                    if (Array.isArray(finalErrors) && finalErrors.length > 0) {
                      const formatted = finalErrors
                        .map((e: any) =>
                          typeof e === "string"
                            ? e
                            : (e?.message ??
                              e?.error ??
                              (e && typeof e === "object"
                                ? JSON.stringify(e)
                                : String(e))),
                        )
                        .filter((s: string) => s && s.trim())
                        .join("\n\n");
                      if (formatted) errorMessage = formatted;
                    }
                    const errorSummary =
                      Array.isArray(finalErrors) && finalErrors.length > 0
                        ? finalErrors
                          .slice(0, 2)
                          .map((e: any) =>
                            typeof e === "string"
                              ? e
                              : (e?.message ?? JSON.stringify(e)),
                          )
                          .join("; ")
                        : "No specific error details provided";

                    fetch("/api/frontend-log", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        message: `❌ GENERATION FAILED (type 6): Could not produce valid code after ${attemptCount} attempts - ${errorSummary}`,
                        level: "error",
                        context: {
                          errorType:
                            "Compilation failed in final result (Type 6)",
                          reason:
                            "Script generation failed after validation attempts",
                          finalErrors,
                          errorSummary,
                          attemptCount,
                          maxValidationsOccurred: maxValidations,
                          threadId,
                          userEmail,
                          userQuery: userQuery.substring(0, 150),
                          generatedCodeLength: generatedCode?.length || 0,
                          eventNumber: eventCount,
                          timeSinceStart: eventTime - streamStartTime,
                          totalDuration: `${((eventTime - streamStartTime) / 1000).toFixed(2)}s`,
                        },
                        timestamp: new Date().toISOString(),
                      }),
                    }).catch(() => { });

                    // Do not set generationError - error is shown only in the compile-error card below; clear so red popup never appears
                    setGenerationError("");
                    setChats((prevChats) =>
                      prevChats.map((chat) => {
                        if (chat.threadId === threadId) {
                          const updatedMessages = chat.messages.map(
                            (msg, idx, arr) =>
                              idx === arr.length - 1
                                ? {
                                  ...msg,
                                  code: generatedCode || msg.code,
                                  image_url: imageUrl || msg.image_url,
                                  isStreaming: false,
                                  compileError: errorMessage,
                                  content: msg.content || errorMessage,
                                  type: "CompileError",
                                  timestamp:
                                    msg.timestamp || new Date().toISOString(),
                                  // Keep code/chart from payload or existing message so they stay visible
                                }
                                : msg,
                          );
                          return { ...chat, messages: updatedMessages };
                        }
                        return chat;
                      }),
                    );
                    exhaustedCompileRef.current = true;
                  }
                }

                // Type 7 - Stream end marker (do NOT idle the UI - reader close / type 6 handles teardown)
                else if (eventType === 7) {
                  fetch("/api/frontend-log", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      message:
                        "[STREAM] Stream end marker (type 7) - UI stays active until connection closes",
                      level: "info",
                      context: { threadId, userEmail, streamCodePhase },
                      timestamp: new Date().toISOString(),
                    }),
                  }).catch(() => { });
                }

                // Type 8 - Start code streaming (new append-only session)
                else if (eventType === 8) {
                  const isRefining = streamCodePhase === "refining";
                  codeStreamBuffer = "";
                  isCodeStreamActive = true;

                  if (isRefining) {
                    setSendButtonState("compiling");
                    setCodeResetKey((prev) => prev + 1);
                    // Keep existing code on screen until first chunk replaces it
                  } else {
                    if (!streamCodePhase) {
                      streamCodePhase = "generation";
                    }
                    setSendButtonState("generating");
                    code = "";
                  }

                  lastCodeUiFlushAt = 0;
                  pushCodeToUi(isRefining ? code : "", true);
                  setCanShowStopButton(true);

                  setGenerationStatus((prev) => ({
                    ...prev,
                    stage: isRefining ? "compiling" : "generating",
                    phase: streamCodePhase ?? prev.phase,
                    message: streamPhaseStatusMessage(streamCodePhase),
                    isCompiling: isRefining ? true : prev.isCompiling,
                    isRegenerating: isRefining,
                    stageStartedAt: Date.now(),
                  }));

                  fetch("/api/frontend-log", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      message: "[STREAM] Code streaming started (type 8)",
                      level: "info",
                      context: {
                        threadId,
                        userEmail,
                        streamCodePhase,
                      },
                      timestamp: new Date().toISOString(),
                    }),
                  }).catch(() => { });
                }

                // Type 9 - End code streaming (finalize this 8→9 session only)
                else if (eventType === 9) {
                  isCodeStreamActive = false;
                  code = codeStreamBuffer;

                  pushCodeToUi(code, false);

                  fetch("/api/frontend-log", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      message: "[STREAM] Code streaming ended (type 9)",
                      level: "info",
                      context: {
                        threadId,
                        codeLength: code.length,
                        userEmail,
                        streamCodePhase,
                      },
                      timestamp: new Date().toISOString(),
                    }),
                  }).catch(() => { });
                }

                // Type 10 - Start text stream
                else if (eventType === 10) {
                  explanation = ""; // Reset explanation when text streaming starts
                  isTextStreaming = true;

                  fetch("/api/frontend-log", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      message: "[STREAM] Text streaming started (type 10)",
                      level: "info",
                      context: {
                        threadId,
                        userEmail,
                        intent: currentIntent,
                        eventNumber: eventCount,
                        timeSinceStart: eventTime - streamStartTime,
                      },
                      timestamp: new Date().toISOString(),
                    }),
                  }).catch(() => { });
                }

                // Type 11 - End text stream
                else if (eventType === 11) {
                  // Text streaming complete - NOW display the full accumulated text at once
                  isTextStreaming = false;

                  // Determine message type for display
                  let messageType = "Other";
                  if (currentIntent === "EXPLAIN") {
                    messageType = "Explain";
                  } else if (
                    currentIntent === "CONSULT" ||
                    currentIntent === "SMALL_TALK"
                  ) {
                    messageType = "Consult";
                  }

                  // Display full text block immediately (NO typewriter, NO streaming)
                  setChats((prevChats) =>
                    prevChats.map((chat) => {
                      if (chat.threadId === threadId) {
                        const updatedMessages = chat.messages.map(
                          (msg, idx, arr) =>
                            idx === arr.length - 1
                              ? {
                                ...msg,
                                explanation, // Full accumulated text
                                isStreaming: false, // NO streaming = display immediately
                                type: messageType,
                              }
                              : msg,
                        );
                        return { ...chat, messages: updatedMessages };
                      }
                      return chat;
                    }),
                  );

                  fetch("/api/frontend-log", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      message:
                        "[STREAM] Text streaming ended (type 11) - displaying full text",
                      level: "info",
                      context: {
                        threadId,
                        textLength: explanation.length,
                        userEmail,
                        intent: currentIntent,
                      },
                      timestamp: new Date().toISOString(),
                    }),
                  }).catch(() => { });
                }

                // Type 12 - Phase: starting code generation
                else if (eventType === 12) {
                  fetch("/api/frontend-log", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      message:
                        "[STREAM] Phase: Code generation started (type 12)",
                      level: "info",
                      context: {
                        threadId,
                        userEmail,
                        eventNumber: eventCount,
                        timeSinceStart: eventTime - streamStartTime,
                      },
                      timestamp: new Date().toISOString(),
                    }),
                  }).catch(() => { });

                  streamCodePhase = "generation";
                  setCanShowStopButton(true);
                  setSendButtonState("generating");
                  pushCodeToUi(code, true);
                  setGenerationStatus((prev) => ({
                    ...prev,
                    stage: "generating",
                    phase: "generation",
                    message: streamPhaseStatusMessage("generation"),
                  }));
                }

                // Type 13 - Phase: starting code refactoring
                else if (eventType === 13) {
                  fetch("/api/frontend-log", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      message:
                        "[STREAM] Phase: Code refactoring started (type 13)",
                      level: "info",
                      context: {
                        threadId,
                        userEmail,
                        eventNumber: eventCount,
                        timeSinceStart: eventTime - streamStartTime,
                      },
                      timestamp: new Date().toISOString(),
                    }),
                  }).catch(() => { });

                  streamCodePhase = "refactoring";
                  setCanShowStopButton(true);
                  setSendButtonState("generating");
                  pushCodeToUi(code, true);
                  setGenerationStatus((prev) => ({
                    ...prev,
                    stage: "generating",
                    phase: "refactoring",
                    message: streamPhaseStatusMessage("refactoring"),
                  }));
                }

                // Type 14 - Phase: start explanation
                else if (eventType === 14) {
                  fetch("/api/frontend-log", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      message: "[STREAM] Phase: Explanation started (type 14)",
                      level: "info",
                      context: {
                        threadId,
                        userEmail,
                        eventNumber: eventCount,
                        timeSinceStart: eventTime - streamStartTime,
                      },
                      timestamp: new Date().toISOString(),
                    }),
                  }).catch(() => { });

                  currentIntent = "EXPLAIN";
                  setGenerationStatus((prev) => ({
                    ...prev,
                    stage: "generating",
                    phase: "explaining",
                    message: "Explaining...",
                    intent: "EXPLAIN",
                  }));

                  setChats((prevChats) =>
                    prevChats.map((chat) => {
                      if (chat.threadId === threadId) {
                        const updatedMessages = chat.messages.map(
                          (msg, idx, arr) =>
                            idx === arr.length - 1
                              ? { ...msg, type: "Explain" }
                              : msg,
                        );
                        return { ...chat, messages: updatedMessages };
                      }
                      return chat;
                    }),
                  );
                }

                // Type 15 - Phase: end explanation
                else if (eventType === 15) {
                  fetch("/api/frontend-log", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      message: "[STREAM] Phase: Explanation ended (type 15)",
                      level: "info",
                      context: {
                        threadId,
                        userEmail,
                        explanationLength: explanation.length,
                        eventNumber: eventCount,
                        timeSinceStart: eventTime - streamStartTime,
                      },
                      timestamp: new Date().toISOString(),
                    }),
                  }).catch(() => { });
                }

                // Type 16 - Phase: start consultant
                else if (eventType === 16) {
                  fetch("/api/frontend-log", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      message: "[STREAM] Phase: Consultant started (type 16)",
                      level: "info",
                      context: {
                        threadId,
                        userEmail,
                        eventNumber: eventCount,
                        timeSinceStart: eventTime - streamStartTime,
                      },
                      timestamp: new Date().toISOString(),
                    }),
                  }).catch(() => { });

                  setGenerationStatus((prev) => ({
                    ...prev,
                    stage: "generating",
                    phase: "consulting",
                  }));
                }

                // Type 17 - Phase: end consultant
                else if (eventType === 17) {
                  fetch("/api/frontend-log", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      message: "[STREAM] Phase: Consultant ended (type 17)",
                      level: "info",
                      context: {
                        threadId,
                        userEmail,
                        explanationLength: explanation.length,
                        eventNumber: eventCount,
                        timeSinceStart: eventTime - streamStartTime,
                      },
                      timestamp: new Date().toISOString(),
                    }),
                  }).catch(() => { });
                }

                // Type 18 - Starting code compilation
                else if (eventType === 18) {
                  fetch("/api/frontend-log", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      message: "[STREAM] Code compilation started (type 18)",
                      level: "info",
                      context: {
                        threadId,
                        userEmail,
                        codeLength: code.length,
                        eventNumber: eventCount,
                        timeSinceStart: eventTime - streamStartTime,
                      },
                      timestamp: new Date().toISOString(),
                    }),
                  }).catch(() => { });

                  setSendButtonState("compiling");
                  setGenerationStatus((prev) => ({
                    ...prev,
                    stage: "compiling",
                    isCompiling: true,
                    phase: "validating",
                    stageStartedAt: Date.now(),
                  }));
                }

                // Type 19 - Code compilation successful
                else if (eventType === 19) {
                  fetch("/api/frontend-log", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      message:
                        "[STREAM] ✅ Code compilation successful (type 19)",
                      level: "info",
                      context: {
                        threadId,
                        userEmail,
                        codeLength: code.length,
                        eventNumber: eventCount,
                        timeSinceStart: eventTime - streamStartTime,
                      },
                      timestamp: new Date().toISOString(),
                    }),
                  }).catch(() => { });

                  setGenerationStatus((prev) => ({
                    ...prev,
                    stage: "compiling",
                    isCompiling: true,
                    phase: "success",
                  }));
                }

                // Type 20 - Code compilation failed
                else if (eventType === 20) {
                  const validationErrors =
                    eventPayload.errors ||
                    eventPayload.compilation_errors ||
                    [];
                  const validationWarnings =
                    eventPayload.warnings ||
                    eventPayload.compilation_warnings ||
                    [];
                  const errorSummary = Array.isArray(validationErrors)
                    ? validationErrors
                      .slice(0, 3)
                      .map((e) =>
                        typeof e === "string"
                          ? e
                          : e.message || JSON.stringify(e),
                      )
                      .join("; ")
                    : "Unknown validation errors";

                  fetch("/api/frontend-log", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      message: `⚠️ CODE COMPILATION FAILED (type 20): ${errorSummary}`,
                      level: "warn",
                      context: {
                        errorType: "Compilation/Validation Failure (Type 20)",
                        validationErrors,
                        validationWarnings,
                        errorCount: Array.isArray(validationErrors)
                          ? validationErrors.length
                          : 0,
                        warningCount: Array.isArray(validationWarnings)
                          ? validationWarnings.length
                          : 0,
                        threadId,
                        userEmail,
                        codeLength: code.length,
                        codePreview: code.substring(0, 200),
                        eventNumber: eventCount,
                        timeSinceStart: eventTime - streamStartTime,
                      },
                      timestamp: new Date().toISOString(),
                    }),
                  }).catch(() => { });

                  setGenerationStatus((prev) => ({
                    ...prev,
                    stage: "compiling",
                    isCompiling: true,
                    phase: "fail",
                  }));
                }

                // Type 21 - Phase: start code refining (bug fix)
                else if (eventType === 21) {
                  streamCodePhase = "refining";
                  codeStreamBuffer = "";
                  isCodeStreamActive = false;
                  setCodeResetKey((prev) => prev + 1);

                  fetch("/api/frontend-log", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      message:
                        "[STREAM] Phase: Code refining/bug-fix started (type 21)",
                      level: "info",
                      context: {
                        threadId,
                        userEmail,
                        eventNumber: eventCount,
                        timeSinceStart: eventTime - streamStartTime,
                      },
                      timestamp: new Date().toISOString(),
                    }),
                  }).catch(() => { });

                  setGenerationStatus((prev) => ({
                    ...prev,
                    stage: "compiling",
                    phase: "refining",
                    message: "Refining Pine Script to fix compiler issues...",
                    // Reset stale progress (e.g. 100 from a prior phase) so the pill
                    // never shows "Done" while we are actively refining.
                    progress: 0,
                    isCompiling: true,
                    isRegenerating: true,
                  }));

                  setGenerationStatusLog((prev) => [
                    ...prev,
                    {
                      time: new Date().toISOString(),
                      type: "refining",
                      stage: "compiling",
                      phase: "refining",
                      message: streamPhaseStatusMessage("refining"),
                    },
                  ]);

                  setCanShowStopButton(true);
                  setSendButtonState("compiling");
                  pushCodeToUi(code, true);
                }

                // Type 22 - Maximum compilation attempts failed
                else if (eventType === 22) {
                  const errorMessage =
                    "We tried multiple variations, but couldn't compile your script. Please try rephrasing your request.";
                  const attemptCount =
                    eventPayload.attempt_count ||
                    eventPayload.attempts ||
                    "unknown";
                  const lastErrors =
                    eventPayload.last_errors || eventPayload.errors || [];
                  const failureReason =
                    eventPayload.failure_reason ||
                    "Compilation errors persisted after maximum retry attempts";

                  fetch("/api/frontend-log", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      message: `❌ COMPILATION EXHAUSTED (type 22): ${failureReason} (${attemptCount} attempts)`,
                      level: "error",
                      context: {
                        errorType:
                          "Maximum Compilation Attempts Exhausted (Type 22)",
                        failureReason,
                        attemptCount,
                        lastErrors,
                        threadId,
                        userEmail,
                        userQuery: userQuery.substring(0, 150),
                        codeLength: code.length,
                        lastCodePreview: code.substring(0, 300),
                        eventNumber: eventCount,
                        timeSinceStart: eventTime - streamStartTime,
                        totalDuration: `${((eventTime - streamStartTime) / 1000).toFixed(2)}s`,
                        errorMessage,
                      },
                      timestamp: new Date().toISOString(),
                    }),
                  }).catch(() => { });

                  // Do not set generationError - error is shown only in the compile-error card; clear so red popup never appears
                  setGenerationError("");
                  setChats((prevChats) =>
                    prevChats.map((chat) => {
                      if (chat.threadId === threadId) {
                        const updatedMessages = chat.messages.map(
                          (msg, idx, arr) =>
                            idx === arr.length - 1
                              ? {
                                ...msg,
                                isStreaming: false,
                                compileError: errorMessage,
                                content: msg.content || errorMessage,
                                type: "CompileError",
                                timestamp:
                                  msg.timestamp || new Date().toISOString(),
                                // Keep existing code, image_url, explanation
                              }
                              : msg,
                        );
                        return { ...chat, messages: updatedMessages };
                      }
                      return chat;
                    }),
                  );
                  exhaustedCompileRef.current = true;
                }

                // Type 23 - Phase: end code generation
                else if (eventType === 23) {
                  // Generation phase complete
                }

                // Type 24 - Phase: end code refactoring
                else if (eventType === 24) {
                  if (streamCodePhase === "refactoring") {
                    streamCodePhase = null;
                  }
                }

                // Type 25 - Phase end (reserved/legacy; no-op to avoid unknown-event warning)
                else if (eventType === 25) {
                  // Phase end or reserved - no UI change
                }

                // Type 26 - Phase: end code refining
                else if (eventType === 26) {
                  streamCodePhase = null;
                  isCodeStreamActive = false;

                  fetch("/api/frontend-log", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      message:
                        "[STREAM] Phase: Code refining/bug-fix ended (type 26)",
                      level: "info",
                      context: {
                        threadId,
                        userEmail,
                        codeLength: code.length,
                        eventNumber: eventCount,
                        timeSinceStart: eventTime - streamStartTime,
                      },
                      timestamp: new Date().toISOString(),
                    }),
                  }).catch(() => { });

                  setGenerationStatus((prev) => ({
                    ...prev,
                    isRegenerating: false,
                    phase: prev.isCompiling ? prev.phase : null,
                    message:
                      prev.isCompiling && prev.phase === "fail"
                        ? streamPhaseStatusMessage("refining")
                        : prev.message,
                  }));
                }

                // Type 28 - Streamed requirements list from validation phase
                else if (eventType === 28 || eventType === "28") {
                  const reqs = Array.isArray(eventPayload.requirements)
                    ? eventPayload.requirements.map((r: any) => ({
                      requirement: String(r.requirement || ""),
                      description: String(r.description || ""),
                      priority: String(r.priority || "medium"),
                    }))
                    : [];

                  if (reqs.length > 0) {
                    setChats((prevChats) => {
                      const updated = prevChats.map((chat) => {
                        if (chat.threadId !== threadId || !chat.messages.length) {
                          return chat;
                        }
                        const messages = [...chat.messages];
                        const lastIdx = messages.length - 1;
                        messages[lastIdx] = {
                          ...messages[lastIdx],
                          requirements: reqs, // backend sends the full list at once
                        };
                        return { ...chat, messages };
                      });
                      return updated;
                    });
                  }
                }

                // Type 29 - Streamed validated checklist from repair phase
                else if (eventType === 29 || eventType === "29") {
                  const checklists = Array.isArray(eventPayload.checklists)
                    ? eventPayload.checklists.map((c: any) => ({
                      requirement: String(c.requirement || ""),
                      description: String(c.description || ""),
                      priority: String(c.priority || "medium"),
                      checklist: Array.isArray(c.checklist)
                        ? c.checklist.map((item: any) => ({
                          item: String(item.item || ""),
                          checked: Boolean(item.checked),
                          score: Number(item.score || 0),
                        }))
                        : [],
                    }))
                    : [];

                  if (checklists.length > 0) {
                    setChats((prevChats) => {
                      const updated = prevChats.map((chat) => {
                        if (chat.threadId !== threadId || !chat.messages.length) {
                          return chat;
                        }
                        const messages = [...chat.messages];
                        const lastIdx = messages.length - 1;
                        messages[lastIdx] = {
                          ...messages[lastIdx],
                          validatedChecklists: checklists,
                        };
                        return { ...chat, messages };
                      });
                      return updated;
                    });
                  }
                }

                // Type 100 - Ping/Keep-alive
                else if (eventType === 100) {
                  // Keep-alive signal - log every 5th to avoid spam
                  if (eventCount % 5 === 0) {
                    batchedLogger.addLog({
                      message: "[STREAM] Ping/keep-alive (type 100)",
                      level: "info",
                      context: {
                        threadId,
                        userEmail,
                        eventNumber: eventCount,
                        timeSinceStart: eventTime - streamStartTime,
                      },
                      timestamp: new Date().toISOString(),
                    });
                  }
                }

                // Type 30 - Clarification Poll
                else if (eventType === 30) {
                  const pollData = eventPayload as StreamClarificationPollData;
                  setChats((prevChats) =>
                    prevChats.map((chat) => {
                      if (chat.threadId !== threadId) return chat;
                      return {
                        ...chat,
                        messages: chat.messages.map((msg, idx, arr) =>
                          idx === arr.length - 1
                            ? {
                                ...msg,
                                isPoll: true,
                                pollQuestion: pollData.question,
                                pollOptions: pollData.options,
                                isStreaming: false,
                                explanation: "",
                              }
                            : msg,
                        ),
                      };
                    }),
                  );
                  batchedLogger.addLog({
                    message: "[STREAM] Received Clarification Poll (type 30)",
                    level: "info",
                    context: { threadId, userEmail },
                    timestamp: new Date().toISOString(),
                  });
                }

                // Type 101 - Request cost (credits) for this generation
                else if (eventType === 101) {
                  const rawCost = eventPayload.cost;
                  const cost =
                    typeof rawCost === "number" && !Number.isNaN(rawCost)
                      ? rawCost
                      : typeof rawCost === "string"
                        ? parseFloat(rawCost) || 0
                        : 0;
                  requestCost = cost;

                  setChats((prevChats) =>
                    prevChats.map((chat) => {
                      if (chat.threadId !== threadId || !chat.messages.length)
                        return chat;
                      const messages = [...chat.messages];
                      const lastIdx = messages.length - 1;
                      messages[lastIdx] = {
                        ...messages[lastIdx],
                        requestCost: cost,
                      };
                      return { ...chat, messages };
                    }),
                  );
                  setGenerationStatus((prev) => ({
                    ...prev,
                    requestCost: cost,
                  }));
                  setGenerationStatusLog((prev) => [
                    ...prev,
                    {
                      time: new Date().toISOString(),
                      type: "cost",
                      stage: "idle",
                      phase: null,
                      message: `Request cost: ${cost.toFixed(4)} credits`,
                    },
                  ]);
                }

                // Legacy event handling for backwards compatibility
                else if (eventType === "explain") {
                  // Handle explanation streaming - accumulate explanation
                  let explanationText = eventPayload.explanation || "";
                  // Handle both string and array formats
                  if (Array.isArray(explanationText)) {
                    explanationText = explanationText.join("");
                  }
                  if (explanationText) {
                    const explanationLength = explanationText.length;
                    explanation = explanationText; // Accumulate explanation

                    fetch("/api/frontend-log", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        message: "[STREAM] Explanation event (type=explain)",
                        level: "info",
                        context: {
                          explanationLength,
                          cumulativeLength: explanation.length,
                          eventNumber: eventCount,
                          threadId,
                          userEmail,
                        },
                        timestamp: new Date().toISOString(),
                      }),
                    }).catch(() => { });

                    setSendButtonState("generating");
                    setGenerationStatus((prev) => ({
                      ...prev,
                      stage: "generating",
                      message: "Generating Response",
                    }));

                    // Real-time explanation streaming with immediate updates
                    setChats((prevChats) =>
                      prevChats.map((chat) => {
                        if (chat.threadId === threadId) {
                          const updatedMessages = chat.messages.map(
                            (msg, idx, arr) =>
                              idx === arr.length - 1
                                ? {
                                  ...msg,
                                  explanation,
                                  isStreaming: true,
                                  type: "Explain",
                                }
                                : msg,
                          );
                          return { ...chat, messages: updatedMessages };
                        }
                        return chat;
                      }),
                    );
                  }
                } else if (
                  eventType === "normalize_input" ||
                  eventType === "intent_classification" ||
                  eventType === "rewrite_query" ||
                  eventType === "retrieve_context"
                ) {
                  // Update status based on node type
                  let message = "";
                  switch (eventType) {
                    case "normalize_input":
                      message = "Preparing Your Request";
                      break;
                    case "intent_classification":
                      message = "Analyzing Your Request";
                      break;
                    case "rewrite_query":
                      message = "Refining Your Query";
                      break;
                    case "retrieve_context":
                      message = "Searching for Trading Logics";
                      break;
                  }
                  setGenerationStatus((prev) => ({
                    ...prev,
                    stage: "preparing",
                    message,
                  }));
                  setGenerationStatusLog((prev) => [
                    ...prev,
                    {
                      time: new Date().toISOString(),
                      type: "status",
                      stage: "preparing",
                      phase: null,
                      message,
                    },
                  ]);
                } else if (eventType === "code_compile") {
                  // Handle compile events from code_compile node
                  setSendButtonState("compiling");

                  const compiledSuccessfully =
                    eventPayload.compiled_successfully;
                  const compilationErrors = eventPayload.compilation_errors;
                  const compilationWarnings = eventPayload.compilation_warnings;

                  fetch("/api/frontend-log", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      message: "Compilation event received (type=code_compile)",
                      level: compiledSuccessfully ? "info" : "warn",
                      context: {
                        threadId,
                        compiledSuccessfully,
                        errorCount: compilationErrors?.length || 0,
                        warningCount: compilationWarnings?.length || 0,
                        status: eventPayload.status,
                        eventNumber: eventCount,
                        userEmail,
                      },
                      timestamp: new Date().toISOString(),
                    }),
                  }).catch(() => { });

                  let message = "";
                  if (compiledSuccessfully === true) {
                    message = "Script Validated Successfully!";
                    setGenerationStatus((prev) => ({
                      ...prev,
                      stage: "compiling",
                      isCompiling: true,
                      phase: "success",
                      message,
                    }));
                  } else if (compiledSuccessfully === false) {
                    message = "Validation Failed - Improving Script";
                    setGenerationStatus((prev) => ({
                      ...prev,
                      stage: "compiling",
                      isCompiling: true,
                      phase: "fail",
                      message,
                    }));

                    // Check if exhausted (all attempts failed)
                    if (
                      compilationErrors &&
                      Array.isArray(compilationErrors) &&
                      compilationErrors.length > 0
                    ) {
                      // Check if this is the final exhausted state
                      const isExhausted =
                        eventPayload.status === "exhausted" ||
                        (compilationErrors.length > 0 &&
                          !eventPayload.compiled_successfully);

                      if (isExhausted) {
                        // Format actual compilation errors from backend
                        const formattedErrors = compilationErrors
                          .map((error: any, index: number) => {
                            if (typeof error === "string") {
                              return error;
                            } else if (error && typeof error === "object") {
                              // Handle structured error objects
                              if (error.message) {
                                return error.message;
                              } else if (error.error) {
                                return error.error;
                              } else if (error.text) {
                                return error.text;
                              }
                              return JSON.stringify(error);
                            }
                            return String(error);
                          })
                          .filter((err: string) => err && err.trim())
                          .join("\n\n");

                        const errorMessage =
                          formattedErrors ||
                          "Compilation failed. Please check the script for errors.";

                        // Do not set generationError - error is shown only in the compile-error card; clear so red popup never appears
                        setGenerationError("");
                        setChats((prevChats) =>
                          prevChats.map((chat) => {
                            if (chat.threadId === threadId) {
                              const updatedMessages = chat.messages.map(
                                (msg, idx, arr) =>
                                  idx === arr.length - 1
                                    ? (() => {
                                      const failedMessage = {
                                        ...msg,
                                        isStreaming: false,
                                        compileError: errorMessage,
                                        content: msg.content || errorMessage,
                                        type: msg.type || "CompileError",
                                        compiled: false,
                                        timestamp:
                                          msg.timestamp ||
                                          new Date().toISOString(),
                                      };
                                      return isCompilationError(failedMessage)
                                        ? failedMessage
                                        : msg;
                                    })()
                                    : msg,
                              );
                              return { ...chat, messages: updatedMessages };
                            }
                            return chat;
                          }),
                        );
                        exhaustedCompileRef.current = true;
                      }
                    }
                  } else {
                    message = "Validating Your Script";
                    setGenerationStatus((prev) => ({
                      ...prev,
                      stage: "compiling",
                      isCompiling: true,
                      phase: "start",
                      message,
                    }));
                  }

                  setGenerationStatusLog((prev) => [
                    ...prev,
                    {
                      time: new Date().toISOString(),
                      type: "compile",
                      stage: "compiling",
                      phase:
                        compiledSuccessfully === true
                          ? "success"
                          : compiledSuccessfully === false
                            ? "fail"
                            : "start",
                      message,
                    },
                  ]);
                } else if (eventType === "consult") {
                  // Handle consult node events
                  const consultContent = eventPayload.consult || "";
                  const examples = eventPayload.examples || [];

                  if (consultContent) {
                    setSendButtonState("generating");
                    setGenerationStatus((prev) => ({
                      ...prev,
                      stage: "generating",
                      message: "Generating Response",
                    }));

                    // Real-time consult streaming
                    setChats((prevChats) =>
                      prevChats.map((chat) => {
                        if (chat.threadId === threadId) {
                          const updatedMessages = chat.messages.map(
                            (msg, idx, arr) =>
                              idx === arr.length - 1
                                ? {
                                  ...msg,
                                  explanation: consultContent,
                                  isStreaming: true,
                                  type: "Consult",
                                }
                                : msg,
                          );
                          return { ...chat, messages: updatedMessages };
                        }
                        return chat;
                      }),
                    );
                  }
                } else if (eventPayload.status) {
                  // Handle status updates from any node that includes status field
                  const statusMessage = eventPayload.status;
                  setGenerationStatus((prev) => ({
                    ...prev,
                    message: statusMessage || prev.message,
                  }));
                  setGenerationStatusLog((prev) => {
                    const lastLog =
                      prev.length > 0 ? prev[prev.length - 1] : null;
                    return [
                      ...prev,
                      {
                        time: new Date().toISOString(),
                        type: "status",
                        stage:
                          lastLog?.stage ||
                          generationStatusRef.current?.stage ||
                          "processing",
                        phase: null,
                        message: statusMessage,
                      },
                    ];
                  });
                } else if (eventType === "compile") {
                  // Legacy compile event handling (fallback)
                  const phase = eventPayload.phase;
                  setSendButtonState("compiling");

                  let message = "";
                  switch (phase) {
                    case "start":
                      message = "Validating Your Script";
                      break;
                    case "success":
                      message = "Script Validated Successfully!";
                      break;
                    case "fail":
                      message = "Validation Failed - Improving Script";
                      break;
                    case "exhausted":
                      // Extract actual compilation errors from event payload if available
                      const exhaustedErrors =
                        eventPayload.compilation_errors ||
                        eventPayload.errors ||
                        [];
                      let exhaustedErrorMessage =
                        "Compilation failed. Please check the script for errors.";

                      if (
                        Array.isArray(exhaustedErrors) &&
                        exhaustedErrors.length > 0
                      ) {
                        const formattedErrors = exhaustedErrors
                          .map((error: any, index: number) => {
                            if (typeof error === "string") {
                              return error;
                            } else if (error && typeof error === "object") {
                              if (error.message) {
                                return error.message;
                              } else if (error.error) {
                                return error.error;
                              } else if (error.text) {
                                return error.text;
                              }
                              return JSON.stringify(error);
                            }
                            return String(error);
                          })
                          .filter((err: string) => err && err.trim())
                          .join("\n\n");

                        if (formattedErrors) {
                          exhaustedErrorMessage = formattedErrors;
                        }
                      }

                      message = "Compilation Failed";

                      // Do not set generationError - error is shown only in the compile-error card; clear so red popup never appears
                      setGenerationError("");
                      setChats((prevChats) =>
                        prevChats.map((chat) => {
                          if (chat.threadId === threadId) {
                            const updatedMessages = chat.messages.map(
                              (msg, idx, arr) =>
                                idx === arr.length - 1
                                  ? (() => {
                                    const failedMessage = {
                                      ...msg,
                                      isStreaming: false,
                                      compileError: exhaustedErrorMessage,
                                      content:
                                        msg.content || exhaustedErrorMessage,
                                      type: msg.type || "CompileError",
                                      compiled: false,
                                      timestamp:
                                        msg.timestamp ||
                                        new Date().toISOString(),
                                    };
                                    return isCompilationError(failedMessage)
                                      ? failedMessage
                                      : msg;
                                  })()
                                  : msg,
                            );
                            return { ...chat, messages: updatedMessages };
                          }
                          return chat;
                        }),
                      );
                      // Persist immediately to ensure DB has the compile error even if 'done' never arrives
                      if (!exhaustedSavedRef.current && threadId) {
                        try {
                          await fetch(`${apiUrl}/thread/update`, {
                            method: "PUT",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              threadId: threadId,
                              query: userQuery,
                              code: "",
                              image_url: "",
                              explanation: "",
                              type: "CompileError",
                            }),
                          });
                          exhaustedSavedRef.current = true;
                        } catch (err) {
                          fetch("/api/frontend-log", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              message:
                                "Failed to save compile error message to database (exhausted)",
                              level: "error",
                              context: {
                                error:
                                  err instanceof Error
                                    ? err.message
                                    : String(err),
                                errorStack:
                                  err instanceof Error ? err.stack : undefined,
                                threadId,
                                userEmail,
                              },
                              timestamp: new Date().toISOString(),
                            }),
                          }).catch(() => { });
                        }
                      }
                      // Mark compile exhausted so UI continues to reflect state
                      exhaustedCompileRef.current = true;
                      break;
                    default:
                      message = "Validating Your Script";
                  }

                  setGenerationStatus((prev) => ({
                    ...prev,
                    stage: "compiling",
                    isCompiling: true,
                    phase,
                    message,
                  }));
                  setGenerationStatusLog((prev) => [
                    ...prev,
                    {
                      time: new Date().toISOString(),
                      type: "compile",
                      stage: "compiling",
                      phase,
                      message,
                    },
                  ]);
                } else if (eventData.type === "regenerate") {
                  setSendButtonState("generating");
                  // Handle regenerate events - check phase specifically
                  const phase = eventData.phase;
                  setGenerationStatus((prev) => ({
                    ...prev,
                    isRegenerating: true,
                  }));

                  let message = "";
                  switch (phase) {
                    case "start":
                      message = "Refining Your Script";
                      // Clear previous code and increment reset key when regeneration starts
                      setCodeResetKey((prev) => prev + 1);
                      setChats((prevChats) =>
                        prevChats.map((chat) => {
                          if (chat.threadId === threadId) {
                            const updatedMessages = chat.messages.map(
                              (msg, idx, arr) =>
                                idx === arr.length - 1
                                  ? { ...msg, code: "", isStreaming: true }
                                  : msg,
                            );
                            return { ...chat, messages: updatedMessages };
                          }
                          return chat;
                        }),
                      );
                      break;
                    case "success":
                      message = "Script Refined Successfully!";
                      break;
                    case "recompiling":
                      message = "Re-validating Your Script";
                      break;
                    case "fail":
                      message = "Refinement Failed - Retrying";
                      break;
                    default:
                      message = "Refining Your Script";
                  }

                  setGenerationStatus((prev) => ({
                    ...prev,
                    stage: "regenerating",
                    isRegenerating: true,
                    phase,
                    message,
                    stageStartedAt: Date.now(),
                  }));
                  setGenerationStatusLog((prev) => [
                    ...prev,
                    {
                      time: new Date().toISOString(),
                      type: "regenerate",
                      stage: "regenerating",
                      phase,
                      message,
                    },
                  ]);
                } else if (eventData.type === "codegen.warning") {
                  // Handle credit limit warning - user can still use other request types
                  const isPaidUser = ["pro", "business", "enterprise"].includes((packageType || "hobby").toLowerCase());
                  if (isPaidUser) {
                    // Paid users fallback to optimized model, do not stop stream
                    continue;
                  }

                  // Stop the stream immediately
                  isStreamStoppedRef.current = true;

                  // Cancel the stream reader
                  if (streamReaderRef.current) {
                    try {
                      await streamReaderRef.current.cancel();
                      // Log to application logs instead of console
                      fetch("/api/frontend-log", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          message: "Stream reader cancelled",
                          level: "info",
                          context: { userEmail },
                          timestamp: new Date().toISOString(),
                        }),
                      }).catch(() => { });
                    } catch (cancelError) {
                      // Log to application logs instead of console
                      fetch("/api/frontend-log", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          message: "Stream reader already cancelled",
                          level: "warn",
                          context: {
                            error:
                              cancelError instanceof Error
                                ? cancelError.message
                                : String(cancelError),
                            userEmail,
                          },
                          timestamp: new Date().toISOString(),
                        }),
                      }).catch(() => { });
                    }
                    streamReaderRef.current = null;
                  }

                  // Clear stream thread ID ref
                  activeStreamThreadIdRef.current = null;

                  // Clear inactivity timer
                  if (inactivityTimer) {
                    clearTimeout(inactivityTimer);
                    inactivityTimer = null;
                  }

                  // Clear stop button timer
                  if (stopButtonDelayTimerRef.current) {
                    clearTimeout(stopButtonDelayTimerRef.current);
                    stopButtonDelayTimerRef.current = null;
                  }

                  // Set credit limit message
                  setCreditLimitMessage({
                    type: "warning",
                    message: "You are about to reach your credit limit",
                  });

                  // Reset all loading states - show only arrow button
                  setAssistantLoading(false);
                  setCanShowStopButton(false);
                  setIsPreparingStatusConfirmed(false);

                  // Stop processing stream but allow user to change type and retry
                  break;
                } else if (eventData.type === "codegen.error") {
                  // Handle credit limit error - code generation not possible
                  const isPaidUser = ["pro", "business", "enterprise"].includes((packageType || "hobby").toLowerCase());
                  if (isPaidUser) {
                    // Paid users fallback to optimized model, do not stop stream
                    continue;
                  }

                  // Stop the stream immediately
                  isStreamStoppedRef.current = true;

                  // Cancel the stream reader
                  if (streamReaderRef.current) {
                    try {
                      await streamReaderRef.current.cancel();
                      // Log to application logs instead of console
                      fetch("/api/frontend-log", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          message: "Stream reader cancelled",
                          level: "info",
                          context: { userEmail },
                          timestamp: new Date().toISOString(),
                        }),
                      }).catch(() => { });
                    } catch (cancelError) {
                      // Log to application logs instead of console
                      fetch("/api/frontend-log", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          message: "Stream reader already cancelled",
                          level: "warn",
                          context: {
                            error:
                              cancelError instanceof Error
                                ? cancelError.message
                                : String(cancelError),
                            userEmail,
                          },
                          timestamp: new Date().toISOString(),
                        }),
                      }).catch(() => { });
                    }
                    streamReaderRef.current = null;
                  }

                  // Clear stream thread ID ref
                  activeStreamThreadIdRef.current = null;

                  // Clear inactivity timer
                  if (inactivityTimer) {
                    clearTimeout(inactivityTimer);
                    inactivityTimer = null;
                  }

                  // Clear stop button timer
                  if (stopButtonDelayTimerRef.current) {
                    clearTimeout(stopButtonDelayTimerRef.current);
                    stopButtonDelayTimerRef.current = null;
                  }

                  // Set credit limit message
                  setCreditLimitMessage({
                    type: "error",
                    message: "You are about to reach your credit limit",
                  });

                  // Reset all loading states - show only arrow button
                  setAssistantLoading(false);
                  setCanShowStopButton(false);
                  setIsPreparingStatusConfirmed(false);

                  // Stop processing stream but allow user to change type and retry
                  break;
                }

                // Capture imageUrl from node events (e.g., code_generation node)
                if (eventPayload.image_url && threadId) {
                  image_url = eventPayload.image_url;
                  lastImageUrlRef.current = image_url;
                  currentImageGenerationThreadIdRef.current = threadId;
                }

                // Handle completed event (replaces "done")
                if (eventType === "completed") {
                  const completedTime = Date.now();
                  const totalDuration = completedTime - streamStartTime;

                  fetch("/api/frontend-log", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      message: "Stream completed event (type=completed)",
                      level: "info",
                      context: {
                        threadId,
                        eventCount,
                        bytesReceived,
                        totalDuration,
                        codeLength: code.length,
                        explanationLength: explanation.length,
                        hasImage: !!image_url,
                        avgBytesPerEvent:
                          eventCount > 0
                            ? Math.round(bytesReceived / eventCount)
                            : 0,
                        userEmail,
                      },
                      timestamp: new Date().toISOString(),
                    }),
                  }).catch(() => { });

                  if (inactivityTimer) {
                    clearTimeout(inactivityTimer);
                    inactivityTimer = null;
                  }

                  // Check if compilation was successful before resetting status
                  const wasCompilationSuccessful =
                    generationStatusRef.current?.stage === "compiling" &&
                    generationStatusRef.current?.phase === "success";

                  setGenerationStatus({
                    stage: "idle",
                    phase: null,
                    message: wasCompilationSuccessful
                      ? "Script Validated Successfully!"
                      : "Completed",
                    progress: 100,
                    isCompiling: false,
                    isRegenerating: false,
                    intent: null,
                    stageStartedAt: null,
                  });
                  setIsPreparingStatusConfirmed(false);
                  setSendButtonState("idle");
                  setCanShowStopButton(false);
                  setAssistantLoading(false);

                  // Final content is already accumulated from node events
                  // Use the last accumulated values (code, explanation, image_url are already set)
                  const finalExplanation = explanation; // Already accumulated from explain node events
                  const isExplain =
                    currentIntent === "EXPLAIN" ||
                    isExplanationRequest(
                      userQuery,
                      userSelectedType,
                      currentIntent,
                      generationStatusRef.current?.phase,
                    ) ||
                    (Boolean(finalExplanation) && !code);

                  const responseType = isExplain
                    ? "Explain"
                    : code
                      ? "Generate"
                      : finalExplanation
                        ? "Explain"
                        : "Other";

                  // Determine final database type to save
                  const finalDatabaseType = isExplain
                    ? "Explain"
                    : eventData.systemDetectedType
                      ? getDatabaseTypeFromBackend(
                        eventData.systemDetectedType as BackendPromptType,
                      )
                      : responseType;

                  // Log to application logs instead of console
                  fetch("/api/frontend-log", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      message: "Saving to database",
                      level: "info",
                      context: {
                        threadId,
                        responseType,
                        systemDetectedType: eventData.systemDetectedType,
                        finalDatabaseType,
                        hasCode: !!code,
                        hasExplanation: !!explanation,
                        hasImage: !!image_url,
                        userEmail,
                      },
                      timestamp: new Date().toISOString(),
                    }),
                  }).catch(() => {
                    // Silently fail - don't break the flow if logging fails
                  });

                  // Log to application logs instead of console
                  fetch("/api/frontend-log", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      message:
                        "Received 'done' event from backend - proceeding normally (type=completed)",
                      level: "info",
                      context: {
                        hasCode: !!code,
                        hasExplanation: !!explanation,
                        hasImage: !!image_url,
                        responseType,
                        userEmail,
                      },
                      timestamp: new Date().toISOString(),
                    }),
                  }).catch(() => {
                    // Silently fail - don't break the flow if logging fails
                  });

                  // Add compilation success message to log if compilation was successful
                  setGenerationStatusLog((prev) => {
                    const newLog = [
                      ...prev,
                      {
                        time: new Date().toISOString(),
                        type: "done",
                        stage: "done",
                        phase: null,
                        message: "Completed stream",
                      },
                    ];
                    if (wasCompilationSuccessful) {
                      newLog.push({
                        time: new Date().toISOString(),
                        type: "compile",
                        stage: "compiling",
                        phase: "success",
                        message: "Script Validated Successfully!",
                      });
                    }
                    return newLog;
                  });
                  // Final update with code, image_url, explanation, type
                  // Note: completed event has empty data, so we use accumulated values
                  setChats((prevChats) =>
                    prevChats.map((chat) => {
                      if (chat.threadId === threadId) {
                        const updatedMessages = chat.messages.map(
                          (msg, idx, arr) =>
                            idx === arr.length - 1
                              ? {
                                ...msg,
                                code: isExplain ? "" : code,
                                image_url: isExplain ? "" : image_url,
                                explanation: finalExplanation,
                                type: isExplain ? "Explain" : responseType,
                                isStreaming: false,
                              }
                              : msg,
                        );
                        return { ...chat, messages: updatedMessages };
                      }
                      return chat;
                    }),
                  );

                  // Persist complete message unless we've already saved for exhausted case
                  // Save when we have content OR when compilation exhausted occurred
                  if (
                    threadId &&
                    !exhaustedSavedRef.current &&
                    (code ||
                      image_url ||
                      finalExplanation ||
                      exhaustedCompileRef.current)
                  ) {
                    try {
                      await fetch(`${apiUrl}/thread/update`, {
                        method: "PUT",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          threadId: threadId,
                          query: userQuery,
                          code: (exhaustedCompileRef.current || isExplain) ? "" : code || "",
                          image_url: (exhaustedCompileRef.current || isExplain)
                            ? ""
                            : image_url || "",
                          explanation: exhaustedCompileRef.current
                            ? ""
                            : finalExplanation || "",
                          type: exhaustedCompileRef.current
                            ? "CompileError"
                            : isExplain
                              ? "Explain"
                              : finalDatabaseType,
                        }),
                      });
                      exhaustedSavedRef.current = true;
                    } catch (err) {
                      fetch("/api/frontend-log", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          message: "Failed to save message to database",
                          level: "error",
                          context: {
                            error:
                              err instanceof Error ? err.message : String(err),
                            errorStack:
                              err instanceof Error ? err.stack : undefined,
                            threadId,
                            userEmail,
                          },
                          timestamp: new Date().toISOString(),
                        }),
                      }).catch(() => { });
                    }
                  }
                  // Reset exhausted flag after attempting persistence
                  if (exhaustedCompileRef.current)
                    exhaustedCompileRef.current = false;
                  if (exhaustedSavedRef.current)
                    exhaustedSavedRef.current = false;

                  // Image URL is available and will be displayed directly
                  void recordGenerationUsage(
                    isExplain ? "Explain" : (finalDatabaseType || responseType || "Generate"),
                    isExplain ? "" : code,
                    finalExplanation || explanation,
                  );
                }
                // Handle error event (legacy format: type="error")
                if (eventType === "error") {
                  const errorMessage =
                    eventPayload.error ||
                    eventPayload.message ||
                    "Something went wrong. Please try again.";
                  const errorTime = Date.now();
                  const errorCode =
                    eventPayload.code || eventPayload.error_code || "UNKNOWN";
                  const errorCategory =
                    eventPayload.category || eventPayload.type || "general";
                  const stackTrace =
                    eventPayload.stack || eventPayload.trace || null;

                  fetch("/api/frontend-log", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      message: `❌ STREAM ERROR EVENT (Legacy type=error): ${errorMessage} [${errorCode}]`,
                      level: "error",
                      context: {
                        errorType: `Stream Error Event (Legacy type="error")`,
                        errorMessage,
                        errorCode,
                        errorCategory,
                        stackTrace,
                        threadId,
                        userEmail,
                        userQuery: userQuery.substring(0, 150),
                        eventNumber: eventCount,
                        timeSinceStart: errorTime - streamStartTime,
                        totalDuration: `${((errorTime - streamStartTime) / 1000).toFixed(2)}s`,
                        fullErrorPayload: eventPayload,
                        streamMetrics: {
                          bytesReceived,
                          eventCount,
                          avgBytesPerEvent:
                            eventCount > 0
                              ? Math.round(bytesReceived / eventCount)
                              : 0,
                        },
                      },
                      timestamp: new Date().toISOString(),
                    }),
                  }).catch(() => { });

                  setGenerationError(errorMessage);
                  setLastFailedInput(userQuery);
                  setLastFailedThreadId(threadId);
                  setGenerationStatusLog((prev) => [
                    ...prev,
                    {
                      time: new Date().toISOString(),
                      type: "error",
                      stage: "error",
                      phase: null,
                      message: errorMessage,
                    },
                  ]);
                }
                if (eventData.type === "busy") {
                  fetch("/api/frontend-log", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      message:
                        "[STREAM] ⚠️ Server busy event received (type=busy)",
                      level: "warn",
                      context: {
                        threadId,
                        userEmail,
                        eventNumber: eventCount,
                        timeSinceStart: eventTime - streamStartTime,
                      },
                      timestamp: new Date().toISOString(),
                    }),
                  }).catch(() => { });

                  setShowServerBusyAlert(true);
                  setIsServerBusy(true);
                  setAssistantLoading(false);
                  setLastFailedInput(userQuery);
                  setLastFailedThreadId(threadId);
                  // Optionally, show a toast or error message
                  setGenerationStatusLog((prev) => [
                    ...prev,
                    {
                      time: new Date().toISOString(),
                      type: "busy",
                      stage: "busy",
                      phase: null,
                      message: "Server busy",
                    },
                  ]);
                }

                // Log unknown event types for debugging
                if (
                  typeof eventType === "number" &&
                  ![
                    0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16,
                    17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 100, 101,
                  ].includes(eventType) &&
                  eventData.type !== "completed" &&
                  eventData.type !== "error" &&
                  eventData.type !== "busy" &&
                  eventData.type !== "codegen.warning" &&
                  eventData.type !== "codegen.error" &&
                  eventData.type !== "explain" &&
                  eventData.type !== "normalize_input" &&
                  eventData.type !== "intent_classification" &&
                  eventData.type !== "rewrite_query" &&
                  eventData.type !== "retrieve_context" &&
                  eventData.type !== "code_compile" &&
                  eventData.type !== "consult" &&
                  eventData.type !== "compile" &&
                  eventData.type !== "regenerate"
                ) {
                  fetch("/api/frontend-log", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      message: `[STREAM] ⚠️ Unknown/Unhandled event type received: ${eventType} (eventData.type: ${eventData.type})`,
                      level: "warn",
                      context: {
                        eventType,
                        eventDataType: eventData.type,
                        eventPayload,
                        threadId,
                        userEmail,
                        eventNumber: eventCount,
                        timeSinceStart: eventTime - streamStartTime,
                      },
                      timestamp: new Date().toISOString(),
                    }),
                  }).catch(() => { });
                }
              }
            }
          }
          // Stream ended without an explicit 'done' event → finalize gracefully
          if (inactivityTimer) {
            clearTimeout(inactivityTimer);
            inactivityTimer = null;
          }
          setAssistantLoading(false);
          setSendButtonState("idle");
          setCanShowStopButton(false);
          setGenerationStatus((prev) => ({
            ...prev,
            stage: "idle",
            phase: null,
            progress: 100,
            isCompiling: false,
            isRegenerating: false,
          }));
          // Try to show image even if 'done' not received
          // Only use fallback image if it belongs to the current generation
          const fallbackImage =
            image_url ||
            (lastImageUrlRef.current &&
              currentImageGenerationThreadIdRef.current === threadId
              ? lastImageUrlRef.current
              : null);

          const applyLocalStateFallback = () => {
            if (code || fallbackImage || explanation) {
              if (fallbackImage) {
                const preloader = new Image();
                let imageTimeout: ReturnType<typeof setTimeout> | null = null;
                const finalize = () => {
                  if (imageTimeout) clearTimeout(imageTimeout);
                };
                preloader.onload = finalize;
                preloader.onerror = finalize;
                imageTimeout = setTimeout(finalize, 30000);
                preloader.src = fallbackImage;
              }

              const isExplain =
                currentIntent === "EXPLAIN" ||
                isExplanationRequest(
                  userQuery,
                  userSelectedType,
                  currentIntent,
                  generationStatusRef.current?.phase,
                );

              let fallbackType = "Other";
              if (isExplain) fallbackType = "Explain";
              else if (code) fallbackType = "Generate";
              else if (explanation && currentIntent === "EXPLAIN") fallbackType = "Explain";
              else if (explanation && currentIntent === "CONSULT") fallbackType = "Consult";

              setChats((prevChats) =>
                prevChats.map((chat) => {
                  if (chat.threadId === threadId) {
                    const updatedMessages = chat.messages.map((msg, idx, arr) =>
                      idx === arr.length - 1
                        ? {
                          ...msg,
                          code: isExplain ? "" : code,
                          image_url: isExplain ? null : fallbackImage,
                          explanation: msg.explanation || explanation,
                          type: isExplain ? "Explain" : (msg.type && msg.type !== "Other" ? msg.type : fallbackType),
                          isStreaming: false,
                        }
                        : msg,
                    );
                    return { ...chat, messages: updatedMessages };
                  }
                  return chat;
                }),
              );
            }
          };

          // If the stream was manually stopped, skip final state sync to prevent
          // late compilation successes from overriding the "Stopped" UI state.
          if (isStreamStoppedRef.current) {
            return;
          }

          if (threadId && !threadId.startsWith("temp-")) {
            const syncController = new AbortController();
            const syncTimeout = setTimeout(() => syncController.abort(), 8000);
            const syncPromise =
              apiUrl && userEmail
                ? fetch(
                    `${apiUrl}/thread/list?email=${encodeURIComponent(userEmail)}`,
                    { signal: syncController.signal }
                  )
                    .then(async (res) => {
                      if (!res.ok) throw new Error(`Failed to sync thread (status: ${res.status})`);
                      const listData = await res.json();
                      const matchedThread = Array.isArray(listData?.threads)
                        ? listData.threads.find(
                            (t: any) => t?._id === threadId || t?.threadId === threadId
                          )
                        : null;
                      return { thread: matchedThread || null };
                    })
                    .catch(async () => {
                      const fallbackRes = await fetch(`/api/threads?threadId=${threadId}`, {
                        credentials: "include",
                        signal: syncController.signal,
                      });
                      if (fallbackRes.ok) return fallbackRes.json();
                      throw new Error(`Failed to sync thread (status: ${fallbackRes.status})`);
                    })
                : fetch(`/api/threads?threadId=${threadId}`, {
                    credentials: "include",
                    signal: syncController.signal,
                  }).then((res) => {
                    if (res.ok) return res.json();
                    throw new Error(`Failed to sync thread (status: ${res.status})`);
                  });

            syncPromise
              .then((data) => {
                clearTimeout(syncTimeout);
                if (data.thread && data.thread.messages) {
                  // Merge server messages with local state to preserve client-only UI properties
                  // (overview, eligible, compileError, compiled, codeStreamPhase, type overrides).
                  // Match by message_id / code / query rather than raw array index because the
                  // backend may store separate query-only and output entries.
                  setChats((prevChats) =>
                    prevChats.map((chat) => {
                      if (chat.threadId === threadId) {
                        const serverMessages: any[] = data.thread.messages;
                        const usedServerIndices = new Set<number>();

                        const findServerMatch = (localMsg: any, localIdx: number) => {
                          if (localMsg.message_id) {
                            const byId = serverMessages.findIndex(
                              (s, i) => !usedServerIndices.has(i) && s.message_id === localMsg.message_id
                            );
                            if (byId !== -1) {
                              usedServerIndices.add(byId);
                              return serverMessages[byId];
                            }
                          }

                          const localCode = (localMsg.code || "").trim();
                          if (localCode) {
                            for (let i = serverMessages.length - 1; i >= 0; i--) {
                              if (usedServerIndices.has(i)) continue;
                              const sCode = (serverMessages[i]?.code || "").trim();
                              if (sCode && sCode === localCode) {
                                usedServerIndices.add(i);
                                return serverMessages[i];
                              }
                            }
                          }

                          const localQuery = (localMsg.query || "").trim();
                          if (localQuery) {
                            for (let i = serverMessages.length - 1; i >= 0; i--) {
                              if (usedServerIndices.has(i)) continue;
                              const s = serverMessages[i];
                              const sHasOutput = Boolean(s?.code || s?.explanation || s?.image_url);
                              if ((s?.query || "").trim() === localQuery && (sHasOutput || !localCode)) {
                                usedServerIndices.add(i);
                                return s;
                              }
                            }
                          }

                          if (
                            localIdx < serverMessages.length &&
                            !usedServerIndices.has(localIdx)
                          ) {
                            usedServerIndices.add(localIdx);
                            return serverMessages[localIdx];
                          }
                          return null;
                        };

                        const mergedMessages = chat.messages.map((localMsg, idx) => {
                          const serverMsg = findServerMatch(localMsg, idx);
                          if (!serverMsg) return { ...localMsg, isStreaming: false };
                          const isMsgExplain =
                            (localMsg.type || "").toLowerCase() === "explain" ||
                            (serverMsg.type || "").toLowerCase() === "explain" ||
                            isExplanationRequest(localMsg.query || serverMsg.query, localMsg.type || serverMsg.type);
                          // Server data is the source of truth for persisted fields;
                          // local state is preserved for client-only UI properties.
                          // Never inherit an overview from an unrelated server message or different code version!
                          const codesMatch =
                            !localMsg.code ||
                            !serverMsg.code ||
                            localMsg.code.trim() === serverMsg.code.trim();
                          const safeServerOverview = codesMatch ? (serverMsg.overview || null) : null;
                          const finalOverview = isMsgExplain
                            ? null
                            : localMsg.overview !== undefined
                              ? localMsg.overview
                              : safeServerOverview;

                          return {
                            ...localMsg,
                            ...serverMsg,
                            code: isMsgExplain ? "" : (serverMsg.code ?? localMsg.code ?? ""),
                            // Preserve client-only UI properties that the server doesn't store
                            overview: finalOverview,
                            eligible: isMsgExplain ? false : (finalOverview ? true : (localMsg.eligible ?? false)),
                            compileError: localMsg.compileError ?? serverMsg.compileError ?? "",
                            compiled: localMsg.compiled ?? serverMsg.compiled,
                            codeStreamPhase: localMsg.codeStreamPhase,
                            type: isMsgExplain ? "Explain" : (localMsg.type && localMsg.type !== "Other" ? localMsg.type : (serverMsg.type || localMsg.type)),
                            isStreaming: false,
                          };
                        });
                        // Append any additional server output messages not in local state
                        for (let i = 0; i < serverMessages.length; i++) {
                          if (usedServerIndices.has(i)) continue;
                          const s = serverMessages[i];
                          if (s?.code || s?.explanation || s?.image_url) {
                            mergedMessages.push({ ...s, isStreaming: false });
                          }
                        }
                        return { ...chat, messages: mergedMessages };
                      }
                      return chat;
                    })
                  );
                } else {
                  applyLocalStateFallback();
                }
              })
              .catch((syncErr) => {
                clearTimeout(syncTimeout);
                // Log sync failures for production debugging
                fetch("/api/frontend-log", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    message: `⚠️ Thread sync failed after stream completion: ${syncErr?.message || "Unknown error"}`,
                    level: "warn",
                    context: { threadId, errorName: syncErr?.name },
                  }),
                }).catch(() => {});
                applyLocalStateFallback();
              });
          } else {
            applyLocalStateFallback();
          }
        } catch (err) {
          const errorTime = Date.now();
          const errorDuration = errorTime - streamStartTime;

          const errorMessage = err instanceof Error ? err.message : String(err);
          const errorName = err instanceof Error ? err.name : "Unknown";
          const isNetworkError =
            errorMessage.includes("fetch") ||
            errorMessage.includes("network") ||
            errorMessage.includes("connection") ||
            errorName === "TypeError";
          const isParseError =
            errorMessage.includes("JSON") ||
            errorMessage.includes("parse") ||
            errorName === "SyntaxError";
          const isStreamError =
            errorMessage.includes("stream") ||
            errorMessage.includes("reader") ||
            errorMessage.includes("cancel");

          let errorCategory = "Unknown Fatal Error";
          if (isNetworkError) errorCategory = "Network/Connection Error";
          else if (isParseError) errorCategory = "Data Parsing Error";
          else if (isStreamError) errorCategory = "Stream Processing Error";

          fetch("/api/frontend-log", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              message: `❌ FATAL ${errorCategory}: ${errorMessage}`,
              level: "error",
              context: {
                errorType: "Fatal Stream Processing Error",
                errorCategory,
                errorMessage,
                errorStack: err instanceof Error ? err.stack : undefined,
                errorName,
                isNetworkError,
                isParseError,
                isStreamError,
                threadId,
                userQuery: userQuery.substring(0, 150),
                streamMetrics: {
                  duration: errorDuration,
                  durationFormatted: `${(errorDuration / 1000).toFixed(2)}s`,
                  eventCount,
                  bytesReceived,
                  firstEventTime,
                  lastEventTime,
                  streamStartTime,
                  avgBytesPerEvent:
                    eventCount > 0 ? Math.round(bytesReceived / eventCount) : 0,
                  avgEventInterval:
                    eventCount > 1 && lastEventTime && firstEventTime
                      ? Math.round(
                        (lastEventTime - firstEventTime) / (eventCount - 1),
                      )
                      : 0,
                },
                requestContext: {
                  userSelectedType: backendType,
                  hasThreadId: !!threadId,
                  queryLength: userQuery.length,
                  deviceType: getDeviceType(),
                },
                userEmail,
              },
              timestamp: new Date().toISOString(),
            }),
          }).catch(() => { });

          setGenerationError("Something went wrong. Please try again.");
          setLastFailedInput(userQuery);
          setLastFailedThreadId(threadId);
          setIsPreparingStatusConfirmed(false);
          // Clear stream refs on error
          streamReaderRef.current = null;
          activeStreamThreadIdRef.current = null;
          isStreamStoppedRef.current = false;
        }
        if (streamGeneration === streamGenerationRef.current) {
          socketStreamCleanup?.();
          socketStreamCleanupRef.current = null;
        }
        setAssistantLoading(false);

        afterGeneration();
      } catch (error) {
        console.error("Stream failed:", error);
      } finally {
        setSendButtonState("idle");
        setGenerationStatus((prev) => ({ ...prev, stage: "idle" }));
        setCanShowStopButton(false);

        if (streamGeneration === streamGenerationRef.current) {
          requestLockRef.current = false;
        }
      }
    },
    [
      setAssistantLoading,
      setGenerationError,
      setLastFailedInput,
      setLastFailedThreadId,
      setLimitError,
      setCreditLimitMessage,
      setSendButtonState,
      setGenerationStatus,
      setIsPreparingStatusConfirmed,
      setCanShowStopButton,
      setGenerationStatusLog,
      setChats,
      setCodeResetKey,
      setIsServerBusy,
      setShowServerBusyAlert,
      lastImageUrlRef,
      currentImageGenerationThreadIdRef,
      stopButtonDelayTimerRef,
      promptStartTimeRef,
      streamReaderRef,
      activeStreamThreadIdRef,
      isStreamStoppedRef,
      exhaustedCompileRef,
      exhaustedSavedRef,
      userEmail,
      apiUrl,
      afterGeneration,
    ],
  );

  return { sendMessageToAssistant, stopActiveStream };
}
