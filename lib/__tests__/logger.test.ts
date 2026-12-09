import logger from "../logger";

// Mock fetch
global.fetch = jest.fn();

describe("logger", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      status: 200,
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe("error method", () => {


    it("should report error to server in all environments", async () => {
      await logger.error("Test error message");

      expect(global.fetch).toHaveBeenCalledWith("/api/error-log", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: expect.stringContaining("Test error message"),
      });
    });

    it("should include error object details in request", async () => {
      const error = new Error("Test error");
      error.stack = "Error stack trace";

      await logger.error("Error occurred", error);

      const callArgs = (global.fetch as jest.Mock).mock.calls[0];
      const body = JSON.parse(callArgs[1].body);

      expect(body.error.message).toBe("Test error");
      expect(body.error.name).toBe("Error");
      expect(body.error.stack).toBe("Error stack trace");
      expect(body.errorType).toBe("error");
    });

    it("should create Error from string error", async () => {
      await logger.error("Error occurred", "String error");

      const callArgs = (global.fetch as jest.Mock).mock.calls[0];
      const body = JSON.parse(callArgs[1].body);

      expect(body.error.message).toBe("String error");
    });

    it("should create Error from unknown error type", async () => {
      await logger.error("Error occurred", { some: "object" });

      const callArgs = (global.fetch as jest.Mock).mock.calls[0];
      const body = JSON.parse(callArgs[1].body);

      expect(body.error.message).toBeDefined();
    });

    it("should include context in request", async () => {
      const context = { userId: "123", action: "test" };

      await logger.error("Error occurred", undefined, context);

      const callArgs = (global.fetch as jest.Mock).mock.calls[0];
      const body = JSON.parse(callArgs[1].body);

      // Context should include original fields plus timestamp fields added by logger
      expect(body.context).toMatchObject(context);
      expect(body.context.timestamp).toBeDefined();
      expect(body.context.timestampUnix).toBeDefined();
    });

    it("should include timestamp in request", async () => {
      const beforeTime = new Date().toISOString();

      await logger.error("Error occurred");

      const callArgs = (global.fetch as jest.Mock).mock.calls[0];
      const body = JSON.parse(callArgs[1].body);

      expect(body.timestamp).toBeDefined();
      expect(new Date(body.timestamp).getTime()).toBeGreaterThanOrEqual(
        new Date(beforeTime).getTime()
      );
    });

    it("should include userAgent when available", async () => {
      const originalNavigator = global.navigator;
      // Mock navigator with a simple user agent
      Object.defineProperty(global, 'navigator', {
        value: {
          userAgent: "Mozilla/5.0",
        },
        writable: true,
        configurable: true,
      });

      await logger.error("Error occurred");

      const callArgs = (global.fetch as jest.Mock).mock.calls[0];
      if (callArgs && callArgs[1]) {
        const body = JSON.parse(callArgs[1].body);
        // Check that userAgent contains our mocked value (jsdom might add extra info)
        expect(body.userAgent).toContain("Mozilla/5.0");
      }

      global.navigator = originalNavigator;
    });

    it("should include empty userAgent when navigator is not available", async () => {
      const originalNavigator = global.navigator;
      // @ts-ignore
      delete global.navigator;
      
      // Mock window to be undefined to simulate server-side
      const originalWindow = global.window;
      // @ts-ignore
      delete global.window;

      await logger.error("Error occurred");

      expect(global.fetch).toHaveBeenCalled();
      const callArgs = (global.fetch as jest.Mock).mock.calls[0];
      if (callArgs && callArgs[1]) {
        const body = JSON.parse(callArgs[1].body);
        expect(body.userAgent).toBe("");
      }

      global.navigator = originalNavigator;
      global.window = originalWindow;
    });

    it("should include URL when window is available", async () => {
      const originalLocation = window.location.href;
      window.history.replaceState(null, "", "/test");

      await logger.error("Error occurred");

      expect(global.fetch).toHaveBeenCalled();
      const callArgs = (global.fetch as jest.Mock).mock.calls[0];
      if (callArgs && callArgs[1]) {
        const body = JSON.parse(callArgs[1].body);
        expect(body.url).toBe("http://localhost/test");
      }

      window.history.replaceState(null, "", new URL(originalLocation).pathname);
    });

    it("should silently handle fetch errors", async () => {
      (global.fetch as jest.Mock).mockRejectedValue(new Error("Network error"));

      // Should not throw
      await expect(logger.error("Error occurred")).resolves.not.toThrow();
    });

    it("should use message as error when no error provided", async () => {
      await logger.error("Error message");

      expect(global.fetch).toHaveBeenCalled();
      const callArgs = (global.fetch as jest.Mock).mock.calls[0];
      if (callArgs && callArgs[1]) {
        const body = JSON.parse(callArgs[1].body);
        expect(body.error.message).toBe("Error message");
      }
    });

    it("should handle null error gracefully", async () => {
      await logger.error("Error occurred", null);

      expect(global.fetch).toHaveBeenCalled();
      const callArgs = (global.fetch as jest.Mock).mock.calls[0];
      if (callArgs && callArgs[1]) {
        const body = JSON.parse(callArgs[1].body);
        expect(body.error.message).toBe("Error occurred");
      }
    });

    it("should handle undefined error gracefully", async () => {
      await logger.error("Error occurred", undefined);

      expect(global.fetch).toHaveBeenCalled();
      const callArgs = (global.fetch as jest.Mock).mock.calls[0];
      if (callArgs && callArgs[1]) {
        const body = JSON.parse(callArgs[1].body);
        expect(body.error.message).toBe("Error occurred");
      }
    });
  });

  describe("logger export", () => {
    it("should export logger instance", () => {
      expect(logger).toBeDefined();
      expect(typeof logger.error).toBe("function");
    });

    it("should export default logger", () => {
      const defaultLogger = require("../logger").default;
      // Both should be instances of ClientLogger with the same methods
      expect(defaultLogger).toBeDefined();
      expect(defaultLogger.error).toBeDefined();
      expect(typeof defaultLogger.error).toBe("function");
    });
  });
});

