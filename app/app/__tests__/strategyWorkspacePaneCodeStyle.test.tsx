import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom";
import { StrategyWorkspacePane } from "../components/chat/StrategyWorkspacePane";
import { Chat, ChatMessage, GenerationStatus } from "../types/chat";

// Mock framer-motion
jest.mock("framer-motion", () => ({
  motion: new Proxy(
    {},
    {
      get: (_target, prop: string) => {
        return ({ children, ...props }: any) => {
          const Tag = prop as any;
          return <Tag {...props}>{children}</Tag>;
        };
      },
    }
  ),
  AnimatePresence: ({ children }: any) => <>{children}</>,
}));

// Mock icons
jest.mock("react-icons/fi", () => ({
  FiCopy: () => <span data-testid="fi-copy" />,
  FiCheck: () => <span data-testid="fi-check" />,
  FiX: () => <span data-testid="fi-x" />,
  FiExternalLink: () => <span data-testid="fi-ext" />,
  FiClock: () => <span data-testid="fi-clock" />,
  FiAlertTriangle: () => <span data-testid="fi-alert" />,
  FiCode: () => <span data-testid="fi-code" />,
  FiBarChart2: () => <span data-testid="fi-barchart" />,
  FiColumns: () => <span data-testid="fi-columns" />,
  FiMaximize2: () => <span data-testid="fi-max" />,
  FiArrowLeft: () => <span data-testid="fi-arrow-left" />,
}));

describe("StrategyWorkspacePane Desktop Code Box Styling & Colors", () => {
  const defaultGenStatus: GenerationStatus = {
    stage: "idle",
    phase: "success",
    progress: 100,
    message: "Ready",
    isCompiling: false,
    isRegenerating: false,
  };

  const samplePineCode = `//@version=6
strategy("Trend Breakout", overlay=true)
emaVal = ta.ema(close, 20)
plot(emaVal, color=color.blue)`;

  const mockMessage: ChatMessage = {
    query: "Create a trend breakout strategy",
    code: samplePineCode,
    type: "code",
    compiled: true,
    timestamp: String(Date.now()),
    overview: {
      total_pnl: "+15.2%",
      win_rate: "54%",
      total_trades: "28",
      profit_factor: "1.7",
      max_drawdown_value: "$200",
      max_drawdown_pct: "3.2%",
    },
  };

  const mockChat: Chat = {
    id: "chat-desktop-1",
    threadId: "thread-desktop-1",
    title: "Trend Breakout",
    dateGroup: "Today",
    createdAt: new Date().toISOString(),
    messages: [mockMessage],
  };

  it("renders desktop code panel with mobile-identical format, colors and badges", () => {
    render(
      <StrategyWorkspacePane
        activeChat={mockChat}
        selectedMessage={mockMessage}
        selectedVersionNumber={1}
        assistantLoading={false}
        generationStatus={defaultGenStatus}
        showCodeView={true}
        setShowCodeView={jest.fn()}
        realisticCosts={false}
        setRealisticCosts={jest.fn()}
        showCopyGuide={false}
        setShowCopyGuide={jest.fn()}
        onCopyCode={jest.fn()}
        codeCopied={false}
        setZoomedImage={jest.fn()}
        hasBacktest={true}
      />
    );

    // Pine Script badge in header
    expect(screen.getByText("Pine Script")).toBeInTheDocument();

    // Compiled banner matching mobile
    expect(screen.getByText("Compiled & Ready to Use")).toBeInTheDocument();

    // Code tokens rendered with syntax highlighter colors
    const strategyString = screen.getByText('"Trend Breakout"');
    expect(strategyString.style.color).toBe("rgb(56, 142, 60)");

    const numberToken = screen.getByText("20");
    expect(numberToken.style.color).toBe("rgb(245, 127, 23)"); // #f57f17

    const colorConstant = screen.getByText("color.blue");
    expect(colorConstant.style.color).toBe("rgb(33, 150, 243)"); // #2196F3

    const closeIdentifier = screen.getByText("close");
    expect(closeIdentifier.style.color).toBe("rgb(207, 106, 109)"); // #cf6a6d

    // Line number element styling
    const line1 = screen.getByText("1");
    expect(line1).toHaveClass("w-11", "text-right", "border-r", "border-gray-500/25", "text-[#6B7280]");

    // Verify background is sidebar black (#111419)
    const codePanel = screen.getByText("trend_breakout.pine").closest(".bg-\\[\\#111419\\]");
    expect(codePanel).toBeInTheDocument();

    // Verify that code lines do NOT have dashed/dotted underline
    const codeSpans = document.querySelectorAll(".whitespace-pre");
    codeSpans.forEach((span) => {
      expect(span.className).not.toContain("underline");
    });
  });

  it("renders live streaming code box with sidebar black background and token colors", () => {
    const streamingGenStatus: GenerationStatus = {
      stage: "generating",
      phase: "generating",
      progress: 60,
      message: "Writing code",
      isCompiling: false,
      isRegenerating: false,
    };

    render(
      <StrategyWorkspacePane
        activeChat={mockChat}
        selectedMessage={{
          ...mockMessage,
          isStreaming: true,
        }}
        selectedVersionNumber={1}
        assistantLoading={true}
        generationStatus={streamingGenStatus}
        showCodeView={true}
        setShowCodeView={jest.fn()}
        realisticCosts={false}
        setRealisticCosts={jest.fn()}
        showCopyGuide={false}
        setShowCopyGuide={jest.fn()}
        onCopyCode={jest.fn()}
        codeCopied={false}
        setZoomedImage={jest.fn()}
        hasBacktest={false}
      />
    );

    // Verify live editor box has sidebar black background (#111419)
    const liveBox = document.querySelector(".bg-\\[\\#111419\\].border-\\[\\#1f242d\\]");
    expect(liveBox).toBeInTheDocument();

    // Check that live editor tokens are highlighted with the same colors
    const stringToken = screen.getByText('"Trend Breakout"');
    expect(stringToken.style.color).toBe("rgb(56, 142, 60)");
  });

  it("calls setZoomedImage when clicking the trading chart image or Enlarge button", () => {
    const setZoomedImage = jest.fn();
    const messageWithChartImage: ChatMessage = {
      ...mockMessage,
      image_url: "https://example.com/trading-chart.png",
    };

    const { rerender } = render(
      <StrategyWorkspacePane
        activeChat={mockChat}
        selectedMessage={messageWithChartImage}
        selectedVersionNumber={1}
        assistantLoading={false}
        generationStatus={defaultGenStatus}
        showCodeView={false}
        setShowCodeView={jest.fn()}
        realisticCosts={false}
        setRealisticCosts={jest.fn()}
        showCopyGuide={false}
        setShowCopyGuide={jest.fn()}
        onCopyCode={jest.fn()}
        codeCopied={false}
        setZoomedImage={setZoomedImage}
        hasBacktest={true}
      />
    );

    // Click on the trading chart image
    const chartImg = screen.getByAltText("Trades on chart");
    expect(chartImg).toBeInTheDocument();
    fireEvent.click(chartImg);
    expect(setZoomedImage).toHaveBeenCalledWith("https://example.com/trading-chart.png");

    // Click on the Enlarge button
    const enlargeBtn = screen.getByText("Enlarge");
    expect(enlargeBtn).toBeInTheDocument();
    fireEvent.click(enlargeBtn);
    expect(setZoomedImage).toHaveBeenCalledWith("https://example.com/trading-chart.png");
  });

  it("renders the Optimize button in the action row and triggers onOpenOptimizer when clicked", () => {
    const onOpenOptimizer = jest.fn();
    render(
      <StrategyWorkspacePane
        activeChat={mockChat}
        selectedMessage={mockMessage}
        selectedVersionNumber={1}
        assistantLoading={false}
        generationStatus={defaultGenStatus}
        showCodeView={false}
        setShowCodeView={jest.fn()}
        realisticCosts={false}
        setRealisticCosts={jest.fn()}
        showCopyGuide={false}
        setShowCopyGuide={jest.fn()}
        onCopyCode={jest.fn()}
        codeCopied={false}
        setZoomedImage={jest.fn()}
        hasBacktest={true}
        onOpenOptimizer={onOpenOptimizer}
      />
    );

    const optimizeBtn = screen.getByRole("button", { name: /Optimize/i });
    expect(optimizeBtn).toBeInTheDocument();
    fireEvent.click(optimizeBtn);
    expect(onOpenOptimizer).toHaveBeenCalledTimes(1);
  });
});
