import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { UpgradePlanModal } from "../UpgradePlanModal";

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

jest.mock("lucide-react", () => ({
  X: () => <div data-testid="x-icon" />,
  ArrowUpRight: () => <div data-testid="arrow-up-right-icon" />,
  Trash2: () => <div data-testid="trash2-icon" />,
  Sparkles: () => <div data-testid="sparkles-icon" />,
}));

describe("UpgradePlanModal - Free User No Dead End Flow", () => {
  it("renders the free plan guidance with strategy name and actions", () => {
    const handleContinue = jest.fn();
    const handleUpgrade = jest.fn();
    const handleClose = jest.fn();

    render(
      <UpgradePlanModal
        showModal={true}
        setShowModal={handleClose}
        threadLimitPlan="hobby"
        currentStrategyName="Moving average crossover"
        onContinueInStrategy={handleContinue}
        onUpgrade={handleUpgrade}
      />
    );

    // Title
    expect(screen.getByText("Your free plan has 1 strategy")).toBeInTheDocument();

    // Body text mentioning active strategy
    expect(screen.getByText("Moving average crossover")).toBeInTheDocument();
    expect(
      screen.getByText(/Just type your next idea in the chat and we'll update it./i)
    ).toBeInTheDocument();

    // Primary button: Continue in this strategy / chat
    const continueBtn = screen.getByRole("button", {
      name: /continue in this (strategy|chat)/i,
    });
    expect(continueBtn).toBeInTheDocument();
    fireEvent.click(continueBtn);
    expect(handleContinue).toHaveBeenCalledTimes(1);

    // Secondary button: See Pro plans
    const proBtn = screen.getByRole("button", {
      name: /see pro plans · unlimited strategies/i,
    });
    expect(proBtn).toBeInTheDocument();
    fireEvent.click(proBtn);
    expect(handleUpgrade).toHaveBeenCalledTimes(1);
  });

  it("falls back gracefully when no active strategy name is provided", () => {
    render(
      <UpgradePlanModal
        showModal={true}
        setShowModal={jest.fn()}
        threadLimitPlan="free"
        onContinueInStrategy={jest.fn()}
        onUpgrade={jest.fn()}
      />
    );

    expect(screen.getByText("this strategy")).toBeInTheDocument();
  });

  it("renders the Pro feature modal when triggered by deleting a strategy", () => {
    const handleUpgrade = jest.fn();

    render(
      <UpgradePlanModal
        showModal={true}
        setShowModal={jest.fn()}
        threadLimitPlan="free"
        modalSource="delete"
        onUpgrade={handleUpgrade}
      />
    );

    // Title for delete action
    expect(screen.getByText("Delete is a Pro feature")).toBeInTheDocument();
    expect(
      screen.getByText(/Upgrade to Pro or Business to delete/i)
    ).toBeInTheDocument();

    const upgradeBtn = screen.getByRole("button", {
      name: /see pro plans/i,
    });
    expect(upgradeBtn).toBeInTheDocument();
    fireEvent.click(upgradeBtn);
    expect(handleUpgrade).toHaveBeenCalledTimes(1);
  });
});
