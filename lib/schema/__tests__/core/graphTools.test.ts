/** @jest-environment node */
import { isReference, stringProp, typesOf, walkObjects } from "@/lib/schema/core/graphWalk";
import { stableStringify } from "@/lib/schema/core/stableJson";

describe("stableStringify", () => {
  it("gives the same string whatever the key order", () => {
    expect(stableStringify({ b: 1, a: { d: 2, c: [3, { z: 1, y: 2 }] } })).toBe(stableStringify({ a: { c: [3, { y: 2, z: 1 }], d: 2 }, b: 1 }));
  });

  it("keeps the order of arrays", () => {
    expect(stableStringify([1, 2])).not.toBe(stableStringify([2, 1]));
  });

  it("tells different content apart", () => {
    expect(stableStringify({ a: 1 })).not.toBe(stableStringify({ a: "1" }));
  });

  it("handles undefined and null", () => {
    expect(stableStringify(undefined)).toBe("null");
    expect(stableStringify(null)).toBe("null");
  });
});

describe("graphWalk", () => {
  it("typesOf reads a string or an array of types", () => {
    expect(typesOf({ "@type": "Offer" })).toEqual(["Offer"]);
    expect(typesOf({ "@type": ["Thing", "Offer", 7] })).toEqual(["Thing", "Offer"]);
    expect(typesOf({})).toEqual([]);
  });

  it("stringProp returns strings only", () => {
    expect(stringProp({ a: "x", b: 1 }, "a")).toBe("x");
    expect(stringProp({ a: "x", b: 1 }, "b")).toBeUndefined();
  });

  it("isReference is an object with the single key @id", () => {
    expect(isReference({ "@id": "https://x/#a" })).toBe(true);
    expect(isReference({ "@id": "https://x/#a", name: "n" })).toBe(false);
    expect(isReference("https://x/#a")).toBe(false);
    expect(isReference(null)).toBe(false);
  });

  it("walkObjects visits every object depth first with its path, arrays included", () => {
    const seen: Array<[string, string]> = [];
    walkObjects({ a: { b: 1 }, list: [{ c: 2 }, "x", [{ d: 3 }]] }, (object, path) => seen.push([Object.keys(object).join(","), path.join(".")]));
    expect(seen).toEqual([
      ["a,list", ""],
      ["b", "a"],
      ["c", "list.0"],
      ["d", "list.2.0"],
    ]);
  });

  it("walkObjects ignores values that are not objects", () => {
    const visit = jest.fn();
    walkObjects("text", visit);
    walkObjects(null, visit);
    walkObjects(5, visit);
    expect(visit).not.toHaveBeenCalled();
  });
});
