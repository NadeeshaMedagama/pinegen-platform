import {
  INPUT_LINE_HEIGHT,
  MIN_MULTI_ROW_LINES,
  MAX_TEXTAREA_HEIGHT,
} from "./constants";

let sharedTempDiv: HTMLDivElement | null = null;
let cachedWidth = 0;
let cachedLineHeight = 24;
let cachedPaddingTop = 0;
let cachedPaddingBottom = 0;

/**
 * Checks if input text exceeds one row and calculates appropriate textarea height
 * @param text - The text to check
 * @param textarea - The textarea element to measure against
 * @param setShowMultiRowInput - Function to set multi-row input visibility
 * @param showMultiRowInputRef - Ref to track current state
 * @param setTextareaHeight - Function to set textarea height
 */
export const checkInputRows = (
  text: string,
  textarea: HTMLTextAreaElement | null,
  setShowMultiRowInput: (show: boolean) => void,
  showMultiRowInputRef: React.MutableRefObject<boolean>,
  setTextareaHeight: (height: number) => void
) => {
  if (!textarea) return;

  // Reset to single row if input is empty
  if (!text.trim()) {
    if (showMultiRowInputRef.current) {
      setShowMultiRowInput(false);
      showMultiRowInputRef.current = false;
    }
    return;
  }

  if (typeof document === "undefined") return;

  if (!sharedTempDiv) {
    sharedTempDiv = document.createElement("div");
    document.body.appendChild(sharedTempDiv);
  }

  const currentWidth = textarea.offsetWidth;
  if (currentWidth !== cachedWidth || cachedWidth === 0) {
    const computedStyle = window.getComputedStyle(textarea);
    cachedWidth = currentWidth;

    // Copy relevant styles from textarea
    sharedTempDiv.style.cssText = `
        position: absolute;
        visibility: hidden;
        white-space: pre-wrap;
        word-wrap: break-word;
        width: ${currentWidth}px;
        font-family: ${computedStyle.fontFamily};
        font-size: ${computedStyle.fontSize};
        font-weight: ${computedStyle.fontWeight};
        line-height: ${computedStyle.lineHeight};
        letter-spacing: ${computedStyle.letterSpacing};
        word-wrap: ${computedStyle.wordWrap};
        white-space: pre-wrap;
        padding: ${computedStyle.paddingTop} ${computedStyle.paddingRight} ${computedStyle.paddingBottom} ${computedStyle.paddingLeft};
        box-sizing: border-box;
      `;

    const lineHeightStr = computedStyle.lineHeight;
    cachedLineHeight =
      lineHeightStr === "normal"
        ? parseFloat(computedStyle.fontSize) * 1.2
        : parseFloat(lineHeightStr);
    cachedPaddingTop = parseFloat(computedStyle.paddingTop) || 0;
    cachedPaddingBottom = parseFloat(computedStyle.paddingBottom) || 0;
  }

  sharedTempDiv.textContent = text;

  const lineHeight = cachedLineHeight || 24;
  const textHeight = sharedTempDiv.offsetHeight;
  const contentHeight = textHeight - cachedPaddingTop - cachedPaddingBottom;
  const numberOfLines = Math.ceil(contentHeight / lineHeight);

  // Add hysteresis to prevent flickering between single and multi-row states.
  // Because the multi-row textarea is wider, text that takes 3 lines in the narrow
  // single-row textarea might only take 2 lines in the wide multi-row textarea.
  let shouldShowMultiRow = false;
  if (showMultiRowInputRef.current) {
    // If currently in multi-row (wide), only switch back if it drops to 1 line
    shouldShowMultiRow = numberOfLines > 1;
  } else {
    // If currently in single-row (narrow), switch to multi-row if > 2 lines
    shouldShowMultiRow = numberOfLines > 2;
  }

  if (showMultiRowInputRef.current !== shouldShowMultiRow) {
    setShowMultiRowInput(shouldShowMultiRow);
    showMultiRowInputRef.current = shouldShowMultiRow;
  }

  // Calculate dynamic height based on number of lines
  if (shouldShowMultiRow) {
    // Minimum MIN_MULTI_ROW_LINES (72px), Maximum MAX_MULTI_ROW_LINES (192px)
    const calculatedHeight = Math.min(
      Math.max(numberOfLines, MIN_MULTI_ROW_LINES) * INPUT_LINE_HEIGHT,
      MAX_TEXTAREA_HEIGHT,
    );
    setTextareaHeight(calculatedHeight);
  }
};

/**
 * Simplifies a prompt for retry after compilation/generation failures
 * Strips duplicate whitespace, caps long code blocks, and trims length
 */
export function simplifyPromptForRetry(prompt: string): string {
  const cleaned = String(prompt || "")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();

  if (!cleaned) return "";

  // Trim very large code blocks / logs to avoid immediate re-failure
  const withoutHugeBlocks = cleaned.replace(
    /```[\s\S]*?```/g,
    (block: string) => (block.length > 800 ? "```…```" : block),
  );

  // Cap overall length so the retry is materially simpler.
  const MAX = 1200;
  if (withoutHugeBlocks.length <= MAX) return withoutHugeBlocks;
  return withoutHugeBlocks.slice(0, MAX).trimEnd() + "…";
}

