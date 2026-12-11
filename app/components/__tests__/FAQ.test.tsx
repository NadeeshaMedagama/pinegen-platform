import {
  render,
  screen,
  fireEvent,
  waitFor,
} from "../../../src/test-utils/test-utils";
import FAQ from "../FAQ";

// Note: framer-motion is mocked globally in jest.setup.js

describe("FAQ Component", () => {
  it("renders without crashing", () => {
    render(<FAQ />);
    expect(screen.getByText(/Frequently Asked Questions/i)).toBeInTheDocument();
  });

  it("renders all FAQ items", () => {
    render(<FAQ />);
    // Check for questions from mock translations
    expect(screen.getByText(/Do I need coding knowledge/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Can I create trading strategies/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Is it compatible with TradingView/i)
    ).toBeInTheDocument();
  });

  it("toggles FAQ item when clicked", async () => {
    render(<FAQ />);
    const firstQuestion = screen.getByText(/Do I need coding knowledge/i);
    const button = firstQuestion.closest("button");

    expect(button).toBeInTheDocument();
    expect(button).toHaveAttribute("aria-expanded", "false");

    // Click to open
    if (button) {
      fireEvent.click(button);
    }

    await waitFor(() => {
      expect(button).toHaveAttribute("aria-expanded", "true");
    });
  });

  it("closes FAQ item when clicked again", async () => {
    render(<FAQ />);
    const firstQuestion = screen.getByText(/Do I need coding knowledge/i);
    const button = firstQuestion.closest("button");

    if (button) {
      // Open
      fireEvent.click(button);

      await waitFor(() => {
        expect(button).toHaveAttribute("aria-expanded", "true");
      });

      // Close
      fireEvent.click(button);

      await waitFor(() => {
        expect(button).toHaveAttribute("aria-expanded", "false");
      });
    }
  });

  it("only allows one FAQ item to be open at a time (accordion)", async () => {
    render(<FAQ />);
    const questions = screen.getAllByRole("button");

    // Open first item
    fireEvent.click(questions[0]);
    await waitFor(() => {
      expect(questions[0]).toHaveAttribute("aria-expanded", "true");
    });

    // Open second item
    fireEvent.click(questions[1]);
    await waitFor(() => {
      expect(questions[1]).toHaveAttribute("aria-expanded", "true");
    });

    // First item should now be closed
    expect(questions[0]).toHaveAttribute("aria-expanded", "false");
    expect(questions[1]).toHaveAttribute("aria-expanded", "true");
  });

  it("renders with correct structure", () => {
    const { container } = render(<FAQ />);
    const section = container.querySelector("section");
    expect(section).toBeInTheDocument();
    expect(section).toHaveClass("py-20");
  });
});
