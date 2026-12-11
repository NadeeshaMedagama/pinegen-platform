import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom";
import { ChatInput } from "../components/chat/ChatInput";
import { WelcomeView } from "../components/chat/WelcomeView";

// Mock next/navigation
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn() }),
  usePathname: () => "/app",
}));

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
    },
  ),
  AnimatePresence: ({ children }: any) => <>{children}</>,
}));

// Mock icons
jest.mock("react-icons/fi", () => ({
  FiMic: () => <span data-testid="fi-mic" />,
  FiArrowUp: () => <span data-testid="fi-arrow-up" />,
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

describe("iOS / Mobile keyboard hiding on chat submission", () => {
  it("blurs the chat input textarea when submitting via Enter on iOS", () => {
    const handleSubmit = jest.fn();
    const chatInputRef = { current: null as HTMLTextAreaElement | null };

    const props: any = {
      input: "Generate EMA 20 cross",
      setInput: jest.fn(),
      showMultiRowInput: false,
      showMultiRowInputRef: { current: false },
      textareaHeight: 56,
      chatSingleRowTextareaHeight: "auto",
      setChatSingleRowTextareaHeight: jest.fn(),
      setShowMultiRowInput: jest.fn(),
      setTextareaHeight: jest.fn(),
      chatInputTextareaRef: chatInputRef,
      chatMultiRowTextareaRef: { current: null },
      inputTextareaRef: { current: null },
      multiRowInputTextareaRef: { current: null },
      savedCursorPositionRef: { current: null },
      savedSelectionStartRef: { current: null },
      savedSelectionEndRef: { current: null },
      shouldRestoreCursorRef: { current: false },
      limitError: null,
      creditLimitMessage: null,
      packageType: "pro",
      baseAICodeGenLimit: 100,
      extraAICodeGenerations: 0,
      numberOfAICodeGenerations: 0,
      aiCodeGenLimitReached: false,
      setShowGenerationLimitModal: jest.fn(),
      setShowExtraCreditsInPricing: jest.fn(),
      setShowPricingModal: jest.fn(),
      handleSubmit,
      isRequestInProgress: () => false,
      checkInputRows: jest.fn(),
      isRecording: false,
      speechSupported: false,
      toggleVoiceRecording: jest.fn(),
      voiceError: null,
      isMobile: true,
      isIOS: true,
      isServerBusy: false,
      sendButtonState: "idle",
      generationStatus: {
        stage: "idle",
        phase: null,
        message: "",
        isCompiling: false,
        isRegenerating: false,
      },
      canShowStopButton: false,
      handleStopStream: jest.fn(),
    };

    render(<ChatInput {...props} />);

    const textarea = screen.getByRole("textbox");
    chatInputRef.current = textarea as HTMLTextAreaElement;

    const blurSpy = jest.spyOn(textarea, "blur");

    fireEvent.keyDown(textarea, { key: "Enter", shiftKey: false });

    expect(blurSpy).toHaveBeenCalled();
    expect(handleSubmit).toHaveBeenCalled();
  });

  it("blurs the chat input textarea when tapping the send button on iOS", () => {
    const handleSubmit = jest.fn((e) => e.preventDefault());
    const chatInputRef = { current: null as HTMLTextAreaElement | null };

    const props: any = {
      input: "Generate RSI strategy",
      setInput: jest.fn(),
      showMultiRowInput: false,
      showMultiRowInputRef: { current: false },
      textareaHeight: 56,
      chatSingleRowTextareaHeight: "auto",
      setChatSingleRowTextareaHeight: jest.fn(),
      setShowMultiRowInput: jest.fn(),
      setTextareaHeight: jest.fn(),
      chatInputTextareaRef: chatInputRef,
      chatMultiRowTextareaRef: { current: null },
      inputTextareaRef: { current: null },
      multiRowInputTextareaRef: { current: null },
      savedCursorPositionRef: { current: null },
      savedSelectionStartRef: { current: null },
      savedSelectionEndRef: { current: null },
      shouldRestoreCursorRef: { current: false },
      limitError: null,
      creditLimitMessage: null,
      packageType: "pro",
      baseAICodeGenLimit: 100,
      extraAICodeGenerations: 0,
      numberOfAICodeGenerations: 0,
      aiCodeGenLimitReached: false,
      setShowGenerationLimitModal: jest.fn(),
      setShowExtraCreditsInPricing: jest.fn(),
      setShowPricingModal: jest.fn(),
      handleSubmit,
      isRequestInProgress: () => false,
      checkInputRows: jest.fn(),
      isRecording: false,
      speechSupported: false,
      toggleVoiceRecording: jest.fn(),
      voiceError: null,
      isMobile: true,
      isIOS: true,
      isServerBusy: false,
      sendButtonState: "idle",
      generationStatus: {
        stage: "idle",
        phase: null,
        message: "",
        isCompiling: false,
        isRegenerating: false,
      },
      canShowStopButton: false,
      handleStopStream: jest.fn(),
    };

    render(<ChatInput {...props} />);

    const textarea = screen.getByRole("textbox");
    chatInputRef.current = textarea as HTMLTextAreaElement;

    const blurSpy = jest.spyOn(textarea, "blur");
    const sendButton = screen.getByTitle("Send message");

    fireEvent.click(sendButton);

    expect(blurSpy).toHaveBeenCalled();
  });

  it("blurs the welcome view textarea when submitting on iOS", () => {
    const onSubmit = jest.fn();
    const inputTextareaRef = { current: null as HTMLTextAreaElement | null };

    const props: any = {
      onSubmit,
      input: "My new strategy",
      setInput: jest.fn(),
      isServerBusy: false,
      limitError: null,
      sendButtonState: "idle",
      isIOS: true,
      isMobile: true,
      inputTextareaRef,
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

    render(<WelcomeView {...props} />);

    const textarea = screen.getByRole("textbox");
    inputTextareaRef.current = textarea as HTMLTextAreaElement;

    const blurSpy = jest.spyOn(textarea, "blur");

    fireEvent.keyDown(textarea, { key: "Enter", shiftKey: false });

    expect(blurSpy).toHaveBeenCalled();
    expect(onSubmit).toHaveBeenCalled();
  });
});
