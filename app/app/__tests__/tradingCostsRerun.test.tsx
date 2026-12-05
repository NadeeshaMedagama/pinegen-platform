import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom";
import {
  StrategyWorkspacePane,
  extractStrategyParams,
} from "../components/chat/StrategyWorkspacePane";
import { Chat, ChatMessage, GenerationStatus } from "../types/chat";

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

jest.mock("lucide-react", () => ({
  Sparkles: () => <span data-testid="sparkles" />,
}));

describe("Trading Costs Rerun and Custom Inputs", () => {
  const defaultGenStatus: GenerationStatus = {
    stage: "idle",
    phase: "idle",
    message: "",
    isCompiling: false,
    isRegenerating: false,
  };

  const createMockChat = (code: string, hasOverview: boolean = true): { chat: Chat; message: ChatMessage } => {
    const message: ChatMessage = {
      type: "assistant",
      timestamp: "12:00 PM",
      code,
      query: "Create an EMA strategy",
      overview: hasOverview
        ? {
            total_pnl: "+$2,450.00 (+24.50%)",
            max_drawdown_value: "$850.00",
            max_drawdown_pct: "8.50%",
            total_trades: "56",
            win_rate: "54.20%",
            profit_factor: "1.65",
          }
        : null,
    };

    const chat: Chat = {
      id: "thread-1",
      threadId: "thread-1",
      title: "EMA Strategy",
      dateGroup: "Today",
      messages: [
        { type: "user", timestamp: "11:59 AM" },
        message,
      ],
      createdAt: new Date().toISOString(),
    };

    return { chat, message };
  };

  it("renders 'ignores trading costs' warning banner when code lacks commission & slippage", () => {
    const { chat, message } = createMockChat(`
      //@version=6
      strategy("No Cost Strategy", overlay=true)
      if ta.crossover(close, ta.sma(close, 20))
          strategy.entry("Long", strategy.long)
    `);

    render(
      <StrategyWorkspacePane
        activeChat={chat}
        selectedMessage={message}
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
      />
    );

    expect(screen.getByText("This backtest ignores trading costs")).toBeInTheDocument();
    expect(screen.getByText("Re-run with realistic costs")).toBeInTheDocument();
    expect(screen.getByText("Set my own costs")).toBeInTheDocument();
  });

  it("calls onRerunWithCosts with suggested costs when 'Re-run with realistic costs' is clicked", () => {
    const { chat, message } = createMockChat(`
      //@version=6
      strategy("No Cost Strategy", overlay=true)
    `);
    const onRerunWithCosts = jest.fn();
    const setRealisticCosts = jest.fn();

    render(
      <StrategyWorkspacePane
        activeChat={chat}
        selectedMessage={message}
        selectedVersionNumber={1}
        assistantLoading={false}
        generationStatus={defaultGenStatus}
        showCodeView={false}
        setShowCodeView={jest.fn()}
        realisticCosts={false}
        setRealisticCosts={setRealisticCosts}
        showCopyGuide={false}
        setShowCopyGuide={jest.fn()}
        onCopyCode={jest.fn()}
        codeCopied={false}
        setZoomedImage={jest.fn()}
        onRerunWithCosts={onRerunWithCosts}
      />
    );

    const rerunBtn = screen.getByText("Re-run with realistic costs");
    fireEvent.click(rerunBtn);

    expect(onRerunWithCosts).toHaveBeenCalledWith("0.1%", "1 tick");
    expect(setRealisticCosts).toHaveBeenCalledWith(true);
  });

  it("opens custom cost inputs when 'Set my own costs' is clicked and submits custom values", () => {
    const { chat, message } = createMockChat(`
      //@version=6
      strategy("No Cost Strategy", overlay=true)
    `);
    const onRerunWithCosts = jest.fn();

    render(
      <StrategyWorkspacePane
        activeChat={chat}
        selectedMessage={message}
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
        onRerunWithCosts={onRerunWithCosts}
      />
    );

    // Open custom cost form
    fireEvent.click(screen.getByText("Set my own costs"));

    expect(screen.getByText("Configure custom trading costs")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("0.1")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("1")).toBeInTheDocument();

    // Change commission to 0.05% and slippage to 3 ticks
    const commissionInput = screen.getByPlaceholderText("0.1");
    const slippageInput = screen.getByPlaceholderText("1");

    fireEvent.change(commissionInput, { target: { value: "0.05" } });
    fireEvent.change(slippageInput, { target: { value: "3" } });

    // Click "Re-run with custom costs"
    fireEvent.click(screen.getByText("Re-run with custom costs"));

    expect(onRerunWithCosts).toHaveBeenCalledWith("0.05%", "3 ticks");
  });

  it("supports switching commission type to cash ($)", () => {
    const { chat, message } = createMockChat(`
      //@version=6
      strategy("No Cost Strategy", overlay=true)
    `);
    const onRerunWithCosts = jest.fn();

    render(
      <StrategyWorkspacePane
        activeChat={chat}
        selectedMessage={message}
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
        onRerunWithCosts={onRerunWithCosts}
      />
    );

    fireEvent.click(screen.getByText("Set my own costs"));

    // Click '$' button
    const dollarBtn = screen.getByText("$");
    fireEvent.click(dollarBtn);

    const commissionInput = screen.getByPlaceholderText("0.1");
    fireEvent.change(commissionInput, { target: { value: "2.5" } });

    fireEvent.click(screen.getByText("Re-run with custom costs"));

    expect(onRerunWithCosts).toHaveBeenCalledWith("$2.5", "1 tick");
  });

  it("populates inputs using quick presets", () => {
    const { chat, message } = createMockChat(`
      //@version=6
      strategy("No Cost Strategy", overlay=true)
    `);

    render(
      <StrategyWorkspacePane
        activeChat={chat}
        selectedMessage={message}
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
      />
    );

    fireEvent.click(screen.getByText("Set my own costs"));

    // Click Maker preset
    fireEvent.click(screen.getByText(/Low-fee \/ Maker/));

    const commissionInput = screen.getByPlaceholderText("0.1") as HTMLInputElement;
    expect(commissionInput.value).toBe("0.04");
  });

  it("allows cancelling custom cost inputs to return to banner buttons", () => {
    const { chat, message } = createMockChat(`
      //@version=6
      strategy("No Cost Strategy", overlay=true)
    `);

    render(
      <StrategyWorkspacePane
        activeChat={chat}
        selectedMessage={message}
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
      />
    );

    fireEvent.click(screen.getByText("Set my own costs"));
    expect(screen.getByText("Configure custom trading costs")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Cancel"));
    expect(screen.queryByText("Configure custom trading costs")).not.toBeInTheDocument();
    expect(screen.getByText("Re-run with realistic costs")).toBeInTheDocument();
  });

  it("renders realistic costs included banner and allows rerun without costs", () => {
    const { chat, message } = createMockChat(`
      //@version=6
      strategy("Cost Strategy", overlay=true, commission_type=strategy.commission.percent, commission_value=0.1, slippage=1)
    `);
    const onRerunWithoutCosts = jest.fn();
    const setRealisticCosts = jest.fn();

    render(
      <StrategyWorkspacePane
        activeChat={chat}
        selectedMessage={message}
        selectedVersionNumber={1}
        assistantLoading={false}
        generationStatus={defaultGenStatus}
        showCodeView={false}
        setShowCodeView={jest.fn()}
        realisticCosts={true}
        setRealisticCosts={setRealisticCosts}
        showCopyGuide={false}
        setShowCopyGuide={jest.fn()}
        onCopyCode={jest.fn()}
        codeCopied={false}
        setZoomedImage={jest.fn()}
        onRerunWithoutCosts={onRerunWithoutCosts}
      />
    );

    expect(screen.getByText(/Realistic trading costs included/)).toBeInTheDocument();
    expect(screen.getByText("Show result without costs")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Show result without costs"));
    expect(onRerunWithoutCosts).toHaveBeenCalled();
    expect(setRealisticCosts).toHaveBeenCalledWith(false);
  });

  it("extractStrategyParams preserves custom commission and slippage values", () => {
    const code = `
      //@version=6
      strategy("Custom", overlay=true, commission_type=strategy.commission.percent, commission_value=0.05, slippage=3)
    `;
    const params = extractStrategyParams(code, true);
    expect(params.hasTradingCosts).toBe(true);
    expect(params.commissionText).toBe("0.05%");
    expect(params.slippageText).toBe("3 ticks");
  });
});
