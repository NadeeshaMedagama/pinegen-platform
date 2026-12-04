import React from "react";
import { render, screen } from "@testing-library/react";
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

describe("StrategyWorkspacePane first chat message handling", () => {
  const baseChatMessage: ChatMessage = {
    query: "rsi",
    code: "",
    image_url: "",
    explanation: "",
    type: "",
    timestamp: new Date().toISOString(),
  };

  const baseChat: Chat = {
    id: "test-thread-1",
    threadId: "test-thread-1",
    title: "rsi",
    dateGroup: "Today",
    messages: [baseChatMessage],
    createdAt: new Date().toISOString(),
  };

  it("shows generating state instead of 'No Pine Script code' when first chat is submitted with sendButtonState='generating'", () => {
    const idleGenStatus: GenerationStatus = {
      stage: "idle",
      phase: null,
      message: "",
      intent: null,
      isCompiling: false,
      isRegenerating: false,
    };

    render(
      <StrategyWorkspacePane
        activeChat={baseChat}
        selectedMessage={baseChatMessage}
        selectedVersionNumber={1}
        assistantLoading={true}
        generationStatus={idleGenStatus}
        sendButtonState="generating"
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

    // Verify "No Pine Script code for this response" is NOT displayed
    expect(screen.queryByText("No Pine Script code for this response")).not.toBeInTheDocument();

    // Verify that live generating / thinking header is rendered
    expect(screen.getByText("Writing Pine Script v6, live")).toBeInTheDocument();
    expect(screen.getByText(/Thinking\.\.\./i)).toBeInTheDocument();
  });

  it("shows 'Thinking & generating...' in Code view when codeLines is 0 but generation is in progress", () => {
    // If an explain or custom state enters the code view while generating
    const explainGenStatus: GenerationStatus = {
      stage: "generating",
      phase: "explaining",
      message: "Analyzing strategy...",
      intent: "EXPLAIN",
      isCompiling: false,
      isRegenerating: false,
    };

    render(
      <StrategyWorkspacePane
        activeChat={baseChat}
        selectedMessage={baseChatMessage}
        selectedVersionNumber={1}
        assistantLoading={true}
        generationStatus={explainGenStatus}
        sendButtonState="generating"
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

    // Verify "No Pine Script code for this response" is NOT displayed
    expect(screen.queryByText("No Pine Script code for this response")).not.toBeInTheDocument();

    // Verify the appropriate thinking/explaining message is shown
    expect(screen.getByText("Thinking & explaining...")).toBeInTheDocument();
    expect(screen.getByText("Analyzing strategy...")).toBeInTheDocument();
  });

  it("shows 'No Pine Script code for this response' ONLY when generation is completely finished and idle", () => {
    const finishedGenStatus: GenerationStatus = {
      stage: "idle",
      phase: null,
      message: "",
      intent: null,
      isCompiling: false,
      isRegenerating: false,
    };

    render(
      <StrategyWorkspacePane
        activeChat={baseChat}
        selectedMessage={baseChatMessage}
        selectedVersionNumber={1}
        assistantLoading={false}
        generationStatus={finishedGenStatus}
        sendButtonState="idle"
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

    // Verify that now "No Pine Script code for this response" is legitimately displayed
    expect(screen.getByText("No Pine Script code for this response")).toBeInTheDocument();
  });
});
