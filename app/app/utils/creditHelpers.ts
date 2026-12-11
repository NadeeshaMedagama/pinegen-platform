export interface PremiumCreditStatus {
  isPaidPlan: boolean;
  isHobbyOrFree: boolean;
  isTest: boolean;
  totalCredits: number;
  usedCredits: number;
  remainingCredits: number;
  hasPremiumCredits: boolean;
  activeModel: "premium" | "optimized" | "standard";
}

export const getPremiumCreditStatus = (
  packageType: string | undefined | null,
  baseLimit: number,
  extraCredits: number,
  usedCredits: number
): PremiumCreditStatus => {
  const normalizedPlan = (packageType || "hobby").trim().toLowerCase();
  const isPaidPlan = ["pro", "business", "enterprise"].includes(normalizedPlan);
  const isHobbyOrFree = ["hobby", "free"].includes(normalizedPlan);
  const isTest = normalizedPlan === "test";

  const totalCredits = baseLimit + extraCredits;
  const hasPremiumCredits = isTest || (totalCredits > 0 && usedCredits < totalCredits);

  let activeModel: "premium" | "optimized" | "standard" = "standard";
  if (isPaidPlan) {
    activeModel = hasPremiumCredits ? "premium" : "optimized";
  }

  return {
    isPaidPlan,
    isHobbyOrFree,
    isTest,
    totalCredits,
    usedCredits,
    remainingCredits: Math.max(0, totalCredits - usedCredits),
    hasPremiumCredits,
    activeModel,
  };
};
