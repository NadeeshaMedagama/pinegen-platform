import { isIOSSafari } from "../browserUtils";

describe("browserUtils", () => {
  describe("isIOSSafari", () => {
    let originalNavigator: any;

    beforeEach(() => {
      originalNavigator = global.navigator;
    });

    afterEach(() => {
      Object.defineProperty(global, "navigator", {
        value: originalNavigator,
        writable: true,
        configurable: true,
      });
    });

    const setMockUserAgent = (userAgent: string, maxTouchPoints = 0) => {
      Object.defineProperty(global, "navigator", {
        value: {
          userAgent,
          maxTouchPoints,
        },
        writable: true,
        configurable: true,
      });
    };

    it("returns true for standard iOS Safari (iPhone)", () => {
      setMockUserAgent(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1"
      );
      expect(isIOSSafari()).toBe(true);
    });

    it("returns true for iPadOS Safari (Macintosh with touch points)", () => {
      setMockUserAgent(
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_6) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.0 Safari/605.1.15",
        5
      );
      expect(isIOSSafari()).toBe(true);
    });

    it("returns false for Desktop Safari", () => {
      setMockUserAgent(
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.1 Safari/605.1.15",
        0 // No touch points on standard desktop
      );
      expect(isIOSSafari()).toBe(false);
    });

    it("returns false for iOS Chrome (CriOS)", () => {
      setMockUserAgent(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/106.0.5249.92 Mobile/15E148 Safari/604.1"
      );
      expect(isIOSSafari()).toBe(false);
    });

    it("returns false for iOS Firefox (FxiOS)", () => {
      setMockUserAgent(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/106.0 Mobile/15E148 Safari/605.1.15"
      );
      expect(isIOSSafari()).toBe(false);
    });

    it("returns false for Desktop Chrome", () => {
      setMockUserAgent(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/107.0.0.0 Safari/537.36"
      );
      expect(isIOSSafari()).toBe(false);
    });

    it("returns false for Android Chrome", () => {
      setMockUserAgent(
        "Mozilla/5.0 (Linux; Android 13; SM-G991U) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/107.0.0.0 Mobile Safari/537.36"
      );
      expect(isIOSSafari()).toBe(false);
    });

    it("returns false when navigator is undefined", () => {
      // @ts-ignore
      delete global.navigator;
      expect(isIOSSafari()).toBe(false);
    });
  });
});
