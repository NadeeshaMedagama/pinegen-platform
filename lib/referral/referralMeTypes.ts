import type {
  ReferralDetailStats,
  ReferralUserRow,
} from "@/lib/referral/getReferralDetails";

export interface ReferralMeStats {
  totalCredits: number;
  availableCredits: number;
  pendingCredits: number;
  referredCount?: number;
}

export interface ReferralMePagination {
  page: number;
  total: number;
  pageSize: number;
}

export interface ReferralMeResponse {
  usersOnly?: boolean;
  referralCode?: string;
  referralLink?: string;
  stats?: ReferralMeStats;
  detailStats?: ReferralDetailStats;
  users: ReferralUserRow[];
  pagination?: ReferralMePagination;
  errors?: {
    users?: string;
  };
}
