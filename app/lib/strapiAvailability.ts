/**
 * Strapi outage handling for content pages (posts, guides, authors).
 *
 * A content lookup has three outcomes:
 * - **found**: Strapi returned the record, so the page renders;
 * - **not found**: Strapi answered and has no such record (2xx without data, or a 4xx),
 *   so the page calls `notFound()` and answers HTTP 404;
 * - **unavailable**: the request failed (network error, timeout, 5xx or an unreadable body),
 *   so the lookup throws `StrapiUnavailableError`. Next.js then answers HTTP 500, which search
 *   engines treat as temporary and retry, instead of a 404 that tells them a real page is gone.
 */

export class StrapiUnavailableError extends Error {
  constructor(reason: string, options?: { cause?: unknown }) {
    super(`Strapi unavailable: ${reason}`, options);
    this.name = "StrapiUnavailableError";
  }
}

export function isStrapiUnavailableError(error: unknown): error is StrapiUnavailableError {
  return (
    error instanceof StrapiUnavailableError ||
    (error instanceof Error && error.name === "StrapiUnavailableError")
  );
}

function describe(error: unknown): string {
  if (error instanceof Error) {
    const cause = (error as { cause?: unknown }).cause;
    const causeText =
      cause instanceof Error ? `: ${cause.message}` : "";
    return `${error.message}${causeText}`;
  }
  return String(error);
}

/**
 * GET a Strapi URL and parse its JSON body.
 * @returns the parsed body for a 2xx answer, or `null` for a 4xx answer (nothing there)
 * @throws {StrapiUnavailableError} on a network error, timeout, 5xx answer or unreadable body
 */
export async function fetchStrapiJson(url: string, init?: RequestInit): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch (error) {
    throw new StrapiUnavailableError(`request failed (${describe(error)})`, { cause: error });
  }
  if (response.status >= 500) {
    throw new StrapiUnavailableError(`HTTP ${response.status}`);
  }
  if (!response.ok) return null;
  try {
    return await response.json();
  } catch (error) {
    throw new StrapiUnavailableError("unreadable JSON body", { cause: error });
  }
}
