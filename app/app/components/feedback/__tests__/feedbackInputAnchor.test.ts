import {
  FEEDBACK_INPUT_GAP_PX,
  getFeedbackAnchorBottom,
} from "../feedbackInputAnchor";

describe("feedbackInputAnchor", () => {
  it("positions feedback above the measured input area with a gap", () => {
    expect(getFeedbackAnchorBottom(180)).toBe(180 + FEEDBACK_INPUT_GAP_PX);
  });

  it("never returns a negative bottom offset", () => {
    expect(getFeedbackAnchorBottom(-20)).toBe(0);
  });
});
