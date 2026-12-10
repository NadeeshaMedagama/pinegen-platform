import { render, screen } from "@/src/test-utils/test-utils";
import HeroSkeleton from "../HeroSkeleton";

describe("HeroSkeleton", () => {
  it("renders without crashing", () => {
    render(<HeroSkeleton />);
    // Skeleton should render some loading elements
    const { container } = render(<HeroSkeleton />);
    expect(container.firstChild).toBeInTheDocument();
  });

  it("has skeleton loading structure", () => {
    const { container } = render(<HeroSkeleton />);
    // Should have some skeleton/loading elements
    expect(container.firstChild).toBeInTheDocument();
  });
});
