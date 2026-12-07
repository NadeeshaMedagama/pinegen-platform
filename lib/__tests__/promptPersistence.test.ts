import {
  getDeviceType,
  getUserIp,
  getEmailByIp,
  savePromptImmediately,
  getLastPromptState,
  markPromptCompleted,
  debouncedSavePrompt,
  PromptData,
  LastPromptResponse,
} from "../promptPersistence";

// Mock fetch
global.fetch = jest.fn();

// Store original console methods
const originalError = console.error;
const originalWarn = console.warn;

describe("promptPersistence", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    // Suppress console.error and console.warn during tests to reduce noise
    console.error = jest.fn();
    console.warn = jest.fn();
  });

  afterEach(() => {
    jest.useRealTimers();
    // Restore original console methods
    console.error = originalError;
    console.warn = originalWarn;
  });

  describe("getDeviceType", () => {
    it("should return mobile for mobile user agent", () => {
      Object.defineProperty(navigator, "userAgent", {
        writable: true,
        value: "Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X)",
      });

      const result = getDeviceType();

      expect(result).toBe("mobile");
    });

    it("should return mobile for Android user agent", () => {
      Object.defineProperty(navigator, "userAgent", {
        writable: true,
        value: "Mozilla/5.0 (Linux; Android 10; SM-G973F)",
      });

      const result = getDeviceType();

      expect(result).toBe("mobile");
    });

    it("should return desktop for desktop user agent", () => {
      Object.defineProperty(navigator, "userAgent", {
        writable: true,
        value: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      });

      const result = getDeviceType();

      expect(result).toBe("desktop");
    });

    it("should return desktop when navigator is undefined", () => {
      const originalNavigator = global.navigator;
      // @ts-ignore
      delete global.navigator;

      const result = getDeviceType();

      expect(result).toBe("desktop");

      global.navigator = originalNavigator;
    });
  });

  describe("getUserIp", () => {
    it("should return IP address from API", async () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        headers: { get: (name: string) => (name === "content-type" ? "application/json" : null) },
        text: async () => JSON.stringify({ ip: "192.168.1.1" }),
      });

      const result = await getUserIp();

      expect(result).toBe("192.168.1.1");
      expect(global.fetch).toHaveBeenCalledWith("/api/get-ip");
    });

    it("should return null on fetch error", async () => {
      (global.fetch as jest.Mock).mockRejectedValue(new Error("Network error"));

      const result = await getUserIp();

      expect(result).toBeNull();
    });

    it("should return null when response is not ok", async () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: false,
        headers: { get: () => null },
        text: async () => "{}",
      });

      const result = await getUserIp();

      expect(result).toBeNull();
    });
  });

  describe("getEmailByIp", () => {
    it("should return email from API", async () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        headers: { get: (name: string) => (name === "content-type" ? "application/json" : null) },
        text: async () => JSON.stringify({ email: "test@example.com" }),
      });

      const result = await getEmailByIp("192.168.1.1");

      expect(result).toBe("test@example.com");
      expect(global.fetch).toHaveBeenCalledWith("/api/auth/email-by-ip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ip: "192.168.1.1" }),
      });
    });

    it("should return null on fetch error", async () => {
      (global.fetch as jest.Mock).mockRejectedValue(new Error("Network error"));

      const result = await getEmailByIp("192.168.1.1");

      expect(result).toBeNull();
    });
  });

  describe("savePromptImmediately", () => {
    it("should save prompt successfully", async () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => ({ success: true }),
      });

      const result = await savePromptImmediately(
        "Test prompt",
        "test@example.com"
      );

      expect(result.success).toBe(true);
      const callArgs = (global.fetch as jest.Mock).mock.calls[0];
      expect(callArgs[0]).toBe("/api/prompts/save");
      expect(callArgs[1].method).toBe("POST");
      expect(callArgs[1].headers).toEqual({
        "Content-Type": "application/json",
      });
      const body = JSON.parse(callArgs[1].body);
      expect(body.email).toBe("test@example.com");
      expect(body.promptInput).toBe("Test prompt");
      expect(typeof body.deviceType).toBe("string");
      expect(callArgs[1].signal).toBeInstanceOf(AbortSignal);
    });

    it("should return error for empty prompt", async () => {
      const result = await savePromptImmediately("", "test@example.com");

      expect(result.success).toBe(false);
      expect(result.error).toBe("Prompt cannot be empty");
      expect(global.fetch).not.toHaveBeenCalled();
    });

    it("should return error for prompt with only whitespace", async () => {
      const result = await savePromptImmediately("   ", "test@example.com");

      expect(result.success).toBe(false);
      expect(result.error).toBe("Prompt cannot be empty");
    });

    it("should return error for prompt longer than 10000 characters", async () => {
      const longPrompt = "a".repeat(10001);
      const result = await savePromptImmediately(
        longPrompt,
        "test@example.com"
      );

      expect(result.success).toBe(false);
      expect(result.error).toBe("Prompt is too long (max 10,000 characters)");
    });

    it("should handle timeout error", async () => {
      const controller = new AbortController();
      controller.abort();

      (global.fetch as jest.Mock).mockImplementation(() => {
        return Promise.reject(new DOMException("Aborted", "AbortError"));
      });

      const result = await savePromptImmediately("Test prompt");

      expect(result.success).toBe(false);
      expect(result.error).toBe("Save operation timed out");
    });

    it("should handle network error", async () => {
      (global.fetch as jest.Mock).mockRejectedValue(new Error("fetch failed"));

      const result = await savePromptImmediately("Test prompt");

      expect(result.success).toBe(false);
      expect(result.error).toBe("Network connection error");
    });

    it("should handle server error response", async () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: false,
        status: 500,
        json: async () => ({ error: "Server error" }),
      });

      const result = await savePromptImmediately("Test prompt");

      expect(result.success).toBe(false);
      expect(result.error).toBe("Server error");
    });

    it("should trim prompt before saving", async () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => ({ success: true }),
      });

      await savePromptImmediately("  Test prompt  ", "test@example.com");

      const callArgs = (global.fetch as jest.Mock).mock.calls[0];
      const body = JSON.parse(callArgs[1].body);

      expect(body.promptInput).toBe("Test prompt");
    });

    it("should handle null email", async () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => ({ success: true }),
      });

      await savePromptImmediately("Test prompt", null);

      const callArgs = (global.fetch as jest.Mock).mock.calls[0];
      const body = JSON.parse(callArgs[1].body);

      expect(body.email).toBeNull();
    });
  });

  describe("getLastPromptState", () => {
    it("should retrieve last prompt state successfully", async () => {
      const mockData = {
        lastPrompt: {
          prompt: "Test prompt",
          createdAt: new Date().toISOString(),
          status: "completed",
        },
        lastOutput: {
          prompt: "Test prompt",
          generatedCode: "code here",
          createdAt: new Date().toISOString(),
          status: "completed",
        },
      };

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => mockData,
      });

      const result = await getLastPromptState("test@example.com");

      expect(result.success).toBe(true);
      expect(result.lastPrompt).toEqual(mockData.lastPrompt);
      expect(result.lastOutput).toEqual(mockData.lastOutput);
    });

    it("should handle timeout error", async () => {
      (global.fetch as jest.Mock).mockImplementation(() => {
        return Promise.reject(new DOMException("Aborted", "AbortError"));
      });

      const result = await getLastPromptState();

      expect(result.success).toBe(false);
      expect(result.error).toBe("Request timed out");
    });

    it("should handle network error", async () => {
      (global.fetch as jest.Mock).mockRejectedValue(new Error("fetch failed"));

      const result = await getLastPromptState();

      expect(result.success).toBe(false);
      expect(result.error).toBe("Network connection error");
    });

    it("should handle server error", async () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: false,
        status: 500,
        json: async () => ({ error: "Server error" }),
      });

      const result = await getLastPromptState();

      expect(result.success).toBe(false);
      expect(result.error).toBe("Server error");
    });
  });

  describe("markPromptCompleted", () => {
    it("should return success", async () => {
      const result = await markPromptCompleted(
        "Test prompt",
        "Generated code",
        "test@example.com"
      );

      expect(result.success).toBe(true);
    });
  });

  describe("debouncedSavePrompt", () => {
    beforeEach(() => {
      jest.useFakeTimers();
      jest.clearAllMocks();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it("should debounce save calls", async () => {
      // Switch to real timers for this test since debouncing with fake timers is complex
      jest.useRealTimers();

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => ({ success: true }),
      });

      // Use a very short delay for testing
      const delay = 100;
      const promise1 = debouncedSavePrompt("Prompt 1", null, delay);
      const promise2 = debouncedSavePrompt("Prompt 2", null, delay);
      const promise3 = debouncedSavePrompt("Prompt 3", null, delay);

      // Wait for the debounce delay plus a small buffer to ensure the timeout fires
      await new Promise((resolve) => setTimeout(resolve, delay + 100));

      // Wait for the last promise to resolve (only the last one resolves due to debouncing)
      // Note: The current implementation only resolves the last promise because previous
      // timeouts are cleared. All promises should resolve with the same result.
      const result3 = await promise3;

      // Should only call fetch once (last call)
      expect(global.fetch).toHaveBeenCalledTimes(1);

      const callArgs = (global.fetch as jest.Mock).mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.promptInput).toBe("Prompt 3");
      expect(result3.success).toBe(true);

      // Switch back to fake timers for other tests
      jest.useFakeTimers();
    }, 20000);

    it("should respect delay parameter", async () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => ({ success: true }),
      });

      const promise = debouncedSavePrompt("Test prompt", null, 1000);

      // Should not call fetch before delay
      jest.advanceTimersByTime(500);
      expect(global.fetch).not.toHaveBeenCalled();

      // Should call fetch after delay
      jest.advanceTimersByTime(500);
      await promise;
      expect(global.fetch).toHaveBeenCalled();
    });

    it("should clear previous timeout on new call", async () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => ({ success: true }),
      });

      const promise1 = debouncedSavePrompt("Prompt 1", null, 1000);

      // Advance time but not enough
      jest.advanceTimersByTime(500);

      // New call should reset timer
      const promise2 = debouncedSavePrompt("Prompt 2", null, 1000);

      // Advance remaining time
      jest.advanceTimersByTime(1000);
      // Flush pending promises
      await Promise.resolve();
      await promise2;

      // Should only call once with second prompt
      expect(global.fetch).toHaveBeenCalledTimes(1);
      const callArgs = (global.fetch as jest.Mock).mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.promptInput).toBe("Prompt 2");
    });
  });
});
