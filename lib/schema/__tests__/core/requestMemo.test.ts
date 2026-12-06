/** @jest-environment node */
import { createRequestMemo, requestMemo, type CacheFunction } from "@/lib/schema/core/requestMemo";

describe("requestMemo (spec: A11 React cache())", () => {
  it("returns the plain function when there is no cache", () => {
    const fn = (a: number) => a + 1;
    expect(createRequestMemo(undefined)(fn)).toBe(fn);
  });

  it("uses the cache function when there is one, and returns what it returns", () => {
    const received: unknown[] = [];
    const memoized = () => 42;
    const cache: CacheFunction = (fn) => {
      received.push(fn);
      return memoized as unknown as typeof fn;
    };
    const fn = () => 1;
    expect(createRequestMemo(cache)(fn)).toBe(memoized);
    expect(received).toEqual([fn]);
  });

  it("with a memoizing cache, the function runs once per argument list", () => {
    const memoizing = createRequestMemo((fn) => {
      const results = new Map<string, ReturnType<typeof fn>>();
      return (...args: Parameters<typeof fn>) => {
        const key = JSON.stringify(args);
        if (!results.has(key)) results.set(key, fn(...args));
        return results.get(key) as ReturnType<typeof fn>;
      };
    });
    const fn = jest.fn((a: number) => a * 2);
    const memo = memoizing(fn);
    expect([memo(2), memo(2), memo(3)]).toEqual([4, 4, 6]);
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it("the exported requestMemo works in this environment, with or without React's cache", () => {
    const fn = jest.fn(() => "value");
    expect(requestMemo(fn)()).toBe("value");
  });
});
