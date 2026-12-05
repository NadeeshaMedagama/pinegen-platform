export type AffiliateStatus = "active" | "pending" | "churned";

export interface AffiliateReferralActivity {
  id: string;
  email: string;
  plan: string;
  status: AffiliateStatus;
  date: string;
  commission: number;
}

export interface MonthlyEarningPoint {
  month: string;
  amount: number;
  isCurrent?: boolean;
}

export interface AffiliateDashboardData {
  partner: {
    name: string;
    email: string;
    role: string;
    status: string;
    joinedDate: string;
    avatarInitial: string;
  };
  metrics: {
    totalEarnings: number;
    totalEarningsTrend?: string;
    pendingCommission: number;
    pendingNote?: string;
    activeReferrals: number;
    activeReferralsTrend?: string;
    clickToSignupRate: number;
    rateNote?: string;
  };
  nextPayout: {
    amount: number;
    scheduledDate: string;
    minPayout: number;
    progressPercentage: number;
    readyToWithdraw: boolean;
    payoutMethod: string;
    commissionRate: string;
    duration: string;
  };
  affiliateLink: {
    code: string;
    fullUrl: string;
    shortUrl: string;
    totalClicks: number;
    conversions: number;
    conversionRate: number;
  };
  earningsOverview: MonthlyEarningPoint[];
  recentActivity: AffiliateReferralActivity[];
  paymentRequests?: PaymentRequestItem[];
  isEmptyState: boolean;
}

export interface PaymentRequestItem {
  id: string;
  amount: number;
  currency?: string;
  payoutMethod: string;
  payoutAddress: string;
  payoutDetails?: Record<string, any>;
  status: "pending" | "approved" | "processed" | "rejected";
  date: string;
  createdAt: string;
}

export interface AffiliateWithdrawalRequest {
  amount: number;
  payoutMethod: string;
  payoutAddress: string;
  payoutDetails?: Record<string, any>;
  note?: string;
}

export * from "./payoutTypes";

export interface IReferredPartnerUser {
  email: string;
  userId?: any;
  partnerId?: any;
  partnerEmail?: string;
  affiliateCode: string;
  referralCode: string;
  status: "signed_up" | "active_subscriber" | "converted" | "churned" | "refunded";
  plan: string;
  billingCycle: "monthly" | "annual" | "none";
  totalSpentUsd: number;
  commissionEarnedUsd: number;
  commissionEarned?: number;
  lastCommissionAmountUsd: number;
  signedUpAt: Date | string;
  convertedAt: Date | string | null;
  lastPaymentAt: Date | string | null;
  signupCountry: string;
}

export interface IPartnershipDashboardDoc {
  _id?: any;
  userId?: any;
  email: string;
  partnerName?: string;
  role?: string;
  status?: string;
  affiliateCode?: string;
  referralCode?: string;
  referralUrl?: string;
  commissionRate?: number;
  payoutMethod?: string;
  payoutAddress?: string;
  payoutDetails?: Record<string, any>;
  totalClicks?: number;
  activeReferrals?: number;
  conversions?: number;
  pendingCommission?: number;
  totalEarnings?: number;
  referredUsers?: IReferredPartnerUser[];
  lastActiveAt?: Date | string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export type SponsorshipDealStatus =
  | "inquiry"
  | "under_review"
  | "negotiating"
  | "active"
  | "declined"
  | "completed";

export interface ISponsorshipDeal {
  _id?: any;
  userId?: any;
  email: string;
  partnerName?: string;
  message: string;
  platform?: string;
  audienceSize?: string;
  status: SponsorshipDealStatus;
  dealValueUsd?: number;
  dealTerms?: string;
  notes?: string;
  ip?: string | null;
  country?: string;
  createdAt: Date | string;
  updatedAt: Date | string;
}

