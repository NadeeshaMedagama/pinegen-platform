import {
  formatAbsoluteUrl,
  formatHreflangAbsoluteUrl,
  normalizeOrigin,
  normalizePath,
  trailingSlashRedirectTarget,
} from "@/lib/urls/normalize";

const ORIGIN = "https://www.pinegen.ai";

describe("url normalize", () => {
  describe("normalizePath", () => {
    it("keeps root as /", () => {
      expect(normalizePath("/")).toBe("/");
      expect(normalizePath("")).toBe("/");
    });

    it("strips trailing slashes from non-root paths", () => {
      expect(normalizePath("/pricing/")).toBe("/pricing");
      expect(normalizePath("/uk/")).toBe("/uk");
      expect(normalizePath("pricing")).toBe("/pricing");
    });

    it("adds leading slash when missing", () => {
      expect(normalizePath("uk/pricing")).toBe("/uk/pricing");
    });
  });

  describe("formatAbsoluteUrl", () => {
    it("uses trailing slash only for site root", () => {
      expect(formatAbsoluteUrl("/", ORIGIN)).toBe("https://www.pinegen.ai/");
      expect(formatAbsoluteUrl("/pricing", ORIGIN)).toBe(
        "https://www.pinegen.ai/pricing",
      );
      expect(formatAbsoluteUrl("/uk", ORIGIN)).toBe(
        "https://www.pinegen.ai/uk",
      );
      expect(formatAbsoluteUrl("/uk/pricing", ORIGIN)).toBe(
        "https://www.pinegen.ai/uk/pricing",
      );
    });

    it("strips trailing slashes from origin", () => {
      expect(formatAbsoluteUrl("/pricing", `${ORIGIN}/`)).toBe(
        "https://www.pinegen.ai/pricing",
      );
    });
  });

  describe("formatHreflangAbsoluteUrl", () => {
    it("does not add trailing slash for sub-pages on any hreflang", () => {
      expect(formatHreflangAbsoluteUrl("/frequently-asked-questions", ORIGIN, "x-default")).toBe(
        "https://www.pinegen.ai/frequently-asked-questions",
      );
      expect(formatHreflangAbsoluteUrl("/frequently-asked-questions", ORIGIN, "en")).toBe(
        "https://www.pinegen.ai/frequently-asked-questions",
      );
      expect(formatHreflangAbsoluteUrl("/uk/frequently-asked-questions", ORIGIN, "en-GB")).toBe(
        "https://www.pinegen.ai/uk/frequently-asked-questions",
      );
    });

    it("leaves non-English hreflang URLs on canonical format", () => {
      expect(formatHreflangAbsoluteUrl("/frequently-asked-questions", ORIGIN, "ar")).toBe(
        "https://www.pinegen.ai/frequently-asked-questions",
      );
      expect(formatHreflangAbsoluteUrl("/", ORIGIN, "x-default")).toBe(
        "https://www.pinegen.ai/",
      );
      expect(formatHreflangAbsoluteUrl("/", ORIGIN, "en")).toBe(
        "https://www.pinegen.ai/",
      );
    });
  });

  describe("trailingSlashRedirectTarget", () => {
    it("returns canonical path for trailing-slash variants", () => {
      expect(trailingSlashRedirectTarget("/pricing/")).toBe("/pricing");
      expect(trailingSlashRedirectTarget("/uk/")).toBe("/uk");
    });

    it("does not redirect root or canonical paths", () => {
      expect(trailingSlashRedirectTarget("/")).toBeNull();
      expect(trailingSlashRedirectTarget("/pricing")).toBeNull();
    });
  });

  describe("normalizeOrigin", () => {
    it("removes trailing slashes", () => {
      expect(normalizeOrigin("https://www.pinegen.ai/")).toBe(
        "https://www.pinegen.ai",
      );
    });
  });
});
