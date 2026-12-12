import { NextRequest } from "next/server";
import { getCookieDomain, clearAuthAndRedirect } from "../authUtils";
import { ROUTES } from "../routes";

// Mock next/navigation
const mockPush = jest.fn();
const mockRouter = {
  push: mockPush,
  replace: jest.fn(),
  prefetch: jest.fn(),
  back: jest.fn(),
  forward: jest.fn(),
  refresh: jest.fn(),
};

jest.mock("next/navigation", () => ({
  useRouter: () => mockRouter,
}));

describe("authUtils", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Reset localStorage and sessionStorage
    localStorage.clear();
    sessionStorage.clear();
    // Reset document.cookie
    document.cookie = "";
  });

  describe("getCookieDomain", () => {
    let originalEnv: string | undefined;

    beforeEach(() => {
      originalEnv = process.env.NODE_ENV;
    });

    afterEach(() => {
      (process.env as any).NODE_ENV = originalEnv;
    });

    it("should return undefined for non-production environment", () => {
      (process.env as any).NODE_ENV = "development";

      const request = new NextRequest("http://localhost:3000");
      const result = getCookieDomain(request);

      expect(result).toBeUndefined();
    });

    it("should return undefined for localhost in production", () => {
      (process.env as any).NODE_ENV = "production";

      const request = new NextRequest("http://localhost:3000", {
        headers: {
          host: "localhost:3000",
        },
      });
      const result = getCookieDomain(request);

      expect(result).toBeUndefined();
    });

    it("should return undefined for 127.0.0.1 in production", () => {
      (process.env as any).NODE_ENV = "production";

      const request = new NextRequest("http://127.0.0.1:3000", {
        headers: {
          host: "127.0.0.1:3000",
        },
      });
      const result = getCookieDomain(request);

      expect(result).toBeUndefined();
    });

    it("should return domain for production hostname without port", () => {
      (process.env as any).NODE_ENV = "production";

      const request = new NextRequest("https://pinegen.ai", {
        headers: {
          host: "pinegen.ai",
        },
      });
      const result = getCookieDomain(request);

      expect(result).toBe(".pinegen.ai");
    });

    it("should return parent domain for subdomain in production", () => {
      (process.env as any).NODE_ENV = "production";

      const request = new NextRequest("https://www.pinegen.ai", {
        headers: {
          host: "www.pinegen.ai",
        },
      });
      const result = getCookieDomain(request);

      expect(result).toBe(".pinegen.ai");
    });

    it("should handle hostname with port in production", () => {
      (process.env as any).NODE_ENV = "production";

      const request = new NextRequest("https://pinegen.ai:8080", {
        headers: {
          host: "pinegen.ai:8080",
        },
      });
      const result = getCookieDomain(request);

      expect(result).toBe(".pinegen.ai");
    });

    it("should return undefined when host header is missing", () => {
      (process.env as any).NODE_ENV = "production";

      const request = new NextRequest("https://example.com", {
        headers: {},
      });
      const result = getCookieDomain(request);

      expect(result).toBeUndefined();
    });

    it("should return undefined for non-pinegen domains", () => {
      (process.env as any).NODE_ENV = "production";

      const request = new NextRequest("https://example.com", {
        headers: {
          host: "example.com",
        },
      });
      const result = getCookieDomain(request);

      // authUtils.getCookieDomain only works for pinegen.ai domains
      expect(result).toBeUndefined();
    });
  });

  describe("clearAuthAndRedirect", () => {
    beforeEach(() => {
      // Mock window object
      const originalLocation = window.location;
      delete (window as any).location;
      (window as any).location = {
        href: "http://localhost:3000/app",
      };
    });

    it("should clear localStorage chatUserId", () => {
      localStorage.setItem("chatUserId", "user123");
      expect(localStorage.getItem("chatUserId")).toBe("user123");

      clearAuthAndRedirect(mockRouter);

      expect(localStorage.getItem("chatUserId")).toBeNull();
    });

    it("should clear sessionStorage", () => {
      sessionStorage.setItem("key1", "value1");
      sessionStorage.setItem("key2", "value2");
      expect(sessionStorage.length).toBeGreaterThan(0);

      clearAuthAndRedirect(mockRouter);

      expect(sessionStorage.length).toBe(0);
    });

    it("should clear auth_token cookie", () => {
      document.cookie = "auth_token=token123; path=/";
      expect(document.cookie).toContain("auth_token");

      clearAuthAndRedirect(mockRouter);

      // Cookie should be expired (set to past date)
      expect(document.cookie).not.toContain("auth_token=token123");
    });

    it("should redirect to login route", () => {
      clearAuthAndRedirect(mockRouter);

      expect(mockPush).toHaveBeenCalledWith(ROUTES.LOGIN);
    });

    it("should not throw error when localStorage is empty", () => {
      localStorage.clear();

      expect(() => clearAuthAndRedirect(mockRouter)).not.toThrow();
      expect(mockPush).toHaveBeenCalledWith(ROUTES.LOGIN);
    });

    it("should not throw error when sessionStorage is empty", () => {
      sessionStorage.clear();

      expect(() => clearAuthAndRedirect(mockRouter)).not.toThrow();
      expect(mockPush).toHaveBeenCalledWith(ROUTES.LOGIN);
    });

    it("should handle multiple localStorage items", () => {
      localStorage.setItem("chatUserId", "user123");
      localStorage.setItem("otherKey", "otherValue");

      clearAuthAndRedirect(mockRouter);

      expect(localStorage.getItem("chatUserId")).toBeNull();
      // Other items should remain (only chatUserId is cleared)
      expect(localStorage.getItem("otherKey")).toBe("otherValue");
    });

    it("should handle multiple cookies", () => {
      document.cookie = "auth_token=token123; path=/";
      document.cookie = "other_cookie=value; path=/";

      clearAuthAndRedirect(mockRouter);

      // auth_token should be cleared
      expect(document.cookie).not.toContain("auth_token=token123");
    });

    it("should work in server-side environment", () => {
      // Mock server-side (no window)
      const originalWindow = global.window;
      // @ts-ignore
      delete global.window;

      // Should not throw
      expect(() => clearAuthAndRedirect(mockRouter)).not.toThrow();

      // Restore window
      global.window = originalWindow;
    });
  });
});

