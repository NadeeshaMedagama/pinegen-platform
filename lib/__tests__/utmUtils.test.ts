import {
  extractUTMParams,
  getCurrentUTMParams,
  convertUTMParamsToDBFormat,
  hasUTMParams,
  saveUTMToStorage,
  getUTMFromStorage,
  clearUTMFromStorage,
} from "../utmUtils";

describe("utmUtils", () => {
  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();
  });

  describe("extractUTMParams", () => {
    it("extracts all UTM parameters from URL", () => {
      const url =
        "https://example.com?utm_source=google&utm_medium=cpc&utm_campaign=test&utm_term=keyword&utm_content=ad1";
      const result = extractUTMParams(url);

      expect(result).toEqual({
        utm_source: "google",
        utm_medium: "cpc",
        utm_campaign: "test",
        utm_term: "keyword",
        utm_content: "ad1",
      });
    });

    it("extracts partial UTM parameters", () => {
      const url = "https://example.com?utm_source=google&utm_medium=cpc";
      const result = extractUTMParams(url);

      expect(result).toEqual({
        utm_source: "google",
        utm_medium: "cpc",
        utm_campaign: undefined,
        utm_term: undefined,
        utm_content: undefined,
      });
    });

    it("returns empty object for URL without UTM parameters", () => {
      const url = "https://example.com";
      const result = extractUTMParams(url);

      expect(result).toEqual({
        utm_source: undefined,
        utm_medium: undefined,
        utm_campaign: undefined,
        utm_term: undefined,
        utm_content: undefined,
      });
    });

    it("handles invalid URL gracefully", () => {
      const url = "not-a-valid-url";
      const result = extractUTMParams(url);

      expect(result).toEqual({});
    });

    it("handles URL with other query parameters", () => {
      const url =
        "https://example.com?page=1&utm_source=google&sort=desc&utm_medium=cpc";
      const result = extractUTMParams(url);

      expect(result).toEqual({
        utm_source: "google",
        utm_medium: "cpc",
        utm_campaign: undefined,
        utm_term: undefined,
        utm_content: undefined,
      });
    });
  });

  describe("getCurrentUTMParams", () => {
    it("extracts UTM parameters from current window location", () => {
      // Pass the URL directly — avoids jsdom window.location proxy limitations
      const result = getCurrentUTMParams(
        "http://localhost:3000?utm_source=facebook&utm_medium=social"
      );

      expect(result.utm_source).toBe("facebook");
      expect(result.utm_medium).toBe("social");
    });

    it("returns empty object when window is undefined", () => {
      const originalWindow = global.window;
      // @ts-ignore
      delete global.window;

      const result = getCurrentUTMParams();
      expect(result).toEqual({});

      global.window = originalWindow;
    });
  });

  describe("convertUTMParamsToDBFormat", () => {
    it("converts UTM params to database format", () => {
      const utmParams = {
        utm_source: "google",
        utm_medium: "cpc",
        utm_campaign: "test",
        utm_term: "keyword",
        utm_content: "ad1",
      };

      const result = convertUTMParamsToDBFormat(utmParams);

      expect(result).toEqual({
        utmSource: "google",
        utmMedium: "cpc",
        utmCampaign: "test",
        utmTerm: "keyword",
        utmContent: "ad1",
      });
    });

    it("handles partial UTM parameters", () => {
      const utmParams = {
        utm_source: "google",
        utm_medium: "cpc",
      };

      const result = convertUTMParamsToDBFormat(utmParams);

      expect(result).toEqual({
        utmSource: "google",
        utmMedium: "cpc",
        utmCampaign: undefined,
        utmTerm: undefined,
        utmContent: undefined,
      });
    });

    it("handles empty UTM parameters", () => {
      const result = convertUTMParamsToDBFormat({});

      expect(result).toEqual({
        utmSource: undefined,
        utmMedium: undefined,
        utmCampaign: undefined,
        utmTerm: undefined,
        utmContent: undefined,
      });
    });
  });

  describe("hasUTMParams", () => {
    it("returns true when UTM parameters exist", () => {
      // Pass search string directly — avoids jsdom window.location proxy limitations
      expect(hasUTMParams("?utm_source=google&utm_medium=cpc")).toBe(true);
    });

    it("returns false when no UTM parameters exist", () => {
      expect(hasUTMParams("")).toBe(false);
    });

    it("returns false when window is undefined", () => {
      const originalWindow = global.window;
      // @ts-ignore
      delete global.window;

      expect(hasUTMParams()).toBe(false);

      global.window = originalWindow;
    });
  });

  describe("saveUTMToStorage and getUTMFromStorage", () => {
    it("saves and retrieves UTM parameters from localStorage", () => {
      const utmParams = {
        utm_source: "google",
        utm_medium: "cpc",
        utm_campaign: "test",
      };

      saveUTMToStorage(utmParams);
      const retrieved = getUTMFromStorage();

      expect(retrieved).toEqual(utmParams);
    });

    it("does not save empty UTM parameters", () => {
      saveUTMToStorage({});
      const retrieved = getUTMFromStorage();

      expect(retrieved).toEqual({});
    });

    it("handles localStorage errors gracefully", () => {
      // Mock localStorage to throw error
      const originalSetItem = localStorage.setItem;
      localStorage.setItem = jest.fn(() => {
        throw new Error("Storage quota exceeded");
      });

      expect(() => {
        saveUTMToStorage({ utm_source: "google" });
      }).not.toThrow();

      localStorage.setItem = originalSetItem;
    });

    it("handles corrupted localStorage data", () => {
      localStorage.setItem("utmParams", "invalid-json");
      const result = getUTMFromStorage();

      expect(result).toEqual({});
    });
  });

  describe("clearUTMFromStorage", () => {
    it("removes UTM parameters from localStorage", () => {
      saveUTMToStorage({ utm_source: "google" });
      expect(getUTMFromStorage()).not.toEqual({});

      clearUTMFromStorage();
      expect(getUTMFromStorage()).toEqual({});
    });

    it("handles localStorage errors gracefully", () => {
      const originalRemoveItem = localStorage.removeItem;
      localStorage.removeItem = jest.fn(() => {
        throw new Error("Storage error");
      });

      expect(() => {
        clearUTMFromStorage();
      }).not.toThrow();

      localStorage.removeItem = originalRemoveItem;
    });
  });
});
