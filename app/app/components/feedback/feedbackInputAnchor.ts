export const FEEDBACK_INPUT_GAP_PX = 12;
export const DEFAULT_INPUT_AREA_HEIGHT_PX = 150;

export function getFeedbackAnchorBottom(
  inputAreaHeight: number,
  gap = FEEDBACK_INPUT_GAP_PX,
): number {
  return Math.max(0, inputAreaHeight + gap);
}
