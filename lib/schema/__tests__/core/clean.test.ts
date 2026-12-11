/** @jest-environment node */
import { clean, cleanObject } from "@/lib/schema/core/clean";

describe("clean (spec: A6.1 core/clean.ts)", () => {
  it.each([[undefined], [null], [""], ["   "], [[]], [{}], [Number.NaN], [Number.POSITIVE_INFINITY], [() => 1], [Symbol("x")]])(
    "removes %p",
    (value) => {
      expect(clean(value)).toBeUndefined();
    },
  );

  it("keeps 0, false and real text", () => {
    expect(clean(0)).toBe(0);
    expect(clean(false)).toBe(false);
    expect(clean("PineGen")).toBe("PineGen");
  });

  it("trims strings", () => {
    expect(clean("  a b  ")).toBe("a b");
  });

  it("cleans nested objects and arrays", () => {
    expect(
      clean({ a: "x", b: "", c: [1, "", null, { d: undefined, e: " " }], f: { g: [] }, h: 0, i: false, j: [{ k: "keep" }] }),
    ).toEqual({ a: "x", c: [1], h: 0, i: false, j: [{ k: "keep" }] });
  });

  it("removes an object that ends up empty, and an array that ends up empty", () => {
    expect(clean({ a: { b: { c: "" } }, d: [[], [""]] })).toBeUndefined();
  });

  it("does not change its input", () => {
    const input = { a: " x ", b: "" };
    clean(input);
    expect(input).toEqual({ a: " x ", b: "" });
  });
});

describe("cleanObject", () => {
  it("returns the cleaned object", () => {
    expect(cleanObject({ "@type": "Thing", name: " x ", empty: "" })).toEqual({ "@type": "Thing", name: "x" });
  });

  it("returns an empty object when nothing is left", () => {
    expect(cleanObject({ a: "", b: [] })).toEqual({});
  });
});
