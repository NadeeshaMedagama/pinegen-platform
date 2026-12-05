import { isCompilationError, isMessageStopped } from "../utils/messageState";
import { formatDateGroup, formatDate } from "../utils/dateHelpers";
import { Chat } from "../types/chat";

describe("useAuth pending chat preservation and safety", () => {
  it("safely handles null or undefined threadId without throwing TypeError", () => {
    const prevChats: Chat[] = [
      {
        id: "temp-1",
        title: "Temporary Chat",
        dateGroup: "Today",
        messages: [],
        threadId: "temp-12345",
        createdAt: new Date().toISOString(),
      },
      {
        id: "new-chat",
        title: "New Unsaved Chat",
        dateGroup: "Today",
        messages: [],
        threadId: null, // Critical: null threadId must not crash startsWith
        createdAt: new Date().toISOString(),
      },
      {
        id: "existing-chat",
        title: "Existing Chat",
        dateGroup: "Today",
        messages: [],
        threadId: "thread-abc",
        createdAt: new Date().toISOString(),
      },
    ];

    const loadedChats = [
      {
        id: "thread-abc",
        title: "Existing Chat on Server",
        dateGroup: "Today",
        messages: [],
        threadId: "thread-abc",
        createdAt: new Date().toISOString(),
      },
    ];

    // Reproduce the exact filter predicate from useAuth
    expect(() => {
      const pendingChats = (prevChats || []).filter(
        (c) =>
          Boolean(c.threadId?.startsWith("temp-")) ||
          !loadedChats.some((lc) => lc.threadId === c.threadId),
      );
      expect(pendingChats).toHaveLength(2);
      expect(pendingChats.some((c) => c.threadId === "temp-12345")).toBe(true);
      expect(pendingChats.some((c) => c.threadId === null)).toBe(true);
      expect(pendingChats.some((c) => c.threadId === "thread-abc")).toBe(false);
    }).not.toThrow();
  });

  it("handles isMessageStopped with boolean or string values", () => {
    expect(isMessageStopped({ timestamp: "123", stopped: true })).toBe(true);
    expect(isMessageStopped({ timestamp: "123", stopped: "true" as any })).toBe(true);
    expect(isMessageStopped({ timestamp: "123", stopped: false })).toBe(false);
    expect(isMessageStopped({ timestamp: "123", stopped: undefined })).toBe(false);
  });

  it("identifies compilation errors correctly", () => {
    expect(isCompilationError({ timestamp: "123", compileError: "Syntax error" })).toBe(true);
    expect(isCompilationError({ timestamp: "123", type: "compile_error" })).toBe(true);
    expect(
      isCompilationError({
        timestamp: "123",
        type: "generate",
        compiled: false,
      }),
    ).toBe(true);
    expect(
      isCompilationError({
        timestamp: "123",
        type: "generate",
        compiled: true,
      }),
    ).toBe(false);
  });
});
