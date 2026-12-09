import { render, screen } from "@/src/test-utils/test-utils";
import LoadingAnimation from "../LoadingAnimation";

describe("LoadingAnimation", () => {
  it("renders without crashing", () => {
    render(<LoadingAnimation />);
    const dots = screen.getAllByRole("listitem");
    expect(dots.length).toBeGreaterThan(0);
  });

  it("renders three dots by default", () => {
    render(<LoadingAnimation />);
    const dots = screen.getAllByRole("listitem");
    expect(dots).toHaveLength(3);
  });

  it("renders with small size", () => {
    render(<LoadingAnimation size="small" />);
    const dots = screen.getAllByRole("listitem");
    expect(dots).toHaveLength(3);
    dots.forEach((dot) => {
      expect(dot).toHaveClass("dots");
    });
  });

  it("renders with medium size", () => {
    render(<LoadingAnimation size="medium" />);
    const dots = screen.getAllByRole("listitem");
    expect(dots).toHaveLength(3);
  });

  it("renders with large size (default)", () => {
    render(<LoadingAnimation size="large" />);
    const dots = screen.getAllByRole("listitem");
    expect(dots).toHaveLength(3);
  });

  it("renders with custom color", () => {
    const { container } = render(<LoadingAnimation color="#FF0000" />);
    const dots = container.querySelectorAll(".dots");
    expect(dots.length).toBe(3);
  });

  it("has correct structure with loader div", () => {
    const { container } = render(<LoadingAnimation />);
    const loader = container.querySelector(".loader");
    expect(loader).toBeInTheDocument();
  });

  it("each dot has unique id", () => {
    render(<LoadingAnimation />);
    expect(document.getElementById("dot-1")).toBeInTheDocument();
    expect(document.getElementById("dot-2")).toBeInTheDocument();
    expect(document.getElementById("dot-3")).toBeInTheDocument();
  });

  it("applies correct size classes", () => {
    const { container, rerender } = render(
      <LoadingAnimation size="small" />
    );
    let wrapper = container.firstChild as HTMLElement;
    expect(wrapper.className).toContain("w-16");

    rerender(<LoadingAnimation size="medium" />);
    wrapper = container.firstChild as HTMLElement;
    expect(wrapper.className).toContain("w-20");

    rerender(<LoadingAnimation size="large" />);
    wrapper = container.firstChild as HTMLElement;
    expect(wrapper.className).toContain("w-24");
  });
});

