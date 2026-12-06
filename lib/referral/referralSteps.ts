import { ArrowUp , Link , Users, type LucideIcon } from "lucide-react";

export const REFERRAL_STEP_IDS = ["step1", "step2", "step3"] as const;

export type ReferralStepId = (typeof REFERRAL_STEP_IDS)[number];

export const REFERRAL_STEP_ICONS: Record<ReferralStepId, LucideIcon> = {
  step1: Link ,
  step2: Users,
  step3: ArrowUp ,
};
