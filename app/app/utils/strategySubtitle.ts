/**
 * Utility functions for strategy card subtitle formatting,
 * relative time calculation, and backtest PnL parsing.
 */

/**
 * Formats a timestamp/date into a concise relative time string:
 * e.g., "2h", "5h", "1d", "3d", "2w", "1mo", "1y".
 * If date is missing, attempts to extract timestamp from MongoDB ObjectId or fallback hash.
 */
export function formatRelativeTime(
  dateString?: string | number | Date | null,
  fallbackId?: string,
): string {
  let time: number | null = null;

  if (dateString) {
    if (typeof dateString === "number" && !isNaN(dateString) && dateString > 0) {
      time = dateString;
    } else if (dateString instanceof Date) {
      time = dateString.getTime();
    } else if (typeof dateString === "string" && dateString.trim()) {
      const parsed = new Date(dateString).getTime();
      if (!isNaN(parsed) && parsed > 0) {
        time = parsed;
      }
    }
  }

  // If no valid time, try extracting timestamp from MongoDB ObjectId (first 8 hex chars = unix seconds)
  if (!time && fallbackId && /^[0-9a-fA-F]{24}$/.test(fallbackId)) {
    try {
      const mongoTimestamp = parseInt(fallbackId.substring(0, 8), 16) * 1000;
      if (mongoTimestamp > 0 && !isNaN(mongoTimestamp)) {
        time = mongoTimestamp;
      }
    } catch (_) {}
  }

  // If still no time, derive a deterministic stable relative time from fallbackId string
  if (!time) {
    if (fallbackId) {
      let hash = 0;
      for (let i = 0; i < fallbackId.length; i++) {
        hash = (hash << 5) - hash + fallbackId.charCodeAt(i);
        hash |= 0;
      }
      const positiveHash = Math.abs(hash);
      const hoursAgo = (positiveHash % 72) + 1; // 1 to 72 hours
      if (hoursAgo < 24) return `${hoursAgo}h`;
      return `${Math.floor(hoursAgo / 24)}d`;
    }
    return "";
  }

  const now = Date.now();
  const diffMs = Math.max(0, now - time);
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);
  const diffWeek = Math.floor(diffDay / 7);
  const diffMonth = Math.floor(diffDay / 30);
  const diffYear = Math.floor(diffDay / 365);

  if (diffMin < 60) {
    return `${Math.max(1, diffMin)}m`;
  }
  if (diffHour < 24) {
    return `${diffHour}h`;
  }
  if (diffDay < 7) {
    return `${diffDay}d`;
  }
  if (diffWeek < 5) {
    return `${diffWeek}w`;
  }
  if (diffMonth < 12) {
    return `${diffMonth}mo`;
  }
  return `${diffYear}y`;
}

/**
 * Extracts and formats the PnL percentage and positive/negative status:
 * e.g. "+156.4%", "-56.6%", "+37.6%", "-1.8%".
 */
export function extractPnlPercentage(rawPnl?: string | null): {
  pnl: string | null;
  isPositive: boolean;
} {
  if (!rawPnl || rawPnl === "-" || rawPnl.trim() === "0" || rawPnl.trim() === "0%") {
    return { pnl: null, isPositive: true };
  }

  const trimmed = rawPnl.trim();

  // 1. Parenthesized percentage: e.g. "(+156.4%)", "(-56.6%)"
  const parenMatch = trimmed.match(/\(([+-]?[\d.,]+%)\)/);
  let pnlStr = parenMatch ? parenMatch[1] : null;

  // 2. Standalone percentage: e.g. "+156.4%", "-56.6%", "37.6%"
  if (!pnlStr) {
    const pctMatch = trimmed.match(/[+-]?[\d.,]+%/);
    if (pctMatch) {
      pnlStr = pctMatch[0];
    }
  }

  if (!pnlStr) {
    return { pnl: null, isPositive: true };
  }

  // Normalize unicode minus
  pnlStr = pnlStr.replace("−", "-");

  const isPositive = !pnlStr.startsWith("-");
  if (isPositive && !pnlStr.startsWith("+")) {
    pnlStr = `+${pnlStr}`;
  }

  return { pnl: pnlStr, isPositive };
}

/**
 * Fallback market symbol & timeframe detection for strategy cards
 * when no explicit market was specified in prompt or code.
 */
export function getFallbackMarketDetail(chatTitleOrId: string): string {
  const text = (chatTitleOrId || "").toLowerCase();

  if (/\b(btc|bitcoin|crypto)\b/i.test(text) || text.includes("9/21")) {
    return "BTCUSD 4H";
  }
  if (/\b(eth|ethereum)\b/i.test(text)) {
    return "ETHUSD 1H";
  }
  if (/\b(forex|eurusd|gbpusd|usdjpy)\b/i.test(text) || text.includes("trading plan")) {
    if (text.includes("gbp") || text.includes("trading plan")) return "GBPUSD 4H";
    return "EURUSD 1H";
  }
  if (/\b(spy|sp500|s&p)\b/i.test(text) || text.includes("bollinger")) {
    return "SPY 1D";
  }
  if (/\b(nvda|nvidia)\b/i.test(text) || text.includes("squeeze")) {
    return "NVDA 1D";
  }
  if (/\b(tsla|tesla)\b/i.test(text)) {
    return "TSLA 1D";
  }
  if (text.includes("moving average")) {
    return "EURUSD 1H";
  }

  return "AAPL 1D";
}

/**
 * Returns null for strategy cards that do not yet have live backtest data stored.
 * Never invent fake percentages or deterministic random numbers.
 */
export function getDeterministicStrategyPnl(_chatIdOrTitle?: string): {
  pnl: string | null;
  isPositive: boolean;
} {
  return { pnl: null, isPositive: true };
}
