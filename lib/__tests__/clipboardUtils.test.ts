import {
  copyToClipboard,
  isClipboardSupported,
  isClipboardWriteSupported,
} from "../clipboardUtils";

describe("clipboardUtils", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("copyToClipboard", () => {
    it("copies text to clipboard using modern API", async () => {
      const mockWriteText = jest.fn().mockResolvedValue(undefined);
      Object.assign(navigator, {
        clipboard: {
          writeText: mockWriteText,
        },
      });
      Object.defineProperty(window, "isSecureContext", {
        value: true,
        writable: true,
      });

      const result = await copyToClipboard("test text");

      expect(result.success).toBe(true);
      expect(mockWriteText).toHaveBeenCalledWith("test text");
    });

    it("falls back to execCommand when clipboard API is not available", async () => {
      // Mock clipboard API as unavailable
      Object.assign(navigator, {
        clipboard: undefined,
      });

      // Mock document.execCommand
      const mockExecCommand = jest.fn().mockReturnValue(true);
      document.execCommand = mockExecCommand;

      // Mock document.createElement and related methods
      const mockTextArea = {
        value: "",
        style: {},
        focus: jest.fn(),
        select: jest.fn(),
      };
      const createElementSpy = jest
        .spyOn(document, "createElement")
        .mockReturnValue(mockTextArea as any);
      const appendChildSpy = jest
        .spyOn(document.body, "appendChild")
        .mockImplementation(() => mockTextArea as any);
      const removeChildSpy = jest
        .spyOn(document.body, "removeChild")
        .mockImplementation(() => mockTextArea as any);

      const result = await copyToClipboard("fallback text");

      expect(result.success).toBe(true);
      expect(mockExecCommand).toHaveBeenCalledWith("copy");
      expect(mockTextArea.value).toBe("fallback text");

      createElementSpy.mockRestore();
      appendChildSpy.mockRestore();
      removeChildSpy.mockRestore();
    });

    it("returns error when clipboard copy fails", async () => {
      const mockWriteText = jest
        .fn()
        .mockRejectedValue(new Error("Clipboard write failed"));
      Object.assign(navigator, {
        clipboard: {
          writeText: mockWriteText,
        },
      });
      Object.defineProperty(window, "isSecureContext", {
        value: true,
        writable: true,
      });

      const result = await copyToClipboard("test text");

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it("handles fallback copy failure", async () => {
      Object.assign(navigator, {
        clipboard: undefined,
      });

      const mockExecCommand = jest.fn().mockReturnValue(false);
      document.execCommand = mockExecCommand;

      const mockTextArea = {
        value: "",
        style: {},
        focus: jest.fn(),
        select: jest.fn(),
      };
      jest.spyOn(document, "createElement").mockReturnValue(mockTextArea as any);
      jest
        .spyOn(document.body, "appendChild")
        .mockImplementation(() => mockTextArea as any);
      jest
        .spyOn(document.body, "removeChild")
        .mockImplementation(() => mockTextArea as any);

      const result = await copyToClipboard("test text");

      expect(result.success).toBe(false);
      expect(result.error).toBe("Copy command failed");
    });
  });

  describe("isClipboardSupported", () => {
    it("returns true when clipboard API is available", () => {
      Object.assign(navigator, {
        clipboard: {
          writeText: jest.fn(),
        },
      });
      Object.defineProperty(window, "isSecureContext", {
        value: true,
        writable: true,
      });

      expect(isClipboardSupported()).toBe(true);
    });

    it("returns false when clipboard API is not available", () => {
      Object.assign(navigator, {
        clipboard: undefined,
      });

      expect(isClipboardSupported()).toBe(false);
    });

    it("returns false when not in secure context", () => {
      Object.assign(navigator, {
        clipboard: {
          writeText: jest.fn(),
        },
      });
      Object.defineProperty(window, "isSecureContext", {
        value: false,
        writable: true,
      });

      expect(isClipboardSupported()).toBe(false);
    });
  });

  describe("isClipboardWriteSupported", () => {
    it("returns true when writeText is available", () => {
      Object.assign(navigator, {
        clipboard: {
          writeText: jest.fn(),
        },
      });

      expect(isClipboardWriteSupported()).toBe(true);
    });

    it("returns false when clipboard is not available", () => {
      Object.assign(navigator, {
        clipboard: undefined,
      });

      expect(isClipboardWriteSupported()).toBe(false);
    });

    it("returns false when writeText is not available", () => {
      Object.assign(navigator, {
        clipboard: {},
      });

      expect(isClipboardWriteSupported()).toBe(false);
    });
  });
});

