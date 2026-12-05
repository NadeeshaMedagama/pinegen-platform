import type { ObjectId } from "mongodb";
import type {
  FraudFlagType,
  PlanKey,
  ReferralJobStatus,
  ReferralJobType,
  ReferralStatus,
  RewardStatus,
  RewardTrigger,
} from "@/lib/referral/collections";

export function normalizeReferralEmail(email: string): string {
  return email.toLowerCase().trim();
}

export interface CustomerReferralStats {
  totalClicks: number;
  totalSignups: number;
  verifiedUsers: number;
  proReferrals: number;
  businessReferrals: number;
  totalCreditsEarned: number;
  availableCredits: number;
  pendingCredits: number;
  lastUpdated: Date;
}

export interface CustomerReferralProfile {
  code: string;
  isActive: boolean;
  createdAt: Date;
  stats: CustomerReferralStats;
}

export interface ReferralClickSnapshot {
  fingerprintHash: string;
  ipAddress: string;
  deviceId: string | null;
  converted: boolean;
}

export interface ReferralRewardEntry {
  trigger: RewardTrigger;
  creditsAwarded: number;
  referrerPlanAtTime: PlanKey;
  referredPlan: PlanKey;
  status: RewardStatus;
  appliedAt: Date | null;
  createdAt: Date;
}

export interface ReferralFraudFlagEntry {
  flagType: FraudFlagType;
  description: string;
  autoFlagged: boolean;
  reviewedBy: string | null;
  resolvedAt: Date | null;
  createdAt: Date;
}

/** Async reward job stored on the referral document (replaces separate job rows). */
export interface ReferralJobEntry {
  _id: ObjectId;
  type: ReferralJobType;
  referredPlan?: PlanKey;
  status: ReferralJobStatus;
  attempts: number;
  runAfter: Date;
  lockedAt: Date | null;
  lastError: string | null;
  createdAt: Date;
  completedAt?: Date | null;
}

/** Consolidated referral document (same `referrals` collection, extended fields). */
export interface ConsolidatedReferralDoc {
  _id?: ObjectId;
  referrerEmail: string;
  referredEmail: string;
  refCode: string;
  status: ReferralStatus;
  signupPlan: PlanKey | null;
  clickedAt: Date;
  signedUpAt: Date | null;
  verifiedAt: Date | null;
  rewardedAt: Date | null;
  click: ReferralClickSnapshot;
  rewards: ReferralRewardEntry[];
  fraudFlags: ReferralFraudFlagEntry[];
  jobs?: ReferralJobEntry[];
  referrerId?: ObjectId;
  referredUserId?: ObjectId | null;
  ipAddress?: string | null;
  fingerprintHash?: string | null;
  deviceId?: string | null;
  clickId?: ObjectId | null;
}

export interface ReferrerContext {
  userId: ObjectId;
  email: string;
  code: string;
  isActive: boolean;
}

export const EMPTY_REFERRAL_STATS: CustomerReferralStats = {
  totalClicks: 0,
  totalSignups: 0,
  verifiedUsers: 0,
  proReferrals: 0,
  businessReferrals: 0,
  totalCreditsEarned: 0,
  availableCredits: 0,
  pendingCredits: 0,
  lastUpdated: new Date(0),
};
