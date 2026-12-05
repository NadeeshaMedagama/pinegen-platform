"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ROUTES } from "@/lib/routes";
import { formatDateGroup } from "../utils/dateHelpers";
import { isCompilationError, isMessageStopped } from "../utils/messageState";
import { BacktestOverview } from "../types/chat";

// Utility function to process and format backtest data from database
const processBacktestDataToOverview = (
  backtestDataRaw: any,
): BacktestOverview | null => {
  if (!backtestDataRaw) return null;

  // Handle both direct backtest object and nested structure
  const backtest = backtestDataRaw.backtest || backtestDataRaw;

  // Check if backtest data is valid (has at least one meaningful value)
  const totalPnlUsd = backtest.total_pnl_usd ?? 0;
  const totalPnlPercentage = backtest.total_pnl_percentage ?? 0;
  const maxDrawdown = backtest.max_equity_drawdown ?? 0;
  const maxDrawdownPct = backtest.max_equity_drawdown_percentage ?? 0;
  const totalTrades = backtest.total_trades ?? 0;
  const profitableTradesPct = backtest.profitable_trades_percentage ?? 0;
  const profitFactor = backtest.profit_factor ?? 0;

  // If all values are zero/empty, consider it as no backtest data
  if (
    totalPnlUsd === 0 &&
    totalPnlPercentage === 0 &&
    maxDrawdown === 0 &&
    maxDrawdownPct === 0 &&
    totalTrades === 0 &&
    profitableTradesPct === 0 &&
    profitFactor === 0
  ) {
    return null;
  }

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
    return factor.toFixed(2);
  };

  return {
    total_pnl: formatPnl(totalPnlUsd, totalPnlPercentage),
    max_drawdown_value: formatDrawdown(maxDrawdown),
    max_drawdown_pct: formatDrawdownPct(maxDrawdownPct),
    total_trades: totalTrades > 0 ? totalTrades.toString() : "-",
    win_rate: formatWinRate(profitableTradesPct),
    profit_factor: formatProfitFactor(profitFactor),
    profitable_trades_fraction:
      backtest.profitable_trades_fraction ||
      (totalTrades > 0
        ? `${Math.round((profitableTradesPct / 100) * totalTrades)}/${totalTrades}`
        : undefined),
  };
};

interface UseAuthProps {
  setAuthInitialized: (value: boolean) => void;
  setIsAuthenticated: (value: boolean) => void;
  setIsRedirectToOnboarding: (value: boolean) => void;
  setUserEmail: (value: string) => void;
  setProfileName: (value: string) => void;
  setPackageType: (value: string) => void;
  setShowQuotaReset: (value: boolean) => void;
  setLoadingThreads: (value: boolean) => void;
  setChats: (value: any[] | ((prev: any[]) => any[])) => void;
  setActiveChatId: (value: string) => void;
  setIsChatStarted: (value: boolean) => void;
  setUserScrolled: (value: boolean) => void;
  setHasScrolled: (value: boolean) => void;
  apiUrl: string;
}

export function useAuth({
  setAuthInitialized,
  setIsAuthenticated,
  setIsRedirectToOnboarding,
  setUserEmail,
  setProfileName,
  setPackageType,
  setShowQuotaReset,
  setLoadingThreads,
  setChats,
  setActiveChatId,
  setIsChatStarted,
  setUserScrolled,
  setHasScrolled,
  apiUrl,
}: UseAuthProps) {
  const router = useRouter();

  useEffect(() => {
    async function checkAuthAndLoadThreads() {
      setAuthInitialized(false);
      setIsRedirectToOnboarding(false);
      try {
        const doFetch = async () => {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout
          try {
            const response = await fetch("/api/auth/user?t=" + Date.now(), {
              method: "GET",
              credentials: "include",
              headers: {
                "Cache-Control": "no-cache, no-store, must-revalidate",
                Pragma: "no-cache",
              },
              signal: controller.signal,
            });

            if (!response.ok) {
              clearTimeout(timeoutId);
              return { res: response, data: null };
            }

            const data = await response.json();
            clearTimeout(timeoutId);
            return { res: response, data };
          } catch (error) {
            clearTimeout(timeoutId);
            throw error;
          }
        };

        let { res, data } = await doFetch();
        if (res.ok) {
          // API returns 200 with user: null when unauthenticated/expired - redirect to login so user never sees blank /app
          if (!data.user?.email) {
            setIsRedirectToOnboarding(false);
            setIsAuthenticated(false);
            setUserEmail("");
            setProfileName("");
            setAuthInitialized(true);
            localStorage.removeItem("chatUserId");
            sessionStorage.clear();
            document.cookie =
              "auth_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=localhost";
            document.cookie =
              "auth_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=.pinegen.ai";
            router.push(ROUTES.LOGIN);
            return;
          }

          // New accounts (`needsOnboarding: true`) see hasCompletedOnboarding false from /api/auth/user.
          if (data.user?.hasCompletedOnboarding === false) {
            setIsRedirectToOnboarding(true);
            setAuthInitialized(true);
            router.replace(ROUTES.ONBOARDING);
            return;
          }

          setIsRedirectToOnboarding(false);
          setIsAuthenticated(true);

          const email = data.user.email;
          const name = data.user.profileName || "";
          setUserEmail(email);
          setProfileName(name);

          // Immediately hydrate cached chats for this user so sidebar displays without waiting for /thread/list
          if (email && typeof window !== "undefined") {
            try {
              const cached = localStorage.getItem(`pinegen_cached_chats_${email}`);
              if (cached) {
                const parsed = JSON.parse(cached);
                if (Array.isArray(parsed) && parsed.length > 0) {
                  setChats((prev) => (prev.length === 0 ? parsed : prev));
                  setLoadingThreads(false);
                }
              }
            } catch (e) {
              // Ignore cache parse error
            }
          }

          // Set auth initialized immediately after successful auth check
          // This allows the UI to render while threads are loading
          setAuthInitialized(true);

          // Parallelize the user package fetch and the thread list fetch to reduce serial latency.
          let userPackageType = "hobby";
          setLoadingThreads(true);

          if (email) {
            const pkgController = new AbortController();
            const pkgTimeoutId = setTimeout(() => pkgController.abort(), 8000);
            const pkgPromise = fetch(
              `${apiUrl}/user-packages?email=${encodeURIComponent(email)}`,
              { cache: "no-store", signal: pkgController.signal }
            ).then(async (res) => {
              clearTimeout(pkgTimeoutId);
              if (res.ok) return res.json();
              throw new Error("Failed to fetch packages");
            }).catch(e => {
              clearTimeout(pkgTimeoutId);
              throw e;
            });

            const threadsController = new AbortController();
            const threadsTimeoutId = setTimeout(() => threadsController.abort(), 12000);
            const threadsPromise = fetch(
              `${apiUrl}/thread/list?email=${encodeURIComponent(email)}`,
              { signal: threadsController.signal }
            ).then(async (res) => {
              clearTimeout(threadsTimeoutId);
              if (res.ok) return res.json();
              throw new Error("Failed to fetch threads");
            }).catch(e => {
              clearTimeout(threadsTimeoutId);
              throw e;
            });

            // Fetch packages in background without blocking thread loading
            pkgPromise
              .then((json) => {
                const pkg = json?.data ?? json ?? null;
                const plan = ((pkg?.package ?? "hobby") as string).toLowerCase();
                userPackageType = plan;
                setPackageType(plan);

                if (pkg?.showQuotaResetNotification) {
                  setShowQuotaReset(true);
                  fetch(
                    `${apiUrl}/user-packages/clear-quota-reset-notification`,
                    {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ email }),
                    }
                  ).catch(() => {});
                }
              })
              .catch(() => {
                setPackageType("hobby");
              });

            // Process threads immediately as soon as threadsPromise resolves
            try {
              const threadsData = await threadsPromise;

              if (threadsData?.threads && threadsData.threads.length > 0) {
                // Threads are already sorted by createdAt (descending) from the API
                const loadedChats = threadsData.threads.map((thread, idx) => {
                  const threadId = thread._id;
                  let title = "";
                  // Prefer a backend-provided title/name (e.g. after rename) when available
                  const backendTitleRaw =
                    (typeof thread?.title === "string" && thread.title) ||
                    (typeof thread?.threadTitle === "string" &&
                      thread.threadTitle) ||
                    (typeof thread?.name === "string" && thread.name) ||
                    (typeof thread?.thread_name === "string" &&
                      thread.thread_name) ||
                    (typeof thread?.threadName === "string" &&
                      thread.threadName) ||
                    "";
                  const backendTitle = backendTitleRaw.trim();
                  const hasMeaningfulBackendTitle =
                    backendTitle.length > 0 &&
                    backendTitle.toLowerCase() !== "untitled thread";

                  // Deduplicate messages - ensure each user query appears only once
                  // CRITICAL: NEVER remove messages with outputs (code/image/explanation)
                  // Strategy: Keep ALL messages with outputs, only deduplicate query-only messages
                  let uniqueMessages = [];
                  if (thread.messages && thread.messages.length > 0) {
                    // Step 1: Separate messages with outputs from those without
                    const messagesWithOutputs = [];
                    const messagesWithoutOutputs = [];
                    const messagesWithoutQuery = [];

                    // CRITICAL: First pass - merge queries into messages with outputs if they're missing
                    // This handles cases where backend saves query and output in separate messages
                    const messagesWithMergedQueries = thread.messages.map(
                      (msg, msgIdx) => {
                        const hasOutput = !!(
                          msg.code ||
                          msg.image_url ||
                          msg.explanation
                        );

                        // If message has output but no query, try to find query from nearby messages
                        if (hasOutput && !msg.query) {
                          // Look backwards for a query-only message
                          for (
                            let i = msgIdx - 1;
                            i >= 0 && i >= msgIdx - 3;
                            i--
                          ) {
                            const prevMsg = thread.messages[i];
                            const prevIsStopped = isMessageStopped(prevMsg);
                            if (
                              prevMsg.query &&
                              !prevMsg.code &&
                              !prevMsg.image_url &&
                              !prevMsg.explanation &&
                              !isCompilationError(prevMsg) &&
                              !prevIsStopped
                            ) {
                              // Check if timestamps are close (within 10 seconds)
                              if (msg.timestamp && prevMsg.timestamp) {
                                const timeDiff = Math.abs(
                                  new Date(msg.timestamp).getTime() -
                                  new Date(prevMsg.timestamp).getTime(),
                                );
                                if (timeDiff < 10000) {
                                  return { ...msg, query: prevMsg.query };
                                }
                              } else {
                                // If no timestamps, just use the previous query-only message
                                return { ...msg, query: prevMsg.query };
                              }
                            }
                          }
                        }
                        return msg;
                      },
                    );

                    messagesWithMergedQueries.forEach((msg, msgIdx) => {
                      if (!msg.query) {
                        messagesWithoutQuery.push({ msg, msgIdx });
                        return;
                      }

                      const isMsgStopped = isMessageStopped(msg);
                      const hasOutput = !!(
                        msg.code ||
                        msg.image_url ||
                        msg.explanation ||
                        isCompilationError(msg) ||
                        isMsgStopped
                      );

                      if (hasOutput) {
                        // ALWAYS keep messages with outputs - never deduplicate these
                        messagesWithOutputs.push({ msg, msgIdx });
                      } else {
                        // Only deduplicate messages without outputs
                        messagesWithoutOutputs.push({ msg, msgIdx });
                      }
                    });

                    // Step 2: For messages without outputs, deduplicate by query
                    // But only remove if there's already a message with the same query that HAS an output
                    const seenQueriesWithOutputs = new Set();
                    messagesWithOutputs.forEach(({ msg }) => {
                      if (msg.query) {
                        const normalized = msg.query.trim();
                        seenQueriesWithOutputs.add(normalized);
                      }
                    });

                    const queriesWithOutputsArray = Array.from(
                      seenQueriesWithOutputs,
                    ) as string[];

                    // Filter out query-only messages if we already have that query with an output
                    const uniqueMessagesWithoutOutputs =
                      messagesWithoutOutputs.filter(({ msg, msgIdx }) => {
                        if (!msg.query) return true;
                        const normalizedQuery = msg.query.trim();
                        const hasDuplicateWithOutput =
                          seenQueriesWithOutputs.has(normalizedQuery);
                        // Only keep this query-only message if we DON'T have it with an output
                        return !hasDuplicateWithOutput;
                      });

                    // Step 3: Also deduplicate among query-only messages (same query, no output)
                    const seenQueriesOnly = new Map();
                    const finalMessagesWithoutOutputs =
                      uniqueMessagesWithoutOutputs.filter(({ msg, msgIdx }) => {
                        if (!msg.query) return true;
                        const normalizedQuery = msg.query.trim();
                        if (seenQueriesOnly.has(normalizedQuery)) {
                          return false; // Skip duplicate query-only message
                        }
                        seenQueriesOnly.set(normalizedQuery, true);
                        return true;
                      });

                    // Step 4: Combine all messages and sort by original index
                    const allMessages = [
                      ...messagesWithOutputs, // All messages with outputs (never deduplicated)
                      ...finalMessagesWithoutOutputs, // Deduplicated query-only messages
                      ...messagesWithoutQuery, // Messages without query
                    ].sort((a, b) => a.msgIdx - b.msgIdx);

                    // Extract just the message objects
                    uniqueMessages = allMessages.map((item) => item.msg);

                    // CRITICAL FIX: Ensure messages with outputs have a query field
                    // If a message has output but no query, try to find the query from query-only messages
                    // This handles cases where backend saves query and output separately

                    // First, build a map of all query-only messages by their original index
                    const queryOnlyByIndex = new Map();
                    finalMessagesWithoutOutputs.forEach(({ msg, msgIdx }) => {
                      if (msg.query) {
                        queryOnlyByIndex.set(msgIdx, msg.query);
                      }
                    });

                    // Also check messages that were removed (duplicates with outputs)
                    messagesWithoutOutputs.forEach(({ msg, msgIdx }) => {
                      if (msg.query && !queryOnlyByIndex.has(msgIdx)) {
                        queryOnlyByIndex.set(msgIdx, msg.query);
                      }
                    });

                    // Now ensure all messages with outputs have queries
                    uniqueMessages = uniqueMessages.map((m, currentIndex) => {
                      const isMsgStopped = isMessageStopped(m);
                      const hasOutput = !!(
                        m.code ||
                        m.image_url ||
                        m.explanation ||
                        isCompilationError(m) ||
                        isMsgStopped
                      );
                      if (hasOutput && !m.query) {
                        // Strategy 1: Check if there's a query-only message right before this one in the final list
                        if (currentIndex > 0) {
                          const prevMsg = uniqueMessages[currentIndex - 1];
                          const prevIsStopped = isMessageStopped(prevMsg);
                          if (
                            prevMsg.query &&
                            !prevMsg.code &&
                            !prevMsg.image_url &&
                            !prevMsg.explanation &&
                            !isCompilationError(prevMsg) &&
                            !prevIsStopped
                          ) {
                            m.query = prevMsg.query;
                            return m;
                          }
                        }

                        // Strategy 2: Find the closest query-only message by timestamp
                        let closestQuery = null;
                        let closestTimeDiff = Infinity;

                        queryOnlyByIndex.forEach((query, originalIdx) => {
                          // Try to find messages in the original thread.messages array
                          const originalMsg = thread.messages[originalIdx];
                          if (
                            originalMsg &&
                            originalMsg.timestamp &&
                            m.timestamp
                          ) {
                            const timeDiff = Math.abs(
                              new Date(m.timestamp).getTime() -
                              new Date(originalMsg.timestamp).getTime(),
                            );
                            if (
                              timeDiff < closestTimeDiff &&
                              timeDiff < 10000
                            ) {
                              // Within 10 seconds
                              closestTimeDiff = timeDiff;
                              closestQuery = query;
                            }
                          }
                        });

                        if (closestQuery) {
                          m.query = closestQuery;
                        } else {
                          // Strategy 3: Use the first available query from query-only messages
                          const firstQuery = queryOnlyByIndex
                            .values()
                            .next().value;
                          if (firstQuery) {
                            m.query = firstQuery;
                          } else {
                            console.warn(
                              `⚠️ [PAGE RELOAD] Thread ${threadId} - Message with output has no query and no query-only messages found`,
                            );
                          }
                        }
                      }
                      return m;
                    });

                    const firstUserMsg = uniqueMessages.find(
                      (msg) => msg.query,
                    );
                    const computedTitle =
                      (firstUserMsg?.query || "").slice(0, 30) ||
                      "Untitled Thread";
                    title = hasMeaningfulBackendTitle
                      ? backendTitle
                      : computedTitle;

                    // Sort messages by timestamp to ensure correct order
                    // Messages should be in chronological order (oldest first)
                    uniqueMessages.sort((a, b) => {
                      const timeA = a.timestamp
                        ? new Date(a.timestamp).getTime()
                        : 0;
                      const timeB = b.timestamp
                        ? new Date(b.timestamp).getTime()
                        : 0;
                      return timeA - timeB; // Ascending order (oldest first)
                    });
                    // Ensure messages with outputs have a valid type for rendering

                    // Normalize types from database (GENERATE -> Generate, etc.)
                    // If type is missing but has code/image, default to "Generate"
                    // If type is missing but has explanation, default to "Explain"
                    uniqueMessages = uniqueMessages.map((m) => {
                      // Normalize type from database
                      // Mapping: Code -> Generate (GENERATE), Fix -> Refactor (REFACTOR),
                      // Explain (EXPLAIN), Ask -> Consult (CONSULT), Chat -> Small Talk (SMALL_TALK)
                      if (m.type) {
                        const normalizedType = m.type
                          .toLowerCase()
                          .replace(/_/g, "")
                          .replace(/\s+/g, "");

                        // Types that show code and image (like Generate)
                        if (
                          normalizedType === "generate" ||
                          normalizedType === "code" ||
                          normalizedType === "refactor" ||
                          normalizedType === "fix"
                        ) {
                          // Code, Generate, Fix, Refactor all show code and image
                          m.type = "Generate";
                        }
                        // Types that show explanation (like Explain)
                        else if (
                          normalizedType === "explain" ||
                          normalizedType === "consult" ||
                          normalizedType === "ask" ||
                          normalizedType === "smalltalk" ||
                          normalizedType === "chat" ||
                          normalizedType === "other"
                        ) {
                          if (normalizedType === "explain") {
                            m.type = "Explain";
                          } else if (
                            normalizedType === "consult" ||
                            normalizedType === "ask"
                          ) {
                            m.type = "Consult";
                          } else if (
                            normalizedType === "smalltalk" ||
                            normalizedType === "chat"
                          ) {
                            m.type = "SmallTalk";
                          } else {
                            m.type = "Other";
                          }
                        }
                        // Compile errors
                        else if (
                          normalizedType === "compileerror" ||
                          normalizedType === "compile_error"
                        ) {
                          m.type = "CompileError";
                        }
                        // Keep other types as-is (capitalize first letter)
                        else {
                          // Handle snake_case and UPPERCASE
                          const parts = m.type.split(/[_\s]+/);
                          m.type = parts
                            .map(
                              (part) =>
                                part.charAt(0).toUpperCase() +
                                part.slice(1).toLowerCase(),
                            )
                            .join("");
                        }
                      } else {
                        // If no type, assign based on content
                        if (m.code || m.image_url) {
                          m.type = "Generate";
                        } else if (m.explanation) {
                          m.type = "Explain";
                        } else if (m.compileError) {
                          m.type = "CompileError";
                        }
                      }

                      // FINAL CHECK: Ensure messages with outputs ALWAYS have a query
                      const isMsgStopped = isMessageStopped(m);
                      const hasOutput = !!(
                        m.code ||
                        m.image_url ||
                        m.explanation ||
                        isCompilationError(m) ||
                        isMsgStopped
                      );
                      if (hasOutput && !m.query) {
                        console.error(
                          `❌ [PAGE RELOAD] Thread ${threadId} - CRITICAL: Message with output (type: ${m.type}) has NO QUERY!`,
                          {
                            hasCode: !!m.code,
                            hasImage: !!m.image_url,
                            hasExplanation: !!m.explanation,
                            type: m.type,
                            timestamp: m.timestamp,
                          },
                        );
                        // Try one more time to find a query from the original thread messages
                        const originalMsg = thread.messages.find((orig) => {
                          if (orig.timestamp && m.timestamp) {
                            const timeDiff = Math.abs(
                              new Date(orig.timestamp).getTime() -
                              new Date(m.timestamp).getTime(),
                            );
                            const origIsStopped = isMessageStopped(orig);
                            return (
                              timeDiff < 5000 &&
                              orig.query &&
                              !orig.code &&
                              !orig.image_url &&
                              !orig.explanation &&
                              !isCompilationError(orig) &&
                              !origIsStopped
                            );
                          }
                          return false;
                        });
                        if (originalMsg?.query) {
                          m.query = originalMsg.query;
                        }
                      }

                      // Process backtest data if available
                      if (m.backtest) {
                        const overviewData = processBacktestDataToOverview(
                          m.backtest,
                        );
                        if (overviewData) {
                          m.overview = overviewData;
                          m.eligible = true; // Mark as eligible for backtest display
                        }
                      }

                      // Keep hydrated failures aligned with live compile error behavior.
                      if (isCompilationError(m)) {
                        m.compileError =
                          m.compileError ||
                          "We tried multiple variations, but something in the request is preventing validation.";
                        m.code = "";
                        m.image_url = "";
                        m.explanation = "";
                      }

                      return m;
                    });

                    uniqueMessages = uniqueMessages.filter((m) => {
                      const text = String(m.systemMessage || "").toLowerCase();
                      const isStopSystemBanner =
                        m.isSystemMessage === true &&
                        text.includes("generation stopped");
                      const isStopOnlyMessage =
                        (m.stopped === true ||
                          String((m as any).stopped).toLowerCase() ===
                          "true") &&
                        !m.code &&
                        !m.image_url &&
                        !m.explanation &&
                        !m.query;
                      return !isStopSystemBanner && !isStopOnlyMessage;
                    });
                  } else {
                    title = hasMeaningfulBackendTitle
                      ? backendTitle
                      : "Untitled Thread";
                  }

                  return {
                    id: threadId,
                    title,
                    messages: uniqueMessages,
                    threadId,
                    createdAt: thread.createdAt,
                    dateGroup: formatDateGroup(thread.createdAt),
                  };
                });

                // Check if user has a pending prompt from landing page or if submission is active
                const hasPendingPrompt =
                  typeof window !== "undefined" &&
                  (!!localStorage.getItem("pendingAppPrompt") ||
                    !!new URLSearchParams(window.location.search).get("prompt"));

                // Preserve any newly created/temporary chats that might have been added in memory
                setChats((prevChats) => {
                  const pendingChats = (prevChats || []).filter((c) =>
                    Boolean(c.threadId?.startsWith("temp-")),
                  );
                  return [...pendingChats, ...loadedChats];
                });

                // Cache loaded chats for instant 0ms retrieval on future page visits
                if (typeof window !== "undefined") {
                  try {
                    localStorage.setItem(`pinegen_cached_chats_${email}`, JSON.stringify(loadedChats));
                    localStorage.setItem("lastUserEmail", email);
                  } catch (e) {}
                }

                // If a prompt is pending submission from landing page or a chat is already active,
                // do NOT override activeChatId or reset isChatStarted to false.
                if (!hasPendingPrompt) {
                  const saveThreadId =
                    typeof window !== "undefined"
                      ? localStorage.getItem("lastActiveThreadId")
                      : null;
                  const targetThread = saveThreadId
                    ? loadedChats.find((c) => c.threadId === saveThreadId)
                    : null;

                  if (targetThread) {
                    setActiveChatId(targetThread.threadId);
                    setIsChatStarted(true);
                    setUserScrolled(false);
                    setHasScrolled(false);
                  } else {
                    const isHobbyOrFree =
                      userPackageType === "hobby" || userPackageType === "free";

                    if (isHobbyOrFree && loadedChats.length > 0) {
                      const firstThreadId = loadedChats[0].threadId;
                      setActiveChatId(firstThreadId);
                      setIsChatStarted(true);

                      setUserScrolled(false);
                      setHasScrolled(false);
                    } else {
                      setActiveChatId("new");
                      setIsChatStarted(false);

                      setUserScrolled(false);
                      setHasScrolled(true);
                    }
                  }
                }
                setLoadingThreads(false);
                return;
              }
            } catch (err) {
              console.warn("Failed to load threads:", err);
            }
            setLoadingThreads(false);
          }
        } else {
          // Not authenticated - set initialized and redirect
          setIsRedirectToOnboarding(false);
          setAuthInitialized(true);
          // Clear any stored authentication data
          localStorage.removeItem("chatUserId");
          sessionStorage.clear();
          // Remove localhost cookie
          document.cookie =
            "auth_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=localhost";
          // Remove pinegen.ai cookie
          document.cookie =
            "auth_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=.pinegen.ai";
          router.push(ROUTES.LOGIN);
        }
      } catch (err) {
        // Set initialized even on error so UI can render
        setIsRedirectToOnboarding(false);
        setAuthInitialized(true);
        // Clear any stored authentication data on error
        localStorage.removeItem("chatUserId");
        sessionStorage.clear();
        // Remove localhost cookie
        document.cookie =
          "auth_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=localhost";
        // Remove pinegen.ai cookie
        document.cookie =
          "auth_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=.pinegen.ai";
        router.push(ROUTES.LOGIN);
      } finally {
        setLoadingThreads(false);
        // Ensure authInitialized is set even if something goes wrong
        setAuthInitialized(true);
      }
    }
    checkAuthAndLoadThreads();
  }, [
    router,
    apiUrl,
    setAuthInitialized,
    setIsAuthenticated,
    setIsRedirectToOnboarding,
    setUserEmail,
    setProfileName,
    setPackageType,
    setShowQuotaReset,
    setLoadingThreads,
    setChats,
    setActiveChatId,
    setIsChatStarted,
    setUserScrolled,
    setHasScrolled,
  ]);
}
