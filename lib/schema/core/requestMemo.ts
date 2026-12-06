import * as React from "react";

/** The shape of React's cache(): it memoizes a function for the length of one server request. */
export type CacheFunction = <Args extends unknown[], Result>(fn: (...args: Args) => Result) => (...args: Args) => Result;

/**
 * Builds a memoizer from an optional cache function. Without one, the function is returned unchanged.
 * Spec A11: the root react package is 18.3.1 and has no cache export; Next's server runtime ships its own React.
 */
export function createRequestMemo(cache?: CacheFunction): CacheFunction {
  return (fn) => (typeof cache === "function" ? cache(fn) : fn);
}

/** React.cache() when it exists (server components), otherwise the plain function (tests, client bundles). */
export const requestMemo: CacheFunction = createRequestMemo((React as unknown as { cache?: CacheFunction }).cache);
