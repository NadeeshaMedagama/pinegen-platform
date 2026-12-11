import React from "react";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { isExplanationRequest } from "../utils/promptTypes";
import { ChatMessages } from "../components/chat/ChatMessages";
import { StrategyWorkspacePane } from "../components/chat/StrategyWorkspacePane";
import { Chat, ChatMessage, GenerationStatus } from "../types/chat";

// Mock framer-motion to avoid animation issues in tests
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
  FiBarChart2: () => <span data-testid="fi-chart" />,
  FiColumns: () => <span data-testid="fi-cols" />,
  FiMaximize2: () => <span data-testid="fi-max" />,
  FiArrowLeft: () => <span data-testid="fi-arrow" />,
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
  Sparkles: () => <span data-testid="sparkles" />,
}));

describe("Explain Mode Tests", () => {
  describe("isExplanationRequest helper", () => {
    it("detects explanation queries correctly", () => {
      expect(isExplanationRequest("Explain the strategy rules and why it didn't trigger any trades.")).toBe(true);
      expect(isExplanationRequest("Explain this code:\nstrategy('Test')")).toBe(true);
      expect(isExplanationRequest("Explain this code: ta.rsi(close, 14)")).toBe(true);
      expect(isExplanationRequest("Can you explain how this indicator works?")).toBe(true);
      expect(isExplanationRequest("Please explain the rules")).toBe(true);
      expect(isExplanationRequest("explain what this script does")).toBe(true);
      expect(isExplanationRequest("explain")).toBe(true);
    });

    it("detects explain intent and phase", () => {
      expect(isExplanationRequest("anything", null, "EXPLAIN")).toBe(true);
      expect(isExplanationRequest("anything", "Explain")).toBe(true);
      expect(isExplanationRequest("anything", null, null, "explaining")).toBe(true);
    });

    it("returns false for code generation queries", () => {
      expect(isExplanationRequest("Create an EMA crossover strategy with 20 and 50 EMA")).toBe(false);
      expect(isExplanationRequest("Build a scalping strategy for Bitcoin")).toBe(false);
      expect(isExplanationRequest("Add a stop loss of 2%")).toBe(false);
      expect(isExplanationRequest("Change timeframe to 15m")).toBe(false);
      expect(isExplanationRequest("Fix compiler error on line 42")).toBe(false);
    });
  });

  describe("ChatMessages Task Box suppression during Explain", () => {
    const defaultGenStatus: GenerationStatus = {
      stage: "generating",
      phase: "explaining",
      message: "Explaining...",
      progress: 30,
      isCompiling: false,
      isRegenerating: false,
      intent: "EXPLAIN",
      stageStartedAt: Date.now(),
    };

    it("does NOT show the strategy task box when explain is in progress", () => {
      const explainChat: Chat = {
        id: "chat-1",
        threadId: "thread-1",
        title: "Explain Test",
        dateGroup: "Today",
        createdAt: new Date().toISOString(),
        messages: [
          {
            query: "Explain this code:\nta.rsi(close, 14)",
            code: "",
            image_url: "",
            explanation: "",
            type: "Explain",
            timestamp: new Date().toISOString(),
          },
        ],
      };

      render(
        <ChatMessages
          activeChat={explainChat}
          assistantLoading={true}
          newlySubmittedMessageIndex={null}
          lastFailedInput={null}
          lastFailedThreadId={null}
          isServerBusy={false}
          showServerBusyAlert={false}
          showServerAvailableAlert={false}
          generationStatus={defaultGenStatus}
        />
      );

      // Verify task box texts are NOT present
      expect(screen.queryByText("Building your strategy")).not.toBeInTheDocument();
      expect(screen.queryByText("Read your prompt")).not.toBeInTheDocument();
      expect(screen.queryByText("Pulled out rules and settings")).not.toBeInTheDocument();
      expect(screen.queryByText("Wrote the code")).not.toBeInTheDocument();
      expect(screen.queryByText("Checking it matches your rules")).not.toBeInTheDocument();
      expect(screen.queryByText("Compiling with TradingView v6")).not.toBeInTheDocument();
      expect(screen.queryByText("Running the backtest")).not.toBeInTheDocument();

      // Verify explain loading indicator is shown instead
      expect(screen.getByText("Explaining your Pine Script strategy...")).toBeInTheDocument();
    });

    it("displays the explanation in chat and NO task box when explanation is completed", () => {
      const completedExplainChat: Chat = {
        id: "chat-2",
        threadId: "thread-2",
        title: "Explain Completed",
        dateGroup: "Today",
        createdAt: new Date().toISOString(),
        messages: [
          {
            query: "Explain the strategy rules",
            code: "",
            image_url: "",
            explanation: "This strategy enters long when the 20 EMA crosses above the 50 EMA.",
            type: "Explain",
            timestamp: new Date().toISOString(),
          },
        ],
      };

      const idleGenStatus: GenerationStatus = {
        stage: "idle",
        phase: null,
        message: "Completed",
        progress: 100,
        isCompiling: false,
        isRegenerating: false,
        intent: null,
        stageStartedAt: null,
      };

      render(
        <ChatMessages
          activeChat={completedExplainChat}
          assistantLoading={false}
          newlySubmittedMessageIndex={null}
          lastFailedInput={null}
          lastFailedThreadId={null}
          isServerBusy={false}
          showServerBusyAlert={false}
          showServerAvailableAlert={false}
          generationStatus={idleGenStatus}
        />
      );

      // Verify explanation text is displayed in chat
      expect(
        screen.getByText("This strategy enters long when the 20 EMA crosses above the 50 EMA.")
      ).toBeInTheDocument();

      // Verify task box and completed 6-step checklist are NOT present
      expect(screen.queryByText("Building your strategy")).not.toBeInTheDocument();
      expect(screen.queryByText("Built, checked and tested · 6 steps")).not.toBeInTheDocument();
      expect(screen.queryByText("Read your prompt")).not.toBeInTheDocument();
      expect(screen.queryByText("Wrote the code")).not.toBeInTheDocument();
    });

    it("still shows the task box when generating a real strategy code", () => {
      const codeGenStatus: GenerationStatus = {
        stage: "generating",
        phase: null,
        message: "Building your strategy",
        progress: 40,
        isCompiling: false,
        isRegenerating: false,
        intent: "GENERATE",
        stageStartedAt: Date.now(),
      };

      const codeGenChat: Chat = {
        id: "chat-3",
        threadId: "thread-3",
        title: "Build Strategy",
        dateGroup: "Today",
        createdAt: new Date().toISOString(),
        messages: [
          {
            query: "Create a 5-minute EMA crossover strategy",
            code: "",
            image_url: "",
            explanation: "",
            type: "Generate",
            timestamp: new Date().toISOString(),
          },
        ],
      };

      render(
        <ChatMessages
          activeChat={codeGenChat}
          assistantLoading={true}
          newlySubmittedMessageIndex={null}
          lastFailedInput={null}
          lastFailedThreadId={null}
          isServerBusy={false}
          showServerBusyAlert={false}
          showServerAvailableAlert={false}
          generationStatus={codeGenStatus}
        />
      );

      // Verify task box is present for code generation
      expect(screen.getByText("Building your strategy")).toBeInTheDocument();
      expect(screen.getByText("Read your prompt")).toBeInTheDocument();
      expect(screen.getByText("Pulled out rules and settings")).toBeInTheDocument();
      expect(screen.getByText("Wrote the code")).toBeInTheDocument();
      expect(screen.getByText("Checking it matches your rules")).toBeInTheDocument();
      expect(screen.getByText("Compiling with TradingView v6")).toBeInTheDocument();
      expect(screen.getByText("Running the backtest")).toBeInTheDocument();
    });
  });

  describe("StrategyWorkspacePane code retention during Explain", () => {
    it("keeps generated strategy code visible during an explain request without showing 'No Pine Script code'", () => {
      const existingStrategyCode = '//@version=6\nstrategy("RSI Strategy", overlay=false)\nrsi = ta.rsi(close, 14)\nplot(rsi)';

      const chatWithStrategyAndExplain: Chat = {
        id: "chat-4",
        threadId: "thread-4",
        title: "RSI Strategy",
        dateGroup: "Today",
        createdAt: new Date().toISOString(),
        messages: [
          {
            query: "Create an RSI strategy",
            code: existingStrategyCode,
            image_url: "",
            explanation: "Here is your RSI strategy",
            type: "Generate",
            timestamp: new Date().toISOString(),
            overview: {
              total_pnl: "+12.5%",
              win_rate: "58%",
              total_trades: "34",
              profit_factor: "1.8",
              max_drawdown_value: "$100",
              max_drawdown_pct: "5.0%",
            },
          },
          {
            query: "explain code",
            code: "",
            image_url: "",
            explanation: "",
            type: "Explain",
            timestamp: new Date().toISOString(),
          },
        ],
      };

      const explainGenStatus: GenerationStatus = {
        stage: "generating",
        phase: "explaining",
        message: "Explaining...",
        progress: 50,
        isCompiling: false,
        isRegenerating: false,
        intent: "EXPLAIN",
        stageStartedAt: Date.now(),
      };

      render(
        <StrategyWorkspacePane
          activeChat={chatWithStrategyAndExplain}
          selectedMessage={chatWithStrategyAndExplain.messages[0]}
          selectedVersionNumber={1}
          assistantLoading={true}
          generationStatus={explainGenStatus}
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

      // Verify that "No Pine Script code for this response" is NOT displayed
      expect(screen.queryByText("No Pine Script code for this response")).not.toBeInTheDocument();

      // Verify that the existing strategy code lines are rendered
      expect(screen.getByText(/RSI Strategy/i)).toBeInTheDocument();
      expect(screen.getByText(/ta\.rsi/i)).toBeInTheDocument();
    });
  });
});
