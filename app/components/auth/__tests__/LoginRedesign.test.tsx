import React from "react";
import { render, screen } from "@/src/test-utils/test-utils";
import LoginPage from "@/app/login/page";

let mockSearchParams = new URLSearchParams();

jest.mock("next/navigation", () => ({
  useSearchParams: () => mockSearchParams,
  usePathname: () => "/login",
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
  }),
}));

jest.mock("@/app/utils/config", () => ({
  __esModule: true,
  default: () => ({
    GOOGLE_CLIENT_ID: "test-google-client-id",
    MAIN_DOMAIN: "https://www.pinegen.ai",
  }),
}));

describe("LoginPage redesign", () => {
  beforeEach(() => {
    mockSearchParams = new URLSearchParams();
    localStorage.clear();
  });

  it("renders the redesigned layout without the saved idea box when no chat was entered", () => {
    render(<LoginPage />);

    expect(
      screen.getByRole("heading", {
        name: /Sign up and we’ll build your idea right away/i,
      }),
    ).toBeInTheDocument();

    expect(screen.queryByTestId("saved-idea-card")).not.toBeInTheDocument();
    expect(screen.queryByText(/YOUR IDEA · SAVED/i)).not.toBeInTheDocument();

    expect(screen.getByText("5 free credits")).toBeInTheDocument();
    expect(
      screen.getByText("Pine Script v6, checked to compile"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Backtest result in about a minute"),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("heading", { name: "Create your free account" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Continue with Google")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Email address")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Sign up and build my idea" }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Already have an account\?/i)).not.toBeInTheDocument();
  });

  it("shows the YOUR IDEA · SAVED card when an unauthenticated user entered a chat on the homepage", () => {
    localStorage.setItem(
      "pendingAppPrompt",
      "Build a moving average crossover system",
    );

    render(<LoginPage />);

    expect(screen.getByTestId("saved-idea-card")).toBeInTheDocument();
    expect(screen.getByText("YOUR IDEA · SAVED")).toBeInTheDocument();
    expect(
      screen.getByText("Build a moving average crossover system"),
    ).toBeInTheDocument();
  });
});
