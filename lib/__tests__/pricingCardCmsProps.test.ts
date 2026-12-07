import { pricingCardCmsDerived } from "../cms/pricing-card-cms-props";

describe("pricingCardCmsDerived", () => {
  const t = (key: string) => `tr:${key}`;
  const defaultFeatures = [{ key: "a" }, { key: "b" }];

  it("uses CMS display name and feature lines", () => {
    const out = pricingCardCmsDerived(
      "pro",
      {
        id: "pro",
        displayName: "Pro CMS",
        featureLines: ["Line one", "Line two"],
      },
      defaultFeatures,
      t,
    );
    expect(out.customTitle).toBe("Pro CMS");
    expect(out.features).toHaveLength(2);
    expect(out.features[0]?.key).toBe("__cms_pro_0");
    expect(out.customFeatureLabels?.["__cms_pro_0"]).toBe("Line one");
  });

  it("falls back to default features when no override", () => {
    const out = pricingCardCmsDerived("hobby", undefined, defaultFeatures, t);
    expect(out.features).toEqual(defaultFeatures);
    expect(out.customTitle).toBeUndefined();
  });
});
