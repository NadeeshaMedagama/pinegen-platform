import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom";
import { WelcomeView } from "../components/chat/WelcomeView";
import { getPremiumCreditStatus } from "../utils/creditHelpers";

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
  FiMic: () => <span data-testid="fi-mic" />,
  FiArrowRight: () => <span data-testid="fi-arrow-right" />,
}));
jest.mock("lucide-react", () => ({
  Paperclip: () => <span data-testid="paperclip-icon" />,
  X: () => <span data-testid="x-icon" />,
  CircleAlert: () => <span data-testid="circle-alert" />,
  Sparkles: () => <span data-testid="sparkles-icon" />,
  ChevronDown: () => <span data-testid="chevron-down" />,
  PanelLeft: () => <span data-testid="panel-left" />,
}));

describe("WelcomeView mobile visibility and model selector", () => {
  const defaultProps: any = {
    onSubmit: jest.fn(),
    input: "",
    setInput: jest.fn(),
    isServerBusy: false,
    limitError: null,
    sendButtonState: "idle",
    isIOS: false,
    inputTextareaRef: { current: null },
    multiRowInputTextareaRef: { current: null },
    chatInputTextareaRef: { current: null },
    chatMultiRowTextareaRef: { current: null },
    promptSuggestions: [],
    handleSuggestionClick: jest.fn(),
    charLimitError: false,
    setCharLimitError: jest.fn(),
    CHAR_LIMIT: 4000,
    isRecording: false,
    speechSupported: true,
    toggleVoiceRecording: jest.fn(),
    voiceError: null,
    showMultiRowInput: false,
    showMultiRowInputRef: { current: false },
    checkInputRows: jest.fn(),
    isMobile: true,
    textareaHeight: 80,
    savedCursorPositionRef: { current: null },
    savedSelectionStartRef: { current: null },
    savedSelectionEndRef: { current: null },
    shouldRestoreCursorRef: { current: false },
    aiCodeGenLimitReached: false,
    handleStopStream: jest.fn(),
    generationStatus: {
      stage: "idle",
      phase: null,
      message: "",
      isCompiling: false,
      isRegenerating: false,
    },
    isPreparingStatusConfirmed: false,
    canShowStopButton: false,
    singleRowTextareaHeight: "auto",
    setSingleRowTextareaHeight: jest.fn(),
    onOpenPromptBuilder: jest.fn(),
    selectedModel: "expert",
    onModelChange: jest.fn(),
    packageType: "pro",
    hasPremiumCredits: true,
  };

  it("removes Build with blocks, hides top pills and NEW label on mobile, and centers content vertically and horizontally", () => {
    render(<WelcomeView {...defaultProps} />);

    // Build with blocks button should be completely removed
    expect(screen.queryByTitle("Build with blocks")).not.toBeInTheDocument();

    // Task tabs (top pills) should have hidden on mobile, visible on sm:
    const strategyTab = screen.getByText("Strategy");
    expect(strategyTab.closest("div")).toHaveClass("hidden", "sm:flex");

    // Container should be centered vertically and horizontally to fill height
    const heading = screen.getByRole("heading", {
      name: /Turn your trading idea into Pine Script/i,
    });
    const containerDiv = heading.closest(".min-h-full");
    expect(containerDiv).toHaveClass("justify-center", "items-center");

    // NEW label on Attach button should have hidden on mobile, visible on sm:
    const newBadge = screen.getByText("NEW");
    expect(newBadge).toHaveClass("hidden", "sm:inline-block");

    // Placeholder should be beginner-friendly example
    expect(
      screen.getByPlaceholderText(
        "e.g. Buy when the 9 EMA crosses above the 21 EMA...",
      ),
    ).toBeInTheDocument();
  });

  it("confirms there is no model selector rendered in chat text area", () => {
    render(<WelcomeView {...defaultProps} selectedModel="expert" />);

    // There should be no model selector dropdown or button
    expect(
      screen.queryByTitle("Select generation model"),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Standard")).not.toBeInTheDocument();
    expect(screen.queryByText("Expert")).not.toBeInTheDocument();

    // The prompt card exists with attach and mic buttons
    expect(
      screen.getByTitle("Attach chart image or screenshot (New)"),
    ).toBeInTheDocument();
    expect(screen.getByTestId("fi-mic")).toBeInTheDocument();
  });

  it("renders template pills line by line for mobile and grid cards for desktop", () => {
    render(<WelcomeView {...defaultProps} />);

    // Mobile pills container should be flex-col and hidden on sm
    const mobileTemplateTitle = screen.getAllByText("Moving average crossover")[0];
    const mobilePillButton = mobileTemplateTitle.closest("button");
    expect(mobilePillButton).toHaveClass("rounded-full");
    expect(mobilePillButton?.parentElement).toHaveClass("flex", "flex-col", "sm:hidden");

    // Clicking a mobile pill triggers handleSuggestionClick
    mobilePillButton?.click();
    expect(defaultProps.handleSuggestionClick).toHaveBeenCalled();
  });

  it("verifies credits logic: free users cannot chat when limit is reached; pro, business, enterprise auto standard", () => {
    // Pro with 0 remaining credits: auto standard
    const proExhausted = getPremiumCreditStatus("pro", 50, 0, 50);
    expect(proExhausted.isPaidPlan).toBe(true);
    expect(proExhausted.hasPremiumCredits).toBe(false);

    // Business with 0 remaining credits: auto standard
    const businessExhausted = getPremiumCreditStatus("business", 100, 0, 100);
    expect(businessExhausted.isPaidPlan).toBe(true);
    expect(businessExhausted.hasPremiumCredits).toBe(false);

    // Enterprise with 0 remaining credits: auto standard
    const enterpriseExhausted = getPremiumCreditStatus("enterprise", 200, 0, 200);
    expect(enterpriseExhausted.isPaidPlan).toBe(true);
    expect(enterpriseExhausted.hasPremiumCredits).toBe(false);

    // Paid plan with available credits: expert
    const proActive = getPremiumCreditStatus("pro", 50, 0, 10);
    expect(proActive.isPaidPlan).toBe(true);
    expect(proActive.hasPremiumCredits).toBe(true);

    // Free plan when credit limit reached: cannot chat (isHobbyOrFree)
    const freePlan = getPremiumCreditStatus("free", 5, 0, 5);
    expect(freePlan.isPaidPlan).toBe(false);
    expect(freePlan.isHobbyOrFree).toBe(true);
    expect(freePlan.remainingCredits).toBe(0);
  });
});
