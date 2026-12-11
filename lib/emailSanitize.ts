const SAFE_EMAIL_HREF_FALLBACK = "https://www.pinegen.ai";

/** Escape text for safe inclusion in HTML email bodies. */
export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Escape and allow only http(s) or same-site relative paths in href attributes. */
export function sanitizeEmailHref(
  url: string,
  fallback = SAFE_EMAIL_HREF_FALLBACK,
): string {
  const trimmed = url.trim();
  if (!trimmed) return escapeHtml(fallback);

  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return escapeHtml(trimmed);
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return escapeHtml(fallback);
    }
    return escapeHtml(parsed.toString());
  } catch {
    return escapeHtml(fallback);
  }
}

/** Prevent email header injection via display names in subjects. */
export function sanitizeEmailSubjectLine(text: string, maxLength = 200): string {
  return text
    .replace(/[\x00-\x1f\x7f]/g, " ")
    .replace(/[\r\n]+/g, " ")
    .trim()
    .slice(0, maxLength);
}
