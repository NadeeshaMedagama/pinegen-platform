import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import {
  ChatMessages,
  stripCompiledStatusBanner,
} from "../components/chat/ChatMessages";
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

describe("Chat sidebar clean layout tests", () => {
  it("strips compiled status banner cleanly", () => {
    const rawCode = `✅ Compiled & Ready to Use
This Pine Script code has been successfully compiled with no errors.

//@version=6
strategy("Test Strategy", overlay=true)
plot(close)
`;
    const cleaned = stripCompiledStatusBanner(rawCode);
    expect(cleaned).not.toContain("Compiled & Ready to Use");
    expect(cleaned).toContain('strategy("Test Strategy", overlay=true)');
  });

  it("renders compact file card with View & Copy code buttons and NO embedded code in chat sidebar", () => {
    const mockMessage: any = {
      query: "Create an EMA cross strategy",
      code: '//@version=6\nstrategy("EMA Cross")\nplot(close)',
      type: "code",
      timestamp: String(Date.now()),
      overview: {
        total_pnl: "+15.4%",
        win_rate: "60%",
        max_drawdown_pct: "5.2%",
        total_trades: "42",
        max_drawdown_value: "-$520",
        profit_factor: "1.8",
      },
    };

    const mockChat: any = {
      id: "chat-1",
      threadId: "test-thread-1",
      title: "EMA Cross Strategy",
      messages: [
        {
          query: "Create an EMA cross strategy",
          timestamp: String(Date.now() - 5000),
        },
        mockMessage,
      ],
      createdAt: new Date().toISOString(),
    };

    const defaultGenStatus: GenerationStatus = {
      stage: "idle",
      phase: "success",
      progress: 100,
      message: "Ready",
      isCompiling: false,
      isRegenerating: false,
    };

    const onViewCode = jest.fn();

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
        isMobile={false}
        onViewCode={onViewCode}
      />
    );

    // Verify file card is rendered with View and Copy buttons
    expect(screen.getAllByText("View").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Copy").length).toBeGreaterThanOrEqual(1);

    // Verify that the code itself is NOT rendered/embedded in the chat sidebar
    expect(screen.queryByText('strategy("EMA Cross")')).not.toBeInTheDocument();
    expect(screen.queryByText("plot(close)")).not.toBeInTheDocument();
  });

  it("renders v1 for initial chat and v2 for follow-up chat with Indicator version and View/Copy buttons", () => {
    const mockChat: any = {
      threadId: "test-thread-versions",
      title: "RSI and EMA Indicator",
      messages: [
        {
          query: "Create an RSI indicator",
          code: '//@version=6\nindicator("RSI Indicator")\nplot(close)',
          type: "code",
          timestamp: "1000",
        },
        {
          query: "Now add an EMA 20 line to the indicator",
          code: '//@version=6\nindicator("RSI + EMA")\nplot(close)',
          type: "code",
          timestamp: "2000",
        },
      ],
      createdAt: new Date().toISOString(),
    };

    const idleStatus: GenerationStatus = {
      stage: "idle",
      phase: "success",
      progress: 100,
      message: "Ready",
      isCompiling: false,
      isRegenerating: false,
    };

    const onSelectMessageIndex = jest.fn();
    const onViewCode = jest.fn();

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
        generationStatus={idleStatus}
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
        selectedMessageIndex={1}
        onSelectMessageIndex={onSelectMessageIndex}
        onViewCode={onViewCode}
      />
    );

    // Both v1 and v2 version pills should be present
    expect(screen.getByText("v1")).toBeInTheDocument();
    expect(screen.getByText("v2")).toBeInTheDocument();

    // Both should indicate "Indicator version"
    const indicatorVersionLabels = screen.getAllByText("Indicator version");
    expect(indicatorVersionLabels.length).toBe(2);

    // Both should have Copy buttons
    const copyButtons = screen.getAllByText("Copy");
    expect(copyButtons.length).toBe(2);

    // The selected version (index 1) should show "Viewing", while index 0 shows "View"
    expect(screen.getByText("Viewing")).toBeInTheDocument();
    const viewButton = screen.getByText("View");
    expect(viewButton).toBeInTheDocument();

    // Clicking View on v1 calls onSelectMessageIndex with 0
    fireEvent.click(viewButton);
    expect(onSelectMessageIndex).toHaveBeenCalledWith(0);
    expect(onViewCode).toHaveBeenCalledWith(0);
  });

  it("copies code and displays Copied! feedback when Copy button is clicked", async () => {
    const mockChat: any = {
      threadId: "test-thread-copy",
      title: "Indicator Copy Test",
      messages: [
        {
          query: "Create RSI",
          code: '//@version=6\nindicator("RSI")\nplot(close)',
          type: "code",
          timestamp: "1000",
        },
      ],
      createdAt: new Date().toISOString(),
    };

    const idleStatus: GenerationStatus = {
      stage: "idle",
      phase: "success",
      progress: 100,
      message: "Ready",
      isCompiling: false,
      isRegenerating: false,
    };

    const setCopiedIndex = jest.fn();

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
        generationStatus={idleStatus}
        copiedIndex={null}
        setCopiedIndex={setCopiedIndex}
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

    const copyBtn = screen.getByText("Copy");
    expect(copyBtn).toBeInTheDocument();

    fireEvent.click(copyBtn);

    // setCopiedIndex is called with 0
    await waitFor(() => {
      expect(setCopiedIndex).toHaveBeenCalledWith(0);
    });
  });

  it("expands Step 2 ('Pulled out rules and settings') and Step 4 ('Checking it matches your rules') when clicked during generation", () => {
    const mockMessage: any = {
      query: "Create a 9/21 EMA strategy",
      type: "code",
      timestamp: String(Date.now()),
      requirements: [
        { requirement: "Pine Script v6 compatibility", priority: "high" },
        { requirement: "9-period EMA", priority: "high" },
        { requirement: "21-period EMA", priority: "high" },
        { requirement: "EMA crossover entry conditions", priority: "high" },
      ],
      validatedChecklists: [
        {
          requirement: "Pine Script v6 compatibility",
          description: "Compatible with v6",
          priority: "high",
          checklist: [{ item: "Compiler check passes", checked: true, score: 1 }],
        },
      ],
    };

    const mockChat: any = {
      threadId: "test-thread-2",
      title: "Generating Strategy",
      messages: [
        { query: "Create a 9/21 EMA strategy", timestamp: String(Date.now() - 5000) },
        mockMessage,
      ],
      createdAt: new Date().toISOString(),
    };

    const generatingStatus: GenerationStatus = {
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
        generationStatus={generatingStatus}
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

    // Click on Step 2 "Pulled out rules and settings"
    const step2 = screen.getByText("Pulled out rules and settings");
    fireEvent.click(step2);

    // Extracted rules should be visible
    expect(screen.getByText("9-period EMA")).toBeInTheDocument();
    expect(screen.getByText("21-period EMA")).toBeInTheDocument();
    expect(screen.getAllByText("HIGH").length).toBeGreaterThan(0);

    // Click on Step 4 "Checking it matches your rules"
    const step4 = screen.getByText("Checking it matches your rules");
    fireEvent.click(step4);

    // Validated checklist should be visible
    expect(screen.getByText("Compiler check passes")).toBeInTheDocument();

    // Clicking Step 2 again toggles it closed
    fireEvent.click(step2);
    expect(screen.queryByText("9-period EMA")).not.toBeInTheDocument();
  });

  it("expands Step 2 and Step 4 in completed 'Built, checked and tested' 6-step breakdown", () => {
    const mockMessage: any = {
      query: "Create an RSI strategy",
      code: '//@version=6\nstrategy("RSI Strategy")\nplot(close)',
      type: "code",
      timestamp: String(Date.now()),
      requirements: [
        { requirement: "RSI momentum oscillator", priority: "high" },
        { requirement: "Oversold 30 level", priority: "medium" },
      ],
      overview: {
        total_pnl: "+10%",
        win_rate: "55%",
        max_drawdown_pct: "4%",
        total_trades: "20",
        max_drawdown_value: "-$400",
        profit_factor: "1.5",
      },
    };

    const mockChat: any = {
      threadId: "test-thread-3",
      title: "RSI Strategy",
      messages: [
        { query: "Create an RSI strategy", timestamp: String(Date.now() - 5000) },
        mockMessage,
      ],
      createdAt: new Date().toISOString(),
    };

    const idleStatus: GenerationStatus = {
      stage: "idle",
      phase: "success",
      progress: 100,
      message: "Ready",
      isCompiling: false,
      isRegenerating: false,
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
        generationStatus={idleStatus}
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

    // Expand the 6 steps completed row
    const mainToggle = screen.getByText(/Built, checked and tested/i);
    fireEvent.click(mainToggle);

    // Step 2 should now be visible in the expanded list
    const step2 = screen.getByText("Pulled out rules and settings");
    fireEvent.click(step2);

    expect(screen.getByText("RSI momentum oscillator")).toBeInTheDocument();
    expect(screen.getByText("Oversold 30 level")).toBeInTheDocument();
    expect(screen.getByText("MEDIUM")).toBeInTheDocument();
  });

  it("renders like, dislike, and retry tooltips with high z-index and elevation", () => {
    const mockChat: any = {
      threadId: "test-thread-tooltips",
      title: "Tooltips Test",
      messages: [
        {
          query: "Create EMA",
          code: '//@version=6\nstrategy("EMA")\nplot(close)',
          type: "code",
          timestamp: "1000",
        },
      ],
      createdAt: new Date().toISOString(),
    };

    const idleStatus: GenerationStatus = {
      stage: "idle",
      phase: "success",
      progress: 100,
      message: "Ready",
      isCompiling: false,
      isRegenerating: false,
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
        generationStatus={idleStatus}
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

    // Verify Good response, Bad response, and Retry tooltips exist and have z-[9999]
    const goodTooltip = screen.getByText("Good response");
    expect(goodTooltip).toBeInTheDocument();
    expect(goodTooltip.className).toContain("z-[9999]");

    const badTooltip = screen.getByText("Bad response");
    expect(badTooltip).toBeInTheDocument();
    expect(badTooltip.className).toContain("z-[9999]");

    const retryTooltip = screen.getByText("Retry");
    expect(retryTooltip).toBeInTheDocument();
    expect(retryTooltip.className).toContain("z-[9999]");
  });
});
