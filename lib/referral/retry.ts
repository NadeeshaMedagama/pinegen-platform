const DEFAULT_DELAYS_MS = [0, 150, 500];

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function runWithRetry<T>(
  fn: () => Promise<T>,
  options?: { delaysMs?: number[]; label?: string },
): Promise<T> {
  const delays = options?.delaysMs ?? DEFAULT_DELAYS_MS;
  let lastError: unknown;

  for (let i = 0; i < delays.length; i++) {
    if (delays[i] > 0) await sleep(delays[i]);
    try {
      return await fn();
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error(
        options?.label
          ? `${options.label} failed after ${delays.length} attempts`
          : `Operation failed after ${delays.length} attempts`,
      );
}
