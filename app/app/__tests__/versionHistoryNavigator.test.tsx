import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom";
import {
  VersionHistoryNavigator,
  StrategyVersionItem,
} from "../components/chat/VersionHistoryNavigator";

describe("VersionHistoryNavigator (ChatGPT-style version navigation)", () => {
  const mockVersions: StrategyVersionItem[] = [
    {
      msgIndex: 0,
      versionNum: 1,
      label: "Initial RSI Strategy",
      changeNote: "Initial",
      pnl: "+15.2%",
    },
    {
      msgIndex: 2,
      versionNum: 2,
      label: "RSI Strategy with Stop Loss",
      changeNote: "Stop loss",
      pnl: "+32.4%",
    },
    {
      msgIndex: 4,
      versionNum: 3,
      label: "RSI Strategy with Realistic Costs",
      changeNote: "Added costs",
      pnl: "-4.1%",
    },
  ];

  it("renders nothing when versions array is empty", () => {
    const onSelect = jest.fn();
    const { container } = render(
      <VersionHistoryNavigator
        versions={[]}
        activeVersionNum={1}
        selectedVersionIndex={null}
        onSelectVersion={onSelect}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it("renders horizontal navigation lines for each version", () => {
    const onSelect = jest.fn();
    render(
      <VersionHistoryNavigator
        versions={mockVersions}
        activeVersionNum={3}
        selectedVersionIndex={null}
        onSelectVersion={onSelect}
      />
    );

    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(3);

    expect(buttons[0]).toHaveAttribute("aria-label", "Version 1: Initial");
    expect(buttons[1]).toHaveAttribute("aria-label", "Version 2: Stop loss");
    expect(buttons[2]).toHaveAttribute("aria-label", "Version 3 (Latest): Added costs");
  });

  it("marks the active/latest version with aria-current", () => {
    const onSelect = jest.fn();
    render(
      <VersionHistoryNavigator
        versions={mockVersions}
        activeVersionNum={3}
        selectedVersionIndex={null}
        onSelectVersion={onSelect}
      />
    );

    const buttons = screen.getAllByRole("button");
    // When selectedVersionIndex is null, latest (v3) is active
    expect(buttons[2]).toHaveAttribute("aria-current", "true");
    expect(buttons[0]).not.toHaveAttribute("aria-current");
  });

  it("marks a previously selected version with aria-current when viewing older version", () => {
    const onSelect = jest.fn();
    render(
      <VersionHistoryNavigator
        versions={mockVersions}
        activeVersionNum={1}
        selectedVersionIndex={0}
        onSelectVersion={onSelect}
      />
    );

    const buttons = screen.getAllByRole("button");
    expect(buttons[0]).toHaveAttribute("aria-current", "true");
    expect(buttons[2]).not.toHaveAttribute("aria-current");
  });

  it("shows rich tooltip on hover with version, change note, and PnL", () => {
    const onSelect = jest.fn();
    render(
      <VersionHistoryNavigator
        versions={mockVersions}
        activeVersionNum={3}
        selectedVersionIndex={null}
        onSelectVersion={onSelect}
      />
    );

    const buttons = screen.getAllByRole("button");

    // Hover v1
    fireEvent.mouseEnter(buttons[0]);
    expect(screen.getByRole("tooltip")).toBeInTheDocument();
    expect(screen.getByText("v1")).toBeInTheDocument();
    expect(screen.getByText("Initial")).toBeInTheDocument();
    expect(screen.getByText("+15.2%")).toBeInTheDocument();
    expect(screen.getByText("Click to view v1")).toBeInTheDocument();

    // Hover latest (v3)
    fireEvent.mouseEnter(buttons[2]);
    expect(screen.getByText("v3")).toBeInTheDocument();
    expect(screen.getByText("Latest")).toBeInTheDocument();
    expect(screen.getByText("Added costs")).toBeInTheDocument();
    expect(screen.getByText("-4.1%")).toBeInTheDocument();
    expect(screen.getByText("Currently active")).toBeInTheDocument();
  });

  it("calls onSelectVersion with the target msgIndex when a previous version is clicked", () => {
    const onSelect = jest.fn();
    render(
      <VersionHistoryNavigator
        versions={mockVersions}
        activeVersionNum={3}
        selectedVersionIndex={null}
        onSelectVersion={onSelect}
      />
    );

    const buttons = screen.getAllByRole("button");
    fireEvent.click(buttons[1]); // Version 2, msgIndex 2

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(2);
  });

  it("calls onSelectVersion with null when latest version is clicked to return to latest chat/code", () => {
    const onSelect = jest.fn();
    render(
      <VersionHistoryNavigator
        versions={mockVersions}
        activeVersionNum={1}
        selectedVersionIndex={0}
        onSelectVersion={onSelect}
      />
    );

    const buttons = screen.getAllByRole("button");
    fireEvent.click(buttons[2]); // Latest version

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(null);
  });
});
