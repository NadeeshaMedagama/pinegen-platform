import {
  shareToSocial,
  isWebShareSupported,
  getBestShareMethod,
  smartShare,
} from "../shareUtils";

describe("shareUtils", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Mock window.open
    window.open = jest.fn();
  });

  describe("shareToSocial", () => {
    it("shares to email", () => {
      const result = shareToSocial("email", {
        url: "https://example.com",
        title: "Test Title",
        text: "Test Text",
      });

      expect(result.success).toBe(true);
      expect(window.open).toHaveBeenCalledWith(
        expect.stringContaining("mailto:"),
        "_blank"
      );
    });

    it("shares to Facebook", () => {
      const result = shareToSocial("facebook", {
        url: "https://example.com",
        title: "Test Title",
        text: "Test Text",
      });

      expect(result.success).toBe(true);
      expect(window.open).toHaveBeenCalledWith(
        expect.stringContaining("facebook.com/sharer"),
        "_blank",
        "width=600,height=400"
      );
    });

    it("shares to WhatsApp", () => {
      const result = shareToSocial("whatsapp", {
        url: "https://example.com",
        title: "Test Title",
        text: "Test Text",
      });

      expect(result.success).toBe(true);
      expect(window.open).toHaveBeenCalledWith(
        expect.stringContaining("wa.me"),
        "_blank",
        "width=600,height=400"
      );
    });

    it("shares to Telegram", () => {
      const result = shareToSocial("telegram", {
        url: "https://example.com",
        title: "Test Title",
        text: "Test Text",
      });

      expect(result.success).toBe(true);
      expect(window.open).toHaveBeenCalledWith(
        expect.stringContaining("t.me/share"),
        "_blank",
        "width=600,height=400"
      );
    });

    it("adds UTM parameters when provided", () => {
      shareToSocial("facebook", {
        url: "https://example.com",
        title: "Test Title",
        text: "Test Text",
        utm: {
          source: "test",
          medium: "social",
          campaign: "promo",
        },
      });

      const callArgs = (window.open as jest.Mock).mock.calls[0][0];
      // URL is encoded, so decode it or check for encoded version
      const decodedUrl = decodeURIComponent(callArgs);
      expect(decodedUrl).toContain("utm_source=test");
      expect(decodedUrl).toContain("utm_medium=social");
      expect(decodedUrl).toContain("utm_campaign=promo");
    });

    it("returns error for unsupported platform", () => {
      const result = shareToSocial("unsupported", {
        url: "https://example.com",
        title: "Test Title",
        text: "Test Text",
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("Unsupported platform");
    });

    it("handles errors gracefully", () => {
      window.open = jest.fn(() => {
        throw new Error("Popup blocked");
      });

      const result = shareToSocial("facebook", {
        url: "https://example.com",
        title: "Test Title",
        text: "Test Text",
      });

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe("isWebShareSupported", () => {
    it("returns true when Web Share API is supported", () => {
      Object.assign(navigator, {
        share: jest.fn(),
        canShare: jest.fn(),
      });

      expect(isWebShareSupported()).toBe(true);
    });

    it("returns false when Web Share API is not supported", () => {
      Object.assign(navigator, {
        share: undefined,
      });

      expect(isWebShareSupported()).toBe(false);
    });

    it("returns false when canShare is not available", () => {
      Object.assign(navigator, {
        share: jest.fn(),
        canShare: undefined,
      });

      expect(isWebShareSupported()).toBe(false);
    });
  });

  describe("getBestShareMethod", () => {
    it("returns 'web' when Web Share API is supported", () => {
      Object.assign(navigator, {
        share: jest.fn(),
        canShare: jest.fn(),
      });

      expect(getBestShareMethod()).toBe("web");
    });

    it("returns 'social' when Web Share API is not supported", () => {
      Object.assign(navigator, {
        share: undefined,
      });

      expect(getBestShareMethod()).toBe("social");
    });
  });

  describe("smartShare", () => {
    it("uses Web Share API when available", () => {
      const mockShare = jest.fn().mockResolvedValue(undefined);
      Object.assign(navigator, {
        share: mockShare,
        canShare: jest.fn(),
      });

      smartShare({
        url: "https://example.com",
        title: "Test Title",
        text: "Test Text",
      });

      expect(mockShare).toHaveBeenCalledWith({
        title: "Test Title",
        text: "Test Text",
        url: "https://example.com",
      });
    });

    it("falls back to social sharing when Web Share API is not available", () => {
      Object.assign(navigator, {
        share: undefined,
      });

      smartShare({
        url: "https://example.com",
        title: "Test Title",
        text: "Test Text",
      });

      expect(window.open).toHaveBeenCalledWith(
        expect.stringContaining("twitter.com"),
        "_blank",
        "width=600,height=400"
      );
    });
  });
});

