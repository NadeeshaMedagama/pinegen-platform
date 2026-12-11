/** Active referral collections (consolidated schema). */
export const REFERRAL_COLLECTIONS = {
  clicks: "referral_clicks",
  referrals: "referrals",
} as const;

export const REF_CODE_COOKIE = "ref_code";  // referral code cookie.
export const REF_CODE_COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export const TRIAL_DEVICE_HEADER = "x-trial-device-id"; 
export const TRIAL_DEVICE_COOKIE = "trial_device_id";

export const CLICK_DEDUP_WINDOW_MS = 24 * 60 * 60 * 1000;
export const REFERRAL_USERS_PAGE_SIZE = 5;
export const DUPLICATE_IP_SIGNUP_LIMIT = 3;
export const DUPLICATE_IP_WINDOW_MS = 24 * 60 * 60 * 1000; //time window for duplicate ip signup limit.

export const REFERRAL_STATUSES = [
  "clicked",
  "signed_up",
  "verified",
  "rewarded",
  "rejected",
  "fraud",
] as const;

export const REWARD_TRIGGERS = ["signup", "upgrade"] as const;
export const REWARD_STATUSES = ["pending", "applied", "reversed"] as const;

export const FRAUD_FLAG_TYPES = [
  "self_referral",
  "duplicate_ip",
  "same_device",
  "disposable_email",
  "manual",
] as const;

export const JOB_TYPES = ["reward_signup", "reward_upgrade"] as const;
export const JOB_STATUSES = [
  "pending",
  "processing",
  "completed",
  "failed",
  "dead",
] as const;

export const PLAN_KEYS = ["hobby", "pro", "business"] as const;
