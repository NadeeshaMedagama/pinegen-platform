import React from "react";
import { render, screen } from "@testing-library/react";
import {
  formatRelativeTime,
  extractPnlPercentage,
} from "../utils/strategySubtitle";
import { StrategyDrawer, StrategySubtitleInfo } from "../components/StrategyDrawer";

// Mock react-icons & lucide
jest.mock("react-icons/fi", () => ({
  FiSearch: () => <span data-testid="fi-search" />,
  FiPlus: () => <span data-testid="fi-plus" />,
  FiMoreHorizontal: () => <span data-testid="fi-more" />,
  FiEdit2: () => <span data-testid="fi-edit" />,
  FiTrash2: () => <span data-testid="fi-trash" />,
  FiX: () => <span data-testid="fi-x" />,
  FiSettings: () => <span data-testid="fi-settings" />,
  FiZap: () => <span data-testid="fi-zap" />,
  FiHelpCircle: () => <span data-testid="fi-help" />,
  FiLogOut: () => <span data-testid="fi-logout" />,
}));

jest.mock("lucide-react", () => ({
  Sparkle: () => <span data-testid="sparkle" />,
  PanelLeft: () => <span data-testid="panel-left" />,
}));

jest.mock("react-icons/rx", () => ({
  RxDiscordLogo: () => <span data-testid="discord-logo" />,
}));

describe("strategySubtitle utility", () => {
  describe("formatRelativeTime", () => {
    it("handles null, undefined, and empty string", () => {
      expect(formatRelativeTime(null)).toBe("");
      expect(formatRelativeTime(undefined)).toBe("");
      expect(formatRelativeTime("")).toBe("");
      expect(formatRelativeTime("invalid-date")).toBe("");
    });

    it("formats minutes, hours, days, weeks correctly", () => {
      const now = Date.now();
      expect(formatRelativeTime(new Date(now - 30 * 1000).toISOString())).toBe("1m");
      expect(formatRelativeTime(new Date(now - 15 * 60 * 1000).toISOString())).toBe("15m");
      expect(formatRelativeTime(new Date(now - 2 * 3600 * 1000).toISOString())).toBe("2h");
      expect(formatRelativeTime(new Date(now - 5 * 3600 * 1000).toISOString())).toBe("5h");
      expect(formatRelativeTime(new Date(now - 24 * 3600 * 1000).toISOString())).toBe("1d");
      expect(formatRelativeTime(new Date(now - 3 * 24 * 3600 * 1000).toISOString())).toBe("3d");
      expect(formatRelativeTime(new Date(now - 14 * 24 * 3600 * 1000).toISOString())).toBe("2w");
    });
  });

  describe("extractPnlPercentage", () => {
    it("parses parenthesized percentages correctly", () => {
      const pos = extractPnlPercentage("+$1,564 (+156.4%)");
      expect(pos.pnl).toBe("+156.4%");
      expect(pos.isPositive).toBe(true);

      const neg = extractPnlPercentage("-$566 (-56.6%)");
      expect(neg.pnl).toBe("-56.6%");
      expect(neg.isPositive).toBe(false);
    });

    it("parses standalone percentages correctly", () => {
      const pos = extractPnlPercentage("+37.6%");
      expect(pos.pnl).toBe("+37.6%");
      expect(pos.isPositive).toBe(true);

      const neg = extractPnlPercentage("-60.2%");
      expect(neg.pnl).toBe("-60.2%");
      expect(neg.isPositive).toBe(false);

      const unsignedPos = extractPnlPercentage("12.4%");
      expect(unsignedPos.pnl).toBe("+12.4%");
      expect(unsignedPos.isPositive).toBe(true);
    });

    it("returns null for non-pnl or zero values", () => {
      expect(extractPnlPercentage(null).pnl).toBeNull();
      expect(extractPnlPercentage("-").pnl).toBeNull();
      expect(extractPnlPercentage("0").pnl).toBeNull();
      expect(extractPnlPercentage("0%").pnl).toBeNull();
    });
  });
});

describe("StrategyDrawer Sidebar Card Content Layout", () => {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const mockChats = [
    {
      id: "chat-1",
      threadId: "t-1",
      title: "RSI 14 Crossover",
      createdAt: new Date(startOfToday + 60000).toISOString(),
    },
    {
      id: "chat-2",
      threadId: "t-2",
      title: "9/21 EMA crossover",
      createdAt: new Date(startOfToday + 120000).toISOString(),
    },
    {
      id: "chat-3",
      threadId: "t-3",
      title: "Complete Pine Script v6",
      createdAt: new Date(startOfToday - 3600000).toISOString(),
    },
  ];

  const subtitles: Record<string, StrategySubtitleInfo> = {
    "chat-1": {
      prefix: "v2 · AAPL 1D",
      version: "v2",
      detail: "AAPL 1D",
      pnl: "-56.6%",
      isPositive: false,
      timeStr: "2h",
    },
    "chat-2": {
      prefix: "v3 · BTCUSD 4H",
      version: "v3",
      detail: "BTCUSD 4H",
      pnl: "+156.4%",
      isPositive: true,
      timeStr: "5h",
    },
    "chat-3": {
      prefix: "v1 · Indicator",
      version: "v1",
      detail: "Indicator",
      pnl: null,
      isPositive: true,
      timeStr: "1d",
    },
  };

  const baseProps = {
    isOpen: true,
    chats: mockChats,
    activeChatId: "chat-1",
    handleSelectChat: jest.fn(),
    handleNewChat: jest.fn(),
    searchTerm: "",
    setSearchTerm: jest.fn(),
    searchInputRef: { current: null },
    renamingId: null,
    renameValue: "",
    setRenameValue: jest.fn(),
    setRenamingId: jest.fn(),
    handleRenameChat: jest.fn(),
    setDeleteTargetId: jest.fn(),
    setShowDeleteModal: jest.fn(),
    getStrategySubtitle: (chat: any) => subtitles[chat.id],
  };

  it("renders date category headers without extra Strategies header", () => {
    render(<StrategyDrawer {...baseProps} />);
    expect(screen.queryByText("Strategies")).not.toBeInTheDocument();
    expect(screen.getByText("Today")).toBeInTheDocument();
    expect(screen.getByText("Yesterday")).toBeInTheDocument();
  });

  it("renders single-line chat titles matching the new sidebar design", () => {
    render(<StrategyDrawer {...baseProps} />);

    // Titles
    expect(screen.getByText("RSI 14 Crossover")).toBeInTheDocument();
    expect(screen.getByText("9/21 EMA crossover")).toBeInTheDocument();
    expect(screen.getByText("Complete Pine Script v6")).toBeInTheDocument();
  });
});
