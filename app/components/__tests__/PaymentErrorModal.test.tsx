import React from "react";
import { fireEvent, render, screen } from "../../../src/test-utils/test-utils";
import { PaymentErrorModal } from "../PaymentErrorModal";

jest.mock("lucide-react", () => ({
  CircleAlert: (props: React.SVGProps<SVGSVGElement>) => (
    <svg aria-hidden {...props} />
  ),
  X: (props: React.SVGProps<SVGSVGElement>) => <svg {...props} />,
}));

jest.mock("@/app/lib/useLocalizedRoute", () => ({
  useLocalizedRoute: () => ({
    getLocalizedRoute: (path: string) => path,
  }),
}));

describe("PaymentErrorModal", () => {
  it("calls only secondaryAction when Try again has a custom handler", () => {
    const onDismiss = jest.fn();
    const onSecondary = jest.fn();

    render(
      <PaymentErrorModal
        message="Payment failed"
        onDismiss={onDismiss}
        secondaryAction={{ label: "Retry activation", onClick: onSecondary }}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(onSecondary).toHaveBeenCalledTimes(1);
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it("falls back to onDismiss when no secondaryAction is provided", () => {
    const onDismiss = jest.fn();

    render(
      <PaymentErrorModal message="Payment failed" onDismiss={onDismiss} />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
