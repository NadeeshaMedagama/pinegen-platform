import { getAppUrl, getStrapiUrl, getAppUrlAsync, getStrapiUrlAsync } from "../configClient";

const originalEnv = (window as any).env;

describe("configClient", () => {
  beforeEach(() => {
    (window as any).env = {
      BACKEND_URL: "https://backend.example.com",
      APP_URL: "https://app.example.com",
      STRAPI_URL: "https://cms.example.com",
      STRIPE_PUBLISHABLE_KEY: "pk_test_xxx",
      GOOGLE_CLIENT_ID: "client-id",
      MAIN_DOMAIN: "https://www.example.com",
      SUPPORT_CHAT_URL: "https://support.example.com/",
    };
  });

  afterEach(() => {
    (window as any).env = originalEnv;
  });

  describe("getAppUrl", () => {
    it("should return APP_URL from window.env (config.js)", () => {
      const result = getAppUrl();
      expect(result).toBe("https://app.example.com");
    });

    it("should return default fallback when window.env.APP_URL is empty", async () => {
      (window as any).env = { ...(window as any).env, APP_URL: "" };
      const result = getAppUrl();
      expect(result).toBe("https://www.pinegen.ai");
    });
  });

  describe("getStrapiUrl", () => {
    it("should return STRAPI_URL from window.env (config.js)", () => {
      const result = getStrapiUrl();
      expect(result).toBe("https://cms.example.com");
    });

    it("should return empty string when window.env.STRAPI_URL is missing", () => {
      (window as any).env = { ...(window as any).env, STRAPI_URL: "" };
      const result = getStrapiUrl();
      expect(result).toBe("");
    });
  });

  describe("getAppUrlAsync", () => {
    it("should resolve to APP_URL from config.js", async () => {
      const result = await getAppUrlAsync();
      expect(result).toBe("https://app.example.com");
    });
  });

  describe("getStrapiUrlAsync", () => {
    it("should resolve to STRAPI_URL from config.js", async () => {
      const result = await getStrapiUrlAsync();
      expect(result).toBe("https://cms.example.com");
    });
  });
});
