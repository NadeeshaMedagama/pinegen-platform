import React from "react";
import { render, screen, fireEvent } from "@/src/test-utils/test-utils";
import { PromptTypeSelector, PROMPT_TYPE_OPTIONS } from "../PromptTypeSelector";

describe("PromptTypeSelector", () => {
  const defaultProps = {
    value: "code" as const,
    onChange: jest.fn(),
    isMobile: false,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders without crashing", () => {
    render(<PromptTypeSelector {...defaultProps} />);
    expect(screen.getByLabelText(/Select prompt type/i)).toBeInTheDocument();
  });

  it("displays the current selected value", () => {
    render(<PromptTypeSelector {...defaultProps} value="code" />);
    const codeElements = screen.getAllByText("Code");
    expect(codeElements.length).toBeGreaterThan(0);
  });

  it("displays correct label for each prompt type", () => {
    const { rerender } = render(
      <PromptTypeSelector {...defaultProps} value="code" />
    );
    expect(screen.getAllByText("Code").length).toBeGreaterThan(0);

    rerender(<PromptTypeSelector {...defaultProps} value="fix" />);
    expect(screen.getAllByText("Fix").length).toBeGreaterThan(0);

    rerender(<PromptTypeSelector {...defaultProps} value="explain" />);
    expect(screen.getAllByText("Explain").length).toBeGreaterThan(0);

    rerender(<PromptTypeSelector {...defaultProps} value="ask" />);
    expect(screen.getAllByText("Ask").length).toBeGreaterThan(0);

    rerender(<PromptTypeSelector {...defaultProps} value="chat" />);
    expect(screen.getAllByText("Chat").length).toBeGreaterThan(0);
  });

  it("renders button with correct aria-label", () => {
    render(<PromptTypeSelector {...defaultProps} />);
    const button = screen.getByLabelText(/Select prompt type/i);
    expect(button).toBeInTheDocument();
  });

  it("applies disabled state when disabled prop is true", () => {
    render(<PromptTypeSelector {...defaultProps} disabled={true} />);
    const button = screen.getByLabelText(/Select prompt type/i);
    expect(button).toHaveClass("cursor-not-allowed", "opacity-50");
  });

  it("renders in mobile mode correctly", () => {
    render(<PromptTypeSelector {...defaultProps} isMobile={true} />);
    const button = screen.getByLabelText(/Select prompt type/i);
    expect(button).toHaveClass("h-7", "w-7");
  });

  it("renders in compact mode correctly", () => {
    render(<PromptTypeSelector {...defaultProps} compact={true} />);
    const button = screen.getByLabelText(/Select prompt type/i);
    expect(button).toHaveClass("min-h-[40px]");
  });

  it("renders with custom id", () => {
    render(<PromptTypeSelector {...defaultProps} id="custom-id" />);
    const button = screen.getByLabelText(/Select prompt type/i);
    expect(button).toHaveAttribute("id", "custom-id");
  });

  it("displays icon for selected prompt type", () => {
    render(<PromptTypeSelector {...defaultProps} value="code" />);
    // Icon should be present (mocked as svg)
    const button = screen.getByLabelText(/Select prompt type/i);
    expect(button.querySelector("svg")).toBeInTheDocument();
  });

  it("handles all prompt type options", () => {
    Object.keys(PROMPT_TYPE_OPTIONS).forEach((type) => {
      const { unmount } = render(
        <PromptTypeSelector
          {...defaultProps}
          value={type as keyof typeof PROMPT_TYPE_OPTIONS}
        />
      );
      const option =
        PROMPT_TYPE_OPTIONS[type as keyof typeof PROMPT_TYPE_OPTIONS];
      const elements = screen.getAllByText(option.label);
      expect(elements.length).toBeGreaterThan(0);
      unmount();
    });
  });

  it("applies correct styling based on selected option", () => {
    const { container } = render(
      <PromptTypeSelector {...defaultProps} value="code" />
    );
    const button = screen.getByLabelText(/Select prompt type/i);
    expect(button).toBeInTheDocument();
    // Button should have ring style applied (check if style attribute exists)
    const styleAttr = button.getAttribute("style");
    expect(styleAttr).toContain("--tw-ring-color");
  });
});
