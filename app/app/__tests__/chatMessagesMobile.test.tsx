import React from "react";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { ChatMessages } from "../components/chat/ChatMessages";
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
}));
jest.mock("react-icons/lu", () => ({
  LuPencil: () => <span data-testid="lu-pencil" />,
}));
jest.mock("react-icons/bi", () => ({
  BiCopy: () => <span data-testid="bi-copy" />,
}));
jest.mock("react-icons/ri", () => ({
  RiLoopLeftLine: () => <span data-testid="ri-loop" />,
}));
jest.mock("lucide-react", () => ({
  Ban: () => <span data-testid="ban-icon" />,
  Info: () => <span data-testid="info-icon" />,
  ChevronDown: () => <span data-testid="chevron-down" />,
  ThumbsUp: () => <span data-testid="thumbs-up" />,
  ThumbsDown: () => <span data-testid="thumbs-down" />,
}));

describe("Chat mobile previous design layout tests", () => {
  const defaultGenStatus: GenerationStatus = {
    stage: "idle",
    phase: "success",
    progress: 100,
    message: "Ready",
    isCompiling: false,
    isRegenerating: false,
  };

  it("renders embedded code block and compiled status banner on mobile when code is present", () => {
    const mockMessage: ChatMessage = {
      query: "Create a breakout strategy",
      code: '//@version=6\nstrategy("Breakout Strategy")\nplot(close)',
      type: "code",
      compiled: true,
      timestamp: String(Date.now()),
      overview: {
        total_pnl: "+24.5%",
        win_rate: "58%",
        max_drawdown_pct: "4.1%",
        total_trades: "35",
        max_drawdown_value: "-$410",
        profit_factor: "1.9",
      },
      image_url: "https://example.com/chart.png",
    };

    const mockChat: Chat = {
      id: "mobile-thread-1",
      threadId: "mobile-thread-1",
      dateGroup: "Today",
      title: "Breakout Strategy",
      messages: [mockMessage],
      createdAt: new Date().toISOString(),
    };

    render(
      <ChatMessages
        activeChat={mockChat}
        assistantLoading={false}
        newlySubmittedMessageIndex={null}
        lastFailedInput={null}
        lastFailedThreadId={null}
        isServerBusy={false}
        showServerBusyAlert={false}
        showServerAvailableAlert={false}
        generationError={null}
        packageType="pro"
        setShowPricingModal={jest.fn()}
        sendMessageToAssistant={jest.fn()}
        handleSubmit={jest.fn()}
        setGenerationError={jest.fn()}
        setShowServerBusyAlert={jest.fn()}
        generationStatus={defaultGenStatus}
        copiedIndex={null}
        setCopiedIndex={jest.fn()}
        codeResetKey={0}
        userScrolled={false}
        loadedImages={new Set()}
        setLoadedImages={jest.fn()}
        setSendButtonState={jest.fn()}
        setZoomedImage={jest.fn()}
        messagesEndRef={{ current: null }}
        isMobile={true}
      />
    );

    // On mobile, user prompt bubble should be rendered
    expect(screen.getByText("Create a breakout strategy")).toBeInTheDocument();

    // On mobile, Pine Script code badge and code should be visible inline
    expect(screen.getByText("Pine Script")).toBeInTheDocument();
    expect(screen.getByText(/Breakout Strategy/)).toBeInTheDocument();

    // Compiled & Ready to Use banner
    expect(screen.getByText("Compiled & Ready to Use")).toBeInTheDocument();

    // Backtest Summary should be rendered
    expect(screen.getByText("Backtest Summary")).toBeInTheDocument();
    expect(screen.getByText("+24.5%")).toBeInTheDocument();
    expect(screen.getByText("58%")).toBeInTheDocument();

    // TradingView chart preview image should be rendered
    const chartImg = screen.getByAltText("TradingView Chart");
    expect(chartImg).toBeInTheDocument();
    expect(chartImg).toHaveAttribute("src", "https://example.com/chart.png");
  });

  it("renders compilation error card on mobile when generation fails", () => {
    const mockFailedMessage: ChatMessage = {
      query: "Complex strategy prompt",
      code: "Compilation failed: line 10 syntax error",
      type: "generate",
      compileError: true,
      compiled: false,
      timestamp: String(Date.now()),
    };

    const mockChat: Chat = {
      id: "mobile-thread-fail",
      threadId: "mobile-thread-fail",
      dateGroup: "Today",
      title: "Failed Strategy",
      messages: [mockFailedMessage],
      createdAt: new Date().toISOString(),
    };

    render(
      <ChatMessages
        activeChat={mockChat}
        assistantLoading={false}
        newlySubmittedMessageIndex={null}
        lastFailedInput={null}
        lastFailedThreadId={null}
        isServerBusy={false}
        showServerBusyAlert={false}
        showServerAvailableAlert={false}
        generationError={null}
        packageType="pro"
        setShowPricingModal={jest.fn()}
        sendMessageToAssistant={jest.fn()}
        handleSubmit={jest.fn()}
        setGenerationError={jest.fn()}
        setShowServerBusyAlert={jest.fn()}
        generationStatus={defaultGenStatus}
        copiedIndex={null}
        setCopiedIndex={jest.fn()}
        codeResetKey={0}
        userScrolled={false}
        loadedImages={new Set()}
        setLoadedImages={jest.fn()}
        setSendButtonState={jest.fn()}
        setZoomedImage={jest.fn()}
        messagesEndRef={{ current: null }}
        isMobile={true}
      />
    );

    expect(screen.getByText("Code Generation Failed")).toBeInTheDocument();
    expect(screen.getByText("Simplify prompt")).toBeInTheDocument();
    expect(screen.getByText("Try again")).toBeInTheDocument();
  });
});
