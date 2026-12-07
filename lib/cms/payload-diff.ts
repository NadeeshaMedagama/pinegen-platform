function stableJson(value: unknown): string {
  return JSON.stringify(value);
}

export function diffCmsPayload(
  before: Record<string, unknown>,
  after: Record<string, unknown>,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};

  for (const [key, nextValue] of Object.entries(after)) {
    if (stableJson(before[key]) !== stableJson(nextValue)) {
      out[key] = nextValue;
    }
  }

  return out;
}

export function hasCmsPayloadChanges(payload: Record<string, unknown>): boolean {
  return Object.keys(payload).length > 0;
}
