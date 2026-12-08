import React from "react";
import { render, screen, fireEvent } from "../../../src/test-utils/test-utils";
import { OnboardingShell } from "../components/OnboardingShell";
import { OnboardingContinueButton } from "../components/OnboardingContinueButton";
import { useOnboardingStore } from "../stores/onboardingStore";

jest.mock("lucide-react", () => {
  return new Proxy(
    {},
    {
      get: (_target, prop) => {
        const MockIcon = (props: React.SVGProps<SVGSVGElement>) => (
          <svg data-testid={String(prop)} {...props} />
        );
        MockIcon.displayName = String(prop);
        return MockIcon;
      },
    },
  );
});

jest.mock("react-icons/fi", () => {
  return new Proxy(
    {},
    {
      get: (_target, prop) => {
        const MockIcon = (props: React.SVGProps<SVGSVGElement>) => (
          <svg data-testid={String(prop)} {...props} />
        );
        MockIcon.displayName = String(prop);
        return MockIcon;
      },
    },
  );
});

describe("Onboarding Redesign UI", () => {
  beforeEach(() => {
    useOnboardingStore.getState().reset();
  });

  it("renders OnboardingShell with top header, logo, and step badge", () => {
    render(<OnboardingShell />);

    // Branding in top header
    expect(screen.getByText("PineGen AI")).toBeInTheDocument();

    // Step badge
    expect(screen.getByText(/Step 1 of 6/i)).toBeInTheDocument();

    // First question heading
    expect(
      screen.getByText("How did you hear about PineGen AI?"),
    ).toBeInTheDocument();
  });

  it("navigates forward and displays the Back button and Skip button on step > 0", () => {
    render(<OnboardingShell />);

    // Step 0: click Google to select
    const googleOption = screen.getByText("Google");
    fireEvent.click(googleOption);

    // Click Continue to go to step 1
    const continueBtn = screen.getByText("Continue");
    fireEvent.click(continueBtn);

    // Now step 1 is active (Markets)
    expect(
      screen.getByText("Which markets do you usually trade?"),
    ).toBeInTheDocument();
    expect(screen.getByText(/Step 2 of 6/i)).toBeInTheDocument();

    // Back button and Skip button are now present
    expect(screen.getByText("Back")).toBeInTheDocument();
    expect(screen.getByText("Skip")).toBeInTheDocument();

    // Click Back to return to step 0
    const backBtn = screen.getByText("Back");
    fireEvent.click(backBtn);
    expect(
      screen.getByText("How did you hear about PineGen AI?"),
    ).toBeInTheDocument();
  });

  it("renders ContinueButton with dashboard colors and disabled state when incomplete", () => {
    useOnboardingStore.getState().goToStep(3); // TradingExperience step
    render(<OnboardingContinueButton />);

    const button = screen.getByRole("button");
    // Disabled initially because no trading experience is selected
    expect(button).toBeDisabled();
    expect(button.className).toContain("bg-[#15191f]");
  });
});
