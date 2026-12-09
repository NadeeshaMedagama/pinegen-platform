jest.mock("next/cache", () => ({
  unstable_cache: (fn: (...args: any[]) => any) => fn,
  revalidateTag: jest.fn(),
}));

import {
  getLegalPolicyCms,
  loadStaticLegalPolicyFallback,
} from "@/lib/cms/load-legal-policy";

describe("load-legal-policy", () => {
  it("loads static fallback for terms", () => {
    const policy = loadStaticLegalPolicyFallback("terms");
    expect(policy).not.toBeNull();
    expect(policy?.title).toBe("Terms and Conditions");
    expect(policy?.sections.length).toBeGreaterThan(0);
    expect(policy?.introduction).toBeTruthy();
  });

  it("loads static fallback for privacy", () => {
    const policy = loadStaticLegalPolicyFallback("privacy");
    expect(policy).not.toBeNull();
    expect(policy?.title).toBe("Privacy Policy");
    expect(policy?.sections.length).toBeGreaterThan(0);
    expect(policy?.introduction).toBeTruthy();
  });

  it("loads static fallback for refund", () => {
    const policy = loadStaticLegalPolicyFallback("refund");
    expect(policy).not.toBeNull();
    expect(policy?.title).toBe("Refund Policy");
    expect(policy?.sections.length).toBeGreaterThan(0);
    expect(policy?.introduction).toBeTruthy();
  });

  it("getLegalPolicyCms returns renderable policy with sections for terms", async () => {
    const policy = await getLegalPolicyCms("terms", "en");
    expect(policy).not.toBeNull();
    expect(policy?.title).toBe("Terms and Conditions");
    expect(policy?.sections.length).toBeGreaterThanOrEqual(16);
    expect(policy?.introduction).toContain("Welcome to PineGen AI");
  });
});
