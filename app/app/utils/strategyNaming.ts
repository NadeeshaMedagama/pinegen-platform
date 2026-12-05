/**
 * Utility functions for generating concise strategy titles, filenames,
 * and user prompt labels across the UI.
 */

/**
 * Normalizes user queries to prevent internal system instructions
 * from appearing as raw user prompts in the chat and version history.
 */
export function getDisplayUserPrompt(query?: string): string {
  const q = (query || "").trim();
  if (!q) return "";

  // 1. Indicator-to-strategy conversion internal prompt
  if (
    /^Convert (?:the following )?Pine Script (?:v\d+ )?(?:indicator|script|code)?\s*(?:in)?to a strategy/i.test(q) ||
    /^Convert (?:this )?(?:indicator )?(?:in)?to (?:a )?strategy/i.test(q)
  ) {
    return "Converted to a strategy";
  }

  // 2. Version restoration
  const restoreMatch = q.match(/^Restore version v?(\d+)/i);
  if (restoreMatch) {
    return `Restored version v${restoreMatch[1]}`;
  }

  // 3. Loosen entry rules
  if (/^Loosen the entry rules/i.test(q)) {
    return "Loosen entry rules";
  }

  // 4. Explain strategy rules
  if (/^Explain the strategy rules/i.test(q)) {
    return "Explain strategy rules";
  }

  // 5. Simplify logic
  if (/^Please simplify the strategy logic/i.test(q)) {
    return "Simplify strategy logic";
  }

  // 6. Retry prompt
  if (/^Please retry generating this strategy/i.test(q)) {
    return "Retry generation";
  }

  return q;
}

/**
 * Checks if a prompt is an internal system instruction.
 */
export function isInternalPrompt(query?: string): boolean {
  const q = (query || "").trim();
  if (!q) return false;
  return (
    /^Convert (?:the following )?Pine Script/i.test(q) ||
    /^Restore version v?\d+/i.test(q) ||
    /^Loosen the entry rules/i.test(q) ||
    /^Explain the strategy rules/i.test(q) ||
    /^Please simplify the strategy logic/i.test(q) ||
    /^Please retry generating this strategy/i.test(q)
  );
}

/**
 * Generates a concise human-readable strategy title (e.g. "9/21 EMA crossover").
 */
export function generateStrategyShortName(
  promptOrTitle?: string,
  code?: string,
): string {
  const text = (promptOrTitle || "").trim();

  // If code contains explicit strategy/indicator title, check it
  if (code) {
    const titleMatch = code.match(/(?:strategy|indicator)\s*\(\s*["']([^"']+)["']/i);
    if (titleMatch && titleMatch[1]) {
      const rawTitle = titleMatch[1].trim();
      // If code title is clean (e.g. "EMA Crossover Strategy" or "9/21 EMA Cross")
      if (rawTitle && !rawTitle.toLowerCase().includes("untitled")) {
        const cleaned = rawTitle
          .replace(/\s+(?:Strategy|Indicator|v\d+)\b/gi, "")
          .trim();
        if (cleaned.length > 0 && cleaned.length <= 28) {
          // Check for 9 and 21 EMA in code title
          if (/9.*21.*ema|ema.*9.*21/i.test(cleaned)) {
            return "9/21 EMA crossover";
          }
          return cleaned;
        }
      }
    }
  }

  if (!text || text.toLowerCase() === "new chat" || text.toLowerCase() === "untitled thread") {
    return "New strategy";
  }

  // Check for internal conversion prompt
  if (/^Convert (?:the following )?Pine Script/i.test(text)) {
    // If text mentions fast and slow or 9/21
    const emaNums = text.match(/\b(\d+)\s*(?:and|&|\/)\s*(\d+)\s*EMA/i) ||
      text.match(/\b(\d+)\s*EMA.*?\b(\d+)\s*EMA/i);
    if (emaNums) {
      return `${emaNums[1]}/${emaNums[2]} EMA crossover`;
    }
    return "Converted strategy";
  }

  // Detect 9 and 21 EMA crossover patterns (like "Buy when the 9 EMA crosses above the 21 EMA...")
  const emaMatch =
    text.match(/\b(\d+)\s*(?:day\s*)?EMA.*?(?:cross.*?above|cross.*?below|cross|crossover).*?\b(\d+)\s*(?:day\s*)?EMA/i) ||
    text.match(/\b(\d+)\s*(?:and|&|\/)\s*(\d+)\s*EMA/i) ||
    text.match(/\b(\d+)\s*EMA.*?\b(\d+)\s*EMA/i);

  if (emaMatch) {
    const fast = emaMatch[1];
    const slow = emaMatch[2];
    return `${fast}/${slow} EMA crossover`;
  }

  // Check for other EMA crossover patterns without specific numbers
  if (/\bEMA\b.*?\b(?:cross|crossover)\b/i.test(text) || /\b(?:cross|crossover)\b.*?\bEMA\b/i.test(text)) {
    return "EMA crossover";
  }

  // Bollinger Bands
  if (/Bollinger(?:\s*Bands?)?.*?(?:breakout|break|cross)/i.test(text)) {
    return "Bollinger Bands breakout";
  }
  if (/Bollinger(?:\s*Bands?)?/i.test(text)) {
    return "Bollinger Bands strategy";
  }

  // RSI
  if (/\bRSI\b.*?(?:divergence|div\b)/i.test(text)) {
    return "RSI divergence";
  }
  const rsiCrossMatch =
    text.match(/\bRSI\s*\(?(\d+)?\)?.*?(?:crossover|cross\b)/i) ||
    text.match(/(?:crossover|cross\b).*?\bRSI\s*\(?(\d+)?\)?/i);
  if (rsiCrossMatch) {
    const period = rsiCrossMatch[1] ? ` ${rsiCrossMatch[1]}` : "";
    return `RSI${period} Crossover`;
  }
  if (/\bRSI\b/i.test(text)) {
    return "RSI strategy";
  }

  // MACD
  if (/\bMACD\b.*?(?:histogram|hist\b)/i.test(text)) {
    return "MACD histogram strategy";
  }
  if (/\bMACD\b/i.test(text)) {
    return "MACD strategy";
  }

  // Supertrend
  if (/Supertrend/i.test(text)) {
    return "Supertrend strategy";
  }

  // VWAP
  if (/VWAP/i.test(text)) {
    return "VWAP breakout";
  }

  // ATR
  if (/\bATR\b/i.test(text)) {
    return "ATR trailing strategy";
  }

  // Clean conversational prefixes
  let cleaned = text
    .replace(/^(?:buy\s+when(?:\s+the)?|sell\s+when(?:\s+the)?|create\s+(?:a|an)|generate\s+(?:a|an)|build\s+(?:a|an)|i\s+want\s+(?:a|an)|please\s+(?:make|create|build))\s+/i, "")
    .replace(/\s+(?:and\s+sell\s+when|and\s+exit\s+when|with\s+(?:a|an)|on\s+the|for\s+the).*$/i, "")
    .replace(/[^\w\s/&-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (cleaned.length > 28) {
    const truncated = cleaned.slice(0, 28);
    const lastSpace = truncated.lastIndexOf(" ");
    cleaned = (lastSpace > 12 ? truncated.slice(0, lastSpace) : truncated).trim();
  }

  if (cleaned) {
    // Capitalize first letter
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  }

  return "Untitled strategy";
}

/**
 * Generates a clean snake_case Pine Script filename (e.g. "ema_9_21_cross.pine").
 */
export function generateStrategyFilename(
  promptOrTitle?: string,
  code?: string,
): string {
  const shortName = generateStrategyShortName(promptOrTitle, code);

  // Fast mapping for well-known short names
  const lower = shortName.toLowerCase();
  const emaMatch = lower.match(/(\d+)\/(\d+)\s*ema\s*crossover/);
  if (emaMatch) {
    return `ema_${emaMatch[1]}_${emaMatch[2]}_cross.pine`;
  }
  if (lower.includes("ema crossover") || lower.includes("ema cross")) {
    return "ema_crossover.pine";
  }
  if (lower.includes("bollinger") && lower.includes("breakout")) {
    return "bb_breakout.pine";
  }
  if (lower.includes("bollinger")) {
    return "bollinger_strategy.pine";
  }
  if (lower.includes("rsi divergence")) {
    return "rsi_divergence.pine";
  }
  if (lower.includes("rsi")) {
    return "rsi_strategy.pine";
  }
  if (lower.includes("macd histogram")) {
    return "macd_histogram.pine";
  }
  if (lower.includes("macd")) {
    return "macd_strategy.pine";
  }
  if (lower.includes("supertrend")) {
    return "supertrend_strategy.pine";
  }
  if (lower.includes("vwap")) {
    return "vwap_strategy.pine";
  }
  if (lower.includes("converted")) {
    return "converted_strategy.pine";
  }

  const slug = lower
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 20)
    .replace(/_+$/, "");

  return `${slug || "strategy"}.pine`;
}
