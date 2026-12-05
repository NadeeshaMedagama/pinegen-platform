import { render, screen } from "@/src/test-utils/test-utils";
import ShinyButton from "../ShinyButton";

describe("ShinyButton", () => {
  it("renders without crashing", () => {
    render(<ShinyButton href="/test" label="Test Button" />);
    expect(screen.getByText("Test Button")).toBeInTheDocument();
  });

  it("renders with correct href", () => {
    render(<ShinyButton href="/trial" label="Generate Code" />);
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "/trial");
  });

  it("displays the correct label", () => {
    render(<ShinyButton href="/test" label="Click Me" />);
    expect(screen.getByText("Click Me")).toBeInTheDocument();
  });

  it("renders as a link element", () => {
    render(<ShinyButton href="/test" label="Test" />);
    const link = screen.getByRole("link");
    expect(link).toBeInTheDocument();
  });

  it("has correct CSS classes for styling", () => {
    const { container } = render(
      <ShinyButton href="/test" label="Test" />
    );
    const link = container.querySelector("a");
    expect(link).toHaveClass("relative", "inline-block");
  });

  it("handles different href values", () => {
    const { rerender } = render(
      <ShinyButton href="/page1" label="Page 1" />
    );
    expect(screen.getByRole("link")).toHaveAttribute("href", "/page1");

    rerender(<ShinyButton href="/page2" label="Page 2" />);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/page2");
  });

  it("handles different label values", () => {
    const { rerender } = render(
      <ShinyButton href="/test" label="Label 1" />
    );
    expect(screen.getByText("Label 1")).toBeInTheDocument();

    rerender(<ShinyButton href="/test" label="Label 2" />);
    expect(screen.getByText("Label 2")).toBeInTheDocument();
  });

  it("is hidden on mobile (lg:flex)", () => {
    const { container } = render(
      <ShinyButton href="/test" label="Test" />
    );
    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper).toHaveClass("hidden", "lg:flex");
  });
});

