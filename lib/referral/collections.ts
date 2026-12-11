import type { ObjectId } from "mongodb";
import type {
  FRAUD_FLAG_TYPES,
  JOB_STATUSES,
  JOB_TYPES,
  PLAN_KEYS,
  REFERRAL_STATUSES,
  REWARD_STATUSES,
  REWARD_TRIGGERS,
} from "./constants";

export type PlanKey = (typeof PLAN_KEYS)[number];
export type ReferralStatus = (typeof REFERRAL_STATUSES)[number];
export type RewardTrigger = (typeof REWARD_TRIGGERS)[number];
export type RewardStatus = (typeof REWARD_STATUSES)[number];
export type FraudFlagType = (typeof FRAUD_FLAG_TYPES)[number];
export type ReferralJobType = (typeof JOB_TYPES)[number];
export type ReferralJobStatus = (typeof JOB_STATUSES)[number];

export interface ReferralClickDoc {
  _id?: ObjectId;
  refCode: string;
  referrerEmail?: string;
  ipAddress: string;
  userAgent: string;
  fingerprintHash: string;
  deviceId?: string | null;
  clickedAt: Date;
  converted: boolean;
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

export interface ReferralDoc {
  _id?: ObjectId;
  referrerEmail?: string;
  referredEmail?: string;
  refCode?: string;
  click?: ReferralClickSnapshot;
  rewards?: ReferralRewardEntry[];
  fraudFlags?: ReferralFraudFlagEntry[];
  jobs?: ReferralJobEntry[];
  referrerId?: ObjectId;
  referredUserId?: ObjectId | null;
  status: ReferralStatus;
  signupPlan: PlanKey | null;
  clickedAt: Date;
  signedUpAt: Date | null;
  verifiedAt: Date | null;
  rewardedAt: Date | null;
  /** Denormalized for fraud queries (also in `click`) */
  ipAddress?: string | null;
  fingerprintHash?: string | null;
  deviceId?: string | null;
  clickId?: ObjectId | null;
}

export interface SignupAttributionInput {
  referredUserId: ObjectId;
  referredEmail: string;
  signupPlan: PlanKey;
  ipAddress: string | null;
  fingerprintHash: string;
  deviceId: string | null;
  refCode: string | null;
}

export interface RequestIdentity {
  ipAddress: string | null;
  userAgent: string;
  deviceId: string | null;
  fingerprintHash: string;
}
