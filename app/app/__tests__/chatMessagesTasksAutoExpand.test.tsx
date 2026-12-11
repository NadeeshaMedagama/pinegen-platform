import React from "react";
import { render, screen, fireEvent, act } from "@testing-library/react";
import "@testing-library/jest-dom";
import { ChatMessages } from "../components/chat/ChatMessages";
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

describe("ChatMessages auto-expand, check one by one, and collapse tests", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    act(() => {
      jest.runOnlyPendingTimers();
    });
    jest.useRealTimers();
  });

  it("Step 1 ('Pulled out rules and settings') auto-expands while active, checks items one by one, then auto-collapses", () => {
    const mockMessage: ChatMessage = {
      query: "Create a 9/21 EMA strategy",
      type: "code",
      timestamp: String(Date.now()),
      requirements: [
        { requirement: "Pine Script v6 compatibility", priority: "high" },
        { requirement: "9-period EMA", priority: "high" },
      ],
    };

    const mockChat: Chat = {
      id: "test-thread-auto-1",
      threadId: "test-thread-auto-1",
      dateGroup: "Today",
      title: "Generating Strategy",
      messages: [
        { query: "Create a 9/21 EMA strategy", timestamp: String(Date.now() - 5000) },
        mockMessage,
      ],
      createdAt: new Date().toISOString(),
    };

    const step1Status: GenerationStatus = {
      stage: "extracting_requirements",
      phase: "generating",
      progress: 25,
      message: "Pulling out rules...",
      isCompiling: false,
      isRegenerating: false,
    };

    render(
      <ChatMessages
        activeChat={mockChat}
        assistantLoading={true}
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
        generationStatus={step1Status}
        copiedIndex={null}
        setCopiedIndex={jest.fn()}
        codeResetKey={0}
        userScrolled={false}
        loadedImages={new Set()}
        setLoadedImages={jest.fn()}
        setSendButtonState={jest.fn()}
        setZoomedImage={jest.fn()}
        messagesEndRef={{ current: null }}
        isMobile={false}
      />
    );

    // Instead of being collapsed, it is ALWAYS SHOWN (auto-expanded) while active
    expect(screen.getByText("Pine Script v6 compatibility")).toBeInTheDocument();
    expect(screen.getByText("9-period EMA")).toBeInTheDocument();

    // Advance timer to check item 1
    act(() => {
      jest.advanceTimersByTime(450);
    });

    // Advance timer to check item 2
    act(() => {
      jest.advanceTimersByTime(450);
    });

    // Advance collapse timer (600ms)
    act(() => {
      jest.advanceTimersByTime(700);
    });

    // Now it should be automatically collapsed
    expect(screen.queryByText("Pine Script v6 compatibility")).not.toBeInTheDocument();

    // Uncollapse button should allow user to re-open subtasks at any time
    const uncollapseButtons = screen.getAllByRole("button", { name: /expand subtasks/i });
    expect(uncollapseButtons.length).toBeGreaterThan(0);

    // Click the uncollapse button on Step 1
    fireEvent.click(uncollapseButtons[0]);
    expect(screen.getByText("Pine Script v6 compatibility")).toBeInTheDocument();
    expect(screen.getByText("9-period EMA")).toBeInTheDocument();
  });

  it("Step 3 ('Checking it matches your rules') auto-expands while active, checks items one by one, then auto-collapses", () => {
    const mockMessage: ChatMessage = {
      query: "Create an RSI strategy",
      type: "code",
      timestamp: String(Date.now()),
      requirements: [
        { requirement: "Pine Script v6 compatibility", priority: "high" },
        { requirement: "RSI momentum oscillator", priority: "high" },
      ],
    };

    const mockChat: Chat = {
      id: "test-thread-auto-3",
      threadId: "test-thread-auto-3",
      dateGroup: "Today",
      title: "Validating Strategy",
      messages: [
        { query: "Create an RSI strategy", timestamp: String(Date.now() - 5000) },
        mockMessage,
      ],
      createdAt: new Date().toISOString(),
    };

    const step3Status: GenerationStatus = {
      stage: "validating_requirements",
      phase: "generating",
      progress: 60,
      message: "Checking rules...",
      isCompiling: false,
      isRegenerating: false,
    };

    render(
      <ChatMessages
        activeChat={mockChat}
        assistantLoading={true}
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
        generationStatus={step3Status}
        copiedIndex={null}
        setCopiedIndex={jest.fn()}
        codeResetKey={0}
        userScrolled={false}
        loadedImages={new Set()}
        setLoadedImages={jest.fn()}
        setSendButtonState={jest.fn()}
        setZoomedImage={jest.fn()}
        messagesEndRef={{ current: null }}
        isMobile={false}
      />
    );

    // Instead of being collapsed, it is ALWAYS SHOWN (auto-expanded) while active
    expect(screen.getByText("Pine Script v6 compatibility")).toBeInTheDocument();
    expect(screen.getByText("RSI momentum oscillator")).toBeInTheDocument();

    // Advance timer to check item 1
    act(() => {
      jest.advanceTimersByTime(450);
    });

    // Advance timer to check item 2
    act(() => {
      jest.advanceTimersByTime(450);
    });

    // Advance collapse timer (600ms)
    act(() => {
      jest.advanceTimersByTime(600);
    });

    // Now it should be automatically collapsed
    expect(screen.queryByText("RSI momentum oscillator")).not.toBeInTheDocument();

    // Click the uncollapse button on Step 3
    const uncollapseButtons = screen.getAllByRole("button", { name: /expand subtasks/i });
    expect(uncollapseButtons.length).toBeGreaterThan(0);

    // Uncollapse Step 3
    const step3Button = uncollapseButtons[uncollapseButtons.length - 1];
    fireEvent.click(step3Button);

    expect(screen.getByText("RSI momentum oscillator")).toBeInTheDocument();
  });
});
