import path from "path";

const configJsContent = `
window.env = {
    BACKEND_URL: "https://backend.example.com",
    APP_URL: "https://app.example.com",
    STRAPI_URL: "https://cms.example.com",
    STRIPE_PUBLISHABLE_KEY: "pk_test_xxx",
    GOOGLE_CLIENT_ID: "client-id",
    MAIN_DOMAIN: "https://www.example.com",
    SUPPORT_CHAT_URL: "https://support.example.com/"
}`;

const CONFIG_PATH = "/mock/path/public/js/config.js";

jest.mock("fs", () => {
  const content = `
window.env = {
    BACKEND_URL: "https://backend.example.com",
    APP_URL: "https://app.example.com",
    STRAPI_URL: "https://cms.example.com",
    STRIPE_PUBLISHABLE_KEY: "pk_test_xxx",
    GOOGLE_CLIENT_ID: "client-id",
    MAIN_DOMAIN: "https://www.example.com",
    SUPPORT_CHAT_URL: "https://support.example.com/"
}`;
  return {
    existsSync: jest.fn((p: string) => p === "/mock/path/public/js/config.js"),
    readFileSync: jest.fn((p: string) => {
      if (p === "/mock/path/public/js/config.js") return content;
      throw new Error("Unexpected path");
    }),
  };
});

jest.spyOn(process, "cwd").mockReturnValue("/mock/path");

import { getAppUrl, getStrapiUrl, clearConfigCache } from "../configServer";
import fs from "fs";

const mockedFs = fs as jest.Mocked<typeof fs>;
const configPath = path.join("/mock/path", "public", "js", "config.js");

describe("configServer", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (mockedFs.existsSync as jest.Mock).mockReturnValue(true);
    (mockedFs.readFileSync as jest.Mock).mockReturnValue(configJsContent);
    clearConfigCache();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe("getAppUrl", () => {
    it("should return APP_URL from public/js/config.js", () => {
      const result = getAppUrl();
      expect(result).toBe("https://app.example.com");
      expect(mockedFs.readFileSync).toHaveBeenCalledWith(configPath, "utf-8");
    });
  });

  describe("getStrapiUrl", () => {
    it("should return STRAPI_URL from public/js/config.js", () => {
      const result = getStrapiUrl();
      expect(result).toBe("https://cms.example.com");
    });
  });

  describe("caching", () => {
    it("should read config file once and cache", () => {
      getAppUrl();
      getStrapiUrl();
      expect(mockedFs.readFileSync).toHaveBeenCalledTimes(1);
    });

    it("should re-read after clearConfigCache", () => {
      getAppUrl();
      clearConfigCache();
      getStrapiUrl();
      expect(mockedFs.readFileSync).toHaveBeenCalledTimes(2);
    });
  });

  describe("missing config file", () => {
    it("should return empty string when config.js does not exist", () => {
      (mockedFs.existsSync as jest.Mock).mockReturnValue(false);
      clearConfigCache();
      const { getServerConfigFromFile } = require("../serverConfigFromFile");
      const env = getServerConfigFromFile();
      expect(env.APP_URL).toBe("");
      expect(env.STRAPI_URL).toBe("");
    });
  });
});
