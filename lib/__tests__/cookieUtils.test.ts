import { NextRequest } from "next/server";
import { getCookieDomain, isProduction } from "../cookieUtils";

describe("cookieUtils", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("getCookieDomain", () => {
    it("should return undefined for localhost", () => {
      const request = new NextRequest("http://localhost:3000", {
        headers: {
          host: "localhost:3000",
        },
      });

      const result = getCookieDomain(request);

      expect(result).toBeUndefined();
    });

    it("should return undefined for 127.0.0.1", () => {
      const request = new NextRequest("http://127.0.0.1:3000", {
        headers: {
          host: "127.0.0.1:3000",
        },
      });

      const result = getCookieDomain(request);

      expect(result).toBeUndefined();
    });

    it("should return undefined for non-production environment", () => {
      const originalEnv = process.env.NODE_ENV;
      (process.env as any).NODE_ENV = "development";

      const request = new NextRequest("https://example.com", {
        headers: {
          host: "example.com",
        },
      });

      const result = getCookieDomain(request);

      expect(result).toBeUndefined();

      (process.env as any).NODE_ENV = originalEnv;
    });

    it("should return domain for production hostname", () => {
      const originalEnv = process.env.NODE_ENV;
      (process.env as any).NODE_ENV = "production";

      const request = new NextRequest("https://example.com", {
        headers: {
          host: "example.com",
        },
      });

      const result = getCookieDomain(request);

      expect(result).toBe(".example.com");

      (process.env as any).NODE_ENV = originalEnv;
    });

    it("should return parent domain for subdomain in production", () => {
      const originalEnv = process.env.NODE_ENV;
      (process.env as any).NODE_ENV = "production";

      const request = new NextRequest("https://www.example.com", {
        headers: {
          host: "www.example.com",
        },
      });

      const result = getCookieDomain(request);

      expect(result).toBe(".example.com");

      (process.env as any).NODE_ENV = originalEnv;
    });

    it("should handle hostname with port", () => {
      const originalEnv = process.env.NODE_ENV;
      (process.env as any).NODE_ENV = "production";

      const request = new NextRequest("https://example.com:8080", {
        headers: {
          host: "example.com:8080",
        },
      });

      const result = getCookieDomain(request);

      expect(result).toBe(".example.com");

      (process.env as any).NODE_ENV = originalEnv;
    });

    it("should handle complex subdomain structure", () => {
      const originalEnv = process.env.NODE_ENV;
      (process.env as any).NODE_ENV = "production";

      const request = new NextRequest("https://app.staging.example.com", {
        headers: {
          host: "app.staging.example.com",
        },
      });

      const result = getCookieDomain(request);

      expect(result).toBe(".example.com");

      (process.env as any).NODE_ENV = originalEnv;
    });

    it("should return undefined when host header is missing", () => {
      const originalEnv = process.env.NODE_ENV;
      (process.env as any).NODE_ENV = "production";

      const request = new NextRequest("https://example.com", {
        headers: {},
      });

      const result = getCookieDomain(request);

      expect(result).toBeUndefined();

      (process.env as any).NODE_ENV = originalEnv;
    });

    it("should handle single-level domain", () => {
      const originalEnv = process.env.NODE_ENV;
      (process.env as any).NODE_ENV = "production";

      const request = new NextRequest("https://localhost", {
        headers: {
          host: "localhost",
        },
      });

      const result = getCookieDomain(request);

      // Should still return undefined for localhost
      expect(result).toBeUndefined();

      (process.env as any).NODE_ENV = originalEnv;
    });

    it("should handle domain with two parts", () => {
      const originalEnv = process.env.NODE_ENV;
      (process.env as any).NODE_ENV = "production";

      const request = new NextRequest("https://example.co.uk", {
        headers: {
          host: "example.co.uk",
        },
      });

      const result = getCookieDomain(request);

      expect(result).toBe(".example.co.uk");

      (process.env as any).NODE_ENV = originalEnv;
    });
  });

  describe("isProduction", () => {
    it("should return true when NODE_ENV is production", () => {
      const originalEnv = process.env.NODE_ENV;
      (process.env as any).NODE_ENV = "production";

      const result = isProduction();

      expect(result).toBe(true);

      (process.env as any).NODE_ENV = originalEnv;
    });

    it("should return false when NODE_ENV is development", () => {
      const originalEnv = process.env.NODE_ENV;
      (process.env as any).NODE_ENV = "development";

      const result = isProduction();

      expect(result).toBe(false);

      (process.env as any).NODE_ENV = originalEnv;
    });

    it("should return false when NODE_ENV is test", () => {
      const originalEnv = process.env.NODE_ENV;
      (process.env as any).NODE_ENV = "test";

      const result = isProduction();

      expect(result).toBe(false);

      (process.env as any).NODE_ENV = originalEnv;
    });

    it("should return false when NODE_ENV is undefined", () => {
      const originalEnv = process.env.NODE_ENV;
      delete (process.env as any).NODE_ENV;

      const result = isProduction();

      expect(result).toBe(false);

      (process.env as any).NODE_ENV = originalEnv;
    });
  });
});

