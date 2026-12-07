"use client";

import React, { useState, useMemo } from "react";
import {
  FiChevronDown,
  FiCheckCircle,
  FiLoader,
  FiCreditCard,
  FiDollarSign,
  FiX,
  FiAlertCircle,
  FiSearch,
  FiChevronLeft,
  FiChevronRight,
  FiGlobe,
} from "react-icons/fi";
import {
  FaYoutube,
  FaInstagram,
  FaDiscord,
  FaTelegramPlane,
  FaTwitter,
} from "react-icons/fa";
import type {
  AffiliateDashboardData,
} from "@/lib/affiliates/types";
import PayoutDetailsForm from "./PayoutDetailsForm";
import {
  PayoutFormState,
  INITIAL_PAYOUT_FORM_STATE,
  validateAndFormatPayout,
} from "@/lib/affiliates/payoutTypes";
import PaymentProcessingSuccessModal, {
  PaymentProcessingSuccessData,
} from "./PaymentProcessingSuccessModal";

interface AffiliatePerformanceViewProps {
  data: AffiliateDashboardData;
  onRefresh?: () => void;
}

export interface ReferralRecord {
  id: string;
  username: string;
  email: string;
  initials: string;
  plan: string;
  status: "Active" | "Pending" | "Trial" | "Churned";
  channel: string;
  joined: string;
  lifetimeCommission: number;
}

export default function AffiliatePerformanceView({
  data,
  onRefresh,
}: AffiliatePerformanceViewProps) {
  const [activeTab, setActiveTab] = useState<"earnings" | "referrals">("earnings");
  const [historySubTab, setHistorySubTab] = useState<"commissions" | "requests">("commissions");
  const [payoutMethod, setPayoutMethod] = useState("Bank Transfer");


  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [planFilter, setPlanFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("Last 90 days");
  const [currentPage, setCurrentPage] = useState(1);

  const [formState, setFormState] = useState<PayoutFormState>(INITIAL_PAYOUT_FORM_STATE);
  const [amount, setAmount] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [showTermsModal, setShowTermsModal] = useState(false);

  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [processingSuccessData, setProcessingSuccessData] = useState<PaymentProcessingSuccessData | null>(null);
  const [withdrawalIdempotencyKey, setWithdrawalIdempotencyKey] = useState("");

  const generateIdempotencyKey = () =>
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `wd_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;

  const [pendingValidation, setPendingValidation] = useState<{
    amount: number;
    payoutAddress: string;
    payoutDetails: Record<string, any>;
    isValid: boolean;
    validationError?: string;
  } | null>(null);

  const handleWithdrawalSubmit = (e?: React.FormEvent | React.MouseEvent) => {
    if (e && e.preventDefault) {
      e.preventDefault();
    }
    setErrorMsg("");
    setSuccessMsg("");
    setWithdrawalIdempotencyKey(generateIdempotencyKey());

    const withdrawAmount = Number(amount) || 0;
    const validation = validateAndFormatPayout(payoutMethod, formState);

    const isAmountValid = !!amount && !isNaN(withdrawAmount) && withdrawAmount >= 50;
    const isValid = isAmountValid && validation.valid;
    const validationError = !isAmountValid
      ? (!amount ? "Please enter an amount of at least $50 USD." : "Minimum withdrawal amount is $50 USD.")
      : validation.error;

    if (!isValid && validationError) {
      setErrorMsg(validationError);
    }

    setPendingValidation({
      amount: withdrawAmount,
      payoutAddress: validation.payoutAddress,
      payoutDetails: validation.payoutDetails,
      isValid,
      validationError,
    });
    setShowConfirmModal(true);
  };

  const handleFinalConfirmWithdrawal = async () => {
    if (!pendingValidation) return;
    const currentKey = withdrawalIdempotencyKey || generateIdempotencyKey();
    if (!withdrawalIdempotencyKey) {
      setWithdrawalIdempotencyKey(currentKey);
    }

    setSubmitting(true);
    setErrorMsg("");

    try {
      const res = await fetch("/api/affiliates/withdraw", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": currentKey,
        },
        credentials: "include",
        body: JSON.stringify({
          amount: pendingValidation.amount,
          payoutMethod,
          payoutAddress: pendingValidation.payoutAddress,
          payoutDetails: pendingValidation.payoutDetails,
          idempotencyKey: currentKey,
        }),
      });

      const resData = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status >= 500) {
          throw new Error("Unable to process withdrawal request at this time. Please try again later or contact support.");
        }
        throw new Error(resData.error || "Failed to submit withdrawal request.");
      }

      const reqId =
        resData.requestId ||
        resData.paymentRequestId ||
        resData.withdrawalId ||
        "REQ-" + Math.floor(100000 + Math.random() * 900000);

      const successPayload: PaymentProcessingSuccessData = {
        amount: pendingValidation.amount,
        payoutMethod,
        payoutAddress: pendingValidation.payoutAddress,
        requestId: reqId,
        createdAt: new Date(),
      };

      setProcessingSuccessData(successPayload);
      setShowConfirmModal(false);
      setSuccessMsg("Withdrawal request submitted successfully and queued for processing!");
      setAmount("");
      setFormState(INITIAL_PAYOUT_FORM_STATE);
      setHistorySubTab("requests");
      setWithdrawalIdempotencyKey("");
      if (onRefresh) onRefresh();
    } catch (err: any) {
      const rawMsg = typeof err?.message === "string" ? err.message : "";
      const lower = rawMsg.toLowerCase();
      const isTechnicalError =
        !rawMsg ||
        lower.includes("mongo") ||
        lower.includes("e11000") ||
        lower.includes("topology") ||
        lower.includes("connection") ||
        lower.includes("replica") ||
        lower.includes("econn") ||
        lower.includes("fetch") ||
        lower.includes("network") ||
        lower.includes("stack") ||
        lower.includes("syntax") ||
        lower.includes("object object") ||
        lower.includes("undefined");

      if (isTechnicalError) {
        setErrorMsg("Unable to process withdrawal request at this time. Please try again later or contact support.");
      } else {
        setErrorMsg(rawMsg);
      }
      setShowConfirmModal(false);
    } finally {
      setSubmitting(false);
    }
  };

  const commissionRules = [
    {
      label: "Commission Rate",
      value: "30% recurring",
      dotColor: "bg-[#767EF6]",
      isHighlight: true,
    },
    {
      label: "Commission Duration",
      value: "First 6 months",
      dotColor: "bg-[#10B981]",
    },
    {
      label: "Attribution Window",
      value: "60 days from click",
      dotColor: "bg-[#A855F7]",
    },
    {
      label: "Minimum Payout",
      value: "USD $50",
      dotColor: "bg-[#F59E0B]",
    },
    {
      label: "Payment Cycle",
      value: "Monthly · 15th",
      dotColor: "bg-[#3B82F6]",
    },
    {
      label: "Pending Clearance",
      value: "30 days post-sale",
      dotColor: "bg-[#9CA3AF]",
    },
  ];

  const recentActivity = data.recentActivity || [];
  const paymentRequests = data.paymentRequests || [];

  const commissionHistoryRows = (recentActivity || []).filter(
    (row) => row.commission > 0 || row.status === "active"
  );

  const realReferrals: ReferralRecord[] = useMemo(() => {
    if (!recentActivity || recentActivity.length === 0 || data.isEmptyState) {
      return [];
    }
    const statusMap: Record<string, "Active" | "Pending" | "Trial" | "Churned"> = {
      active: "Active",
      pending: "Pending",
      churned: "Churned",
    };
    return recentActivity.map((act) => {
      const email = act.email?.trim() || "";
      const username = email.split("@")[0] || "User";
      const cleanInitials = username
        .replace(/[^a-zA-Z0-9]/g, "")
        .slice(0, 2)
        .toUpperCase() || "PG";

      return {
        id: act.id,
        username,
        email,
        initials: cleanInitials,
        plan: act.plan || "Free Plan",
        status: statusMap[act.status] || (act.status === "pending" ? "Pending" : "Active"),
        channel: "Partner Link",
        joined: act.date || "Recent",
        lifetimeCommission: act.commission || 0,
      };
    });
  }, [recentActivity, data.isEmptyState]);

  const filteredReferrals = useMemo(() => {
    return realReferrals.filter((item) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesUser = item.username.toLowerCase().includes(q);
        const matchesEmail = item.email.toLowerCase().includes(q);
        if (!matchesUser && !matchesEmail) return false;
      }
      if (statusFilter !== "All" && item.status !== statusFilter) {
        return false;
      }
      if (planFilter !== "All" && !item.plan.toLowerCase().includes(planFilter.toLowerCase())) {
        return false;
      }
      return true;
    });
  }, [realReferrals, searchQuery, statusFilter, planFilter]);

  const itemsPerPage = 8;
  const totalPages = Math.max(1, Math.ceil(filteredReferrals.length / itemsPerPage));
  const paginatedReferrals = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredReferrals.slice(start, start + itemsPerPage);
  }, [filteredReferrals, currentPage]);

  const activeSubscribersCount = realReferrals.filter((r) => r.status === "Active").length;
  const pendingTrialCount = realReferrals.filter((r) => r.status === "Pending" || r.status === "Trial").length;

  const renderChannelIcon = (channel: string) => {
    switch (channel) {
      case "YouTube":
        return <FaYoutube className="w-3.5 h-3.5 text-[#FF0000] shrink-0" />;
      case "Instagram":
        return <FaInstagram className="w-3.5 h-3.5 text-[#E4405F] shrink-0" />;
      case "Discord":
        return <FaDiscord className="w-3.5 h-3.5 text-[#5865F2] shrink-0" />;
      case "Telegram":
        return <FaTelegramPlane className="w-3.5 h-3.5 text-[#229ED9] shrink-0" />;
      case "X / Twitter":
        return <FaTwitter className="w-3.5 h-3.5 text-[#1DA1F2] shrink-0" />;
      default:
        return <FiGlobe className="w-3.5 h-3.5 text-[#767EF6] shrink-0" />;
    }
  };

  const renderStatusBadge = (status: ReferralRecord["status"]) => {
    switch (status) {
      case "Active":
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/30">
            <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] mr-1.5" />
            Active
          </span>
        );
      case "Pending":
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#F59E0B]/15 text-[#F59E0B] border border-[#F59E0B]/30">
            <span className="w-1.5 h-1.5 rounded-full bg-[#F59E0B] mr-1.5" />
            Pending
          </span>
        );
      case "Trial":
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#3B82F6]/15 text-[#60A5FA] border border-[#3B82F6]/30">
            <span className="w-1.5 h-1.5 rounded-full bg-[#60A5FA] mr-1.5" />
            Trial
          </span>
        );
      case "Churned":
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#EF4444]/15 text-[#F87171] border border-[#EF4444]/30">
            <span className="w-1.5 h-1.5 rounded-full bg-[#F87171] mr-1.5" />
            Churned
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          Performance
        </h1>
        <p className="text-xs sm:text-sm text-[#9CA3AF]">
          Your earnings history, payouts, and referral activity in one place.
        </p>
      </div>

      <div className="inline-flex p-1 rounded-2xl bg-[#181720] border border-white/5">
        <button
          type="button"
          onClick={() => setActiveTab("earnings")}
          className={`px-5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${activeTab === "earnings"
            ? "bg-[#3541ED] text-white shadow-md shadow-[#3541ED]/25"
            : "text-[#9CA3AF] hover:text-white"
            }`}
        >
          Earnings
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("referrals")}
          className={`px-5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${activeTab === "referrals"
            ? "bg-[#3541ED] text-white shadow-md shadow-[#3541ED]/25"
            : "text-[#9CA3AF] hover:text-white"
            }`}
        >
          Referrals
        </button>
      </div>

      {activeTab === "earnings" && (
        <div className="space-y-6">

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 space-y-6">
              <div className="p-5 sm:p-6 rounded-2xl bg-[#181720] border border-white/5 shadow-xs space-y-5">
                <div className="flex items-center justify-between gap-4 border-b border-white/5 pb-4">
                  <h2 className="text-base font-bold text-white tracking-tight">
                    Commission Details
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowTermsModal(true)}
                    className="text-xs font-medium text-[#767EF6] hover:text-[#9ea4ff] transition-colors cursor-pointer"
                  >
                    Full program terms
                  </button>
                </div>

                <div className="space-y-4 text-xs">
                  {commissionRules.map((rule, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-4 py-1"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-2 h-2 rounded-full ${rule.dotColor} shrink-0`}
                        />
                        <span className="text-[#9CA3AF] truncate">
                          {rule.label}
                        </span>
                      </div>
                      <span
                        className={`font-semibold shrink-0 ${rule.isHighlight
                          ? "text-[#767EF6] font-bold text-sm"
                          : "text-white font-medium"
                          }`}
                      >
                        {rule.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-5 sm:p-6 rounded-2xl bg-[#181720] border border-white/5 shadow-xs space-y-5">
                <h2 className="text-base font-bold text-white tracking-tight border-b border-white/5 pb-4">
                  Request Withdrawal
                </h2>

                {successMsg && (
                  <div className="p-3 rounded-xl bg-[#10B981]/15 border border-[#10B981]/30 text-xs text-[#10B981] flex items-center gap-2">
                    <FiCheckCircle className="w-4 h-4 shrink-0" />
                    <span>{successMsg}</span>
                  </div>
                )}

                {errorMsg && (
                  <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-xs text-red-300">
                    {errorMsg}
                  </div>
                )}

                <form onSubmit={handleWithdrawalSubmit} noValidate className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#9CA3AF] mb-1.5">
                      PAYOUT METHOD
                    </label>
                    <div className="relative">
                      <select
                        value={payoutMethod}
                        onChange={(e) => {
                          setPayoutMethod(e.target.value);
                          setErrorMsg("");
                        }}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#21202c] border border-white/10 text-white text-xs focus:outline-none focus:border-[#767EF6] cursor-pointer appearance-none pr-10 transition-colors"
                      >
                        <option value="Bank Transfer" className="bg-[#181720] text-white">Bank Transfer</option>
                        <option value="Wise" className="bg-[#181720] text-white">Wise</option>
                        <option value="PayPal" className="bg-[#181720] text-white">PayPal</option>
                      </select>
                      <FiChevronDown className="w-4 h-4 text-[#9CA3AF] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

                  <div className="pt-1">
                    <PayoutDetailsForm
                      payoutMethod={payoutMethod}
                      formState={formState}
                      onChange={setFormState}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#9CA3AF] mb-1.5">
                      AMOUNT
                    </label>
                    <input
                      type="number"
                      step="any"
                      placeholder="50.00"
                      value={amount}
                      onChange={(e) => {
                        setAmount(e.target.value);
                        setErrorMsg("");
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#21202c] border border-white/10 text-white text-xs font-mono placeholder-[#6B7280] focus:outline-none focus:border-[#767EF6]"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={(e) => handleWithdrawalSubmit(e)}
                    disabled={submitting}
                    className="w-full py-3 px-4 rounded-xl bg-[#3541ED] hover:bg-[#2A34C7] disabled:opacity-50 text-xs sm:text-sm font-semibold text-white transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-[#3541ED]/25 active:scale-[0.99]"
                  >
                    {submitting ? (
                      <>
                        <FiLoader className="w-4 h-4 animate-spin" />
                        <span>Recording to Database...</span>
                      </>
                    ) : (
                      "Confirm Withdrawal Details"
                    )}
                  </button>

                  <p className="text-[11px] text-[#6B7280] text-center">
                    Minimum withdrawal: $50 · Processed by 15th of each month
                  </p>
                </form>
              </div>
            </div>

            <div className="lg:col-span-7 p-5 sm:p-6 rounded-2xl bg-[#181720] border border-white/5 shadow-xs space-y-4 min-h-[440px]">
              <div className="flex items-center justify-between border-b border-white/5 pb-3">
                <div className="flex items-center gap-1 sm:gap-2">
                  <button
                    type="button"
                    onClick={() => setHistorySubTab("commissions")}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${historySubTab === "commissions"
                      ? "bg-[#3541ED] text-white shadow-xs"
                      : "text-[#9CA3AF] hover:text-white hover:bg-white/5"
                      }`}
                  >
                    Commission History
                  </button>
                  <button
                    type="button"
                    onClick={() => setHistorySubTab("requests")}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${historySubTab === "requests"
                      ? "bg-[#3541ED] text-white shadow-xs"
                      : "text-[#9CA3AF] hover:text-white hover:bg-white/5"
                      }`}
                  >
                    <span>Payout Requests</span>
                    {paymentRequests.length > 0 && (
                      <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-white/20 text-white font-bold">
                        {paymentRequests.length}
                      </span>
                    )}
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                {historySubTab === "commissions" ? (
                  <table className="w-full text-left text-xs min-w-[400px]">
                    <thead>
                      <tr className="border-b border-white/5 text-[#6B7280] font-semibold text-[11px]">
                        <th className="pb-3 pr-4">Date</th>
                        <th className="pb-3 px-4">Referral</th>
                        <th className="pb-3 px-4">Plan</th>
                        <th className="pb-3 pl-4 text-right">Commission</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {commissionHistoryRows.length > 0 ? (
                        commissionHistoryRows.map((row) => (
                          <tr
                            key={row.id}
                            className="hover:bg-white/[0.02] transition-colors"
                          >
                            <td className="py-3.5 pr-4 text-[#9CA3AF] whitespace-nowrap">
                              {row.date}
                            </td>
                            <td className="py-3.5 px-4 text-white font-medium truncate max-w-[180px]">
                              {row.email}
                            </td>
                            <td className="py-3.5 px-4 text-[#9CA3AF] whitespace-nowrap">
                              {row.plan}
                            </td>
                            <td className="py-3.5 pl-4 text-right font-mono font-semibold text-white whitespace-nowrap">
                              ${row.commission.toFixed(2)}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td
                            colSpan={4}
                            className="py-12 text-center text-xs text-[#6B7280]"
                          >
                            <div className="flex flex-col items-center justify-center gap-2">
                              <FiDollarSign className="w-6 h-6 text-[#6B7280]/60" />
                              <span className="text-[12px] text-[#9CA3AF] max-w-sm">
                                No earnings yet — your commissions will appear here once your referrals convert.
                              </span>
                            </div>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                ) : (
                  <table className="w-full text-left text-xs min-w-[480px]">
                    <thead>
                      <tr className="border-b border-white/5 text-[#6B7280] font-semibold text-[11px]">
                        <th className="pb-3 pr-4">Date</th>
                        <th className="pb-3 px-4">Method</th>
                        <th className="pb-3 px-4">Account / Details</th>
                        <th className="pb-3 px-4 text-center">Status</th>
                        <th className="pb-3 pl-4 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {paymentRequests.length > 0 ? (
                        paymentRequests.map((req) => {
                          const isApproved = req.status === "approved" || req.status === "processed";
                          const isPending = req.status === "pending";
                          return (
                            <tr
                              key={req.id}
                              className="hover:bg-white/[0.02] transition-colors"
                            >
                              <td className="py-3.5 pr-4 text-[#9CA3AF] whitespace-nowrap">
                                {req.date}
                              </td>
                              <td className="py-3.5 px-4 text-white font-medium whitespace-nowrap">
                                {req.payoutMethod}
                              </td>
                              <td
                                className="py-3.5 px-4 text-[#9CA3AF] truncate max-w-[200px]"
                                title={req.payoutAddress}
                              >
                                {req.payoutAddress}
                              </td>
                              <td className="py-3.5 px-4 text-center whitespace-nowrap">
                                <span
                                  className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold capitalize ${isApproved
                                    ? "bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/30"
                                    : isPending
                                      ? "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                                      : "bg-red-500/15 text-red-300 border border-red-500/30"
                                    }`}
                                >
                                  {req.status}
                                </span>
                              </td>
                              <td className="py-3.5 pl-4 text-right font-mono font-semibold text-white whitespace-nowrap">
                                ${req.amount.toFixed(2)}
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td
                            colSpan={5}
                            className="py-12 text-center text-xs text-[#6B7280]"
                          >
                            <div className="flex flex-col items-center justify-center gap-2">
                              <FiCreditCard className="w-6 h-6 text-[#6B7280]/60" />
                              <span className="text-white/80 font-medium">No payout requests submitted yet</span>
                              <span className="text-[11px] text-[#6B7280] max-w-xs">
                                Use the request withdrawal form once your balance reaches the $50 minimum threshold.
                              </span>
                            </div>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "referrals" && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-[#181720] border border-white/5 space-y-2">
              <span className="text-xs text-[#9CA3AF] font-medium block">
                Total Referrals
              </span>
              <div className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                {data.isEmptyState ? 0 : realReferrals.length}
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[#181720] border border-white/5 space-y-2">
              <span className="text-xs text-[#9CA3AF] font-medium block">
                Active Subscribers
              </span>
              <div className="text-2xl sm:text-3xl font-extrabold text-[#10B981] tracking-tight">
                {data.isEmptyState ? 0 : activeSubscribersCount}
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[#181720] border border-white/5 space-y-2">
              <span className="text-xs text-[#9CA3AF] font-medium block">
                Pending / Trial
              </span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  {data.isEmptyState ? 0 : pendingTrialCount}
                </span>
                <span className="text-xs text-[#9CA3AF] font-medium">users</span>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[#181720] border border-white/5 space-y-2">
              <span className="text-xs text-[#9CA3AF] font-medium block">
                Click → Signup Rate
              </span>
              <div className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                {data.isEmptyState ? "0%" : `${data.metrics?.clickToSignupRate || 0}%`}
              </div>
            </div>
          </div>

          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 p-2 rounded-2xl bg-[#181720] border border-white/5">
            <div className="relative flex-1">
              <FiSearch className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search by username or email"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-[#21202c] border border-white/10 text-white text-xs placeholder-[#6B7280] focus:outline-none focus:border-[#767EF6] transition-colors"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="px-3.5 py-2.5 pr-8 rounded-xl bg-[#21202c] border border-white/10 text-xs text-[#9CA3AF] hover:text-white focus:outline-none focus:border-[#767EF6] cursor-pointer appearance-none transition-colors"
                >
                  <option value="All" className="bg-[#181720] text-white">Status: All</option>
                  <option value="Active" className="bg-[#181720] text-white">Status: Active</option>
                  <option value="Pending" className="bg-[#181720] text-white">Status: Pending</option>
                  <option value="Trial" className="bg-[#181720] text-white">Status: Trial</option>
                  <option value="Churned" className="bg-[#181720] text-white">Status: Churned</option>
                </select>
                <FiChevronDown className="w-3.5 h-3.5 text-[#9CA3AF] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              <div className="relative">
                <select
                  value={planFilter}
                  onChange={(e) => {
                    setPlanFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="px-3.5 py-2.5 pr-8 rounded-xl bg-[#21202c] border border-white/10 text-xs text-[#9CA3AF] hover:text-white focus:outline-none focus:border-[#767EF6] cursor-pointer appearance-none transition-colors"
                >
                  <option value="All" className="bg-[#181720] text-white">Plan: All</option>
                  <option value="Free" className="bg-[#181720] text-white">Plan: Free Plan</option>
                  <option value="Pro" className="bg-[#181720] text-white">Plan: Pro Monthly</option>
                  <option value="Annual" className="bg-[#181720] text-white">Plan: Pro Annual</option>
                  <option value="Starter" className="bg-[#181720] text-white">Plan: Starter</option>
                  <option value="Team" className="bg-[#181720] text-white">Plan: Team</option>
                </select>
                <FiChevronDown className="w-3.5 h-3.5 text-[#9CA3AF] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              <div className="relative">
                <select
                  value={dateFilter}
                  onChange={(e) => {
                    setDateFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="px-3.5 py-2.5 pr-8 rounded-xl bg-[#21202c] border border-white/10 text-xs text-[#9CA3AF] hover:text-white focus:outline-none focus:border-[#767EF6] cursor-pointer appearance-none transition-colors"
                >
                  <option value="Last 30 days" className="bg-[#181720] text-white">Last 30 days</option>
                  <option value="Last 90 days" className="bg-[#181720] text-white">Last 90 days</option>
                  <option value="Last 12 months" className="bg-[#181720] text-white">Last 12 months</option>
                  <option value="All Time" className="bg-[#181720] text-white">All Time</option>
                </select>
                <FiChevronDown className="w-3.5 h-3.5 text-[#9CA3AF] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>


          <div className="rounded-2xl bg-[#181720] border border-white/5 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[760px]">
                <thead>
                  <tr className="border-b border-white/5 text-[#6B7280] font-bold text-[11px] uppercase tracking-wider bg-white/[0.01]">
                    <th className="py-4 px-6">REFERRAL</th>
                    <th className="py-4 px-4">PLAN</th>
                    <th className="py-4 px-4">STATUS</th>
                    <th className="py-4 px-4">CHANNEL</th>
                    <th className="py-4 px-4">JOINED</th>
                    <th className="py-4 px-6 text-right">LIFETIME COMMISSION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {paginatedReferrals.length > 0 ? (
                    paginatedReferrals.map((row) => (
                      <tr
                        key={row.id}
                        className="hover:bg-white/[0.02] transition-colors"
                      >
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-[#21202c] border border-white/10 flex items-center justify-center text-xs font-bold text-white shrink-0 tracking-wider">
                              {row.initials}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs sm:text-sm font-semibold text-white truncate">
                                {row.username}
                              </p>
                              <p className="text-[11px] text-[#9CA3AF] truncate">
                                {row.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-4 text-[#9CA3AF] font-medium whitespace-nowrap">
                          {row.plan}
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap">
                          {renderStatusBadge(row.status)}
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-2 text-xs text-[#9CA3AF]">
                            {renderChannelIcon(row.channel)}
                            <span>{row.channel}</span>
                          </div>
                        </td>
                        <td className="py-4 px-4 text-[#9CA3AF] whitespace-nowrap">
                          {row.joined}
                        </td>
                        <td className="py-4 px-6 text-right font-mono font-bold text-xs sm:text-sm whitespace-nowrap">
                          {row.lifetimeCommission > 0 ? (
                            <span className="text-[#10B981]">
                              ${row.lifetimeCommission.toFixed(2)}
                            </span>
                          ) : (
                            <span className="text-[#6B7280] font-normal">—</span>
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-16 text-center text-xs text-[#6B7280]"
                      >
                        <div className="flex flex-col items-center justify-center gap-2">
                          <FiGlobe className="w-7 h-7 text-[#6B7280]/60" />
                          <span className="text-white/80 font-medium">No referrals found</span>
                          <span className="text-[11px] text-[#6B7280] max-w-sm">
                            {searchQuery || statusFilter !== "All" || planFilter !== "All"
                              ? "Try adjusting your search query or filters."
                              : "Share your affiliate partner link to start tracking referred users."}
                          </span>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {filteredReferrals.length > 0 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-6 py-4 border-t border-white/5 text-xs">
                <span className="text-[#9CA3AF]">
                  Showing {(currentPage - 1) * itemsPerPage + 1}-
                  {Math.min(currentPage * itemsPerPage, filteredReferrals.length)} of{" "}
                  {filteredReferrals.length} referrals
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="p-1.5 rounded-lg bg-[#21202c] border border-white/10 text-[#9CA3AF] hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  >
                    <FiChevronLeft className="w-4 h-4" />
                  </button>

                  {Array.from({ length: totalPages }).map((_, idx) => {
                    const pageNum = idx + 1;
                    const isActive = pageNum === currentPage;
                    return (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => setCurrentPage(pageNum)}
                        className={`w-7 h-7 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${isActive
                          ? "bg-[#3541ED] text-white shadow-xs"
                          : "bg-[#21202c] border border-white/10 text-[#9CA3AF] hover:text-white"
                          }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="p-1.5 rounded-lg bg-[#21202c] border border-white/10 text-[#9CA3AF] hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  >
                    <FiChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {showConfirmModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={() => {
            if (!submitting) setShowConfirmModal(false);
          }}
        >
          <div
            className="relative w-full max-w-lg rounded-2xl bg-[#181720] border border-white/10 p-6 sm:p-7 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              disabled={submitting}
              onClick={() => setShowConfirmModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-[#9CA3AF] hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
            >
              <FiX className="w-5 h-5" />
            </button>

            {!pendingValidation?.isValid ? (
              <div className="space-y-5">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs font-medium mb-1">
                    <FiAlertCircle className="w-3.5 h-3.5" />
                    <span>Incomplete Details</span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-bold text-white">
                    Please Complete Required Details
                  </h3>
                  <p className="text-xs text-[#9CA3AF]">
                    We cannot submit a withdrawal until the required fields are filled.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-300 space-y-1">
                  <span className="font-semibold block">Missing / Required:</span>
                  <p>{pendingValidation?.validationError || "Please enter all required payout details."}</p>
                </div>

                <div className="p-4 rounded-xl bg-[#21202c] border border-white/10 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[#9CA3AF]">Amount:</span>
                    <span className="font-mono text-white font-semibold">
                      {pendingValidation?.amount && pendingValidation.amount >= 50
                        ? `$${pendingValidation.amount.toFixed(2)} USD`
                        : "Needs to be $50 USD or more"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#9CA3AF]">Method:</span>
                    <span className="text-white font-medium">{payoutMethod}</span>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShowConfirmModal(false)}
                    className="w-full py-2.5 rounded-xl bg-[#3541ED] text-white text-xs font-semibold hover:bg-[#2A34C7] transition-colors cursor-pointer"
                  >
                    Got It — Let Me Fill the Details
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="space-y-1">
                  <h3 className="text-lg sm:text-xl font-bold text-white">
                    Confirm Payout Withdrawal
                  </h3>
                  <p className="text-xs text-[#9CA3AF]">
                    Please verify your payment details carefully before dispatching this request.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#21202c] border border-white/10 space-y-3 text-xs">
                  <div className="flex items-center justify-between pb-2 border-b border-white/5">
                    <span className="text-[#9CA3AF]">Withdrawal Amount:</span>
                    <span className="text-base font-mono font-bold text-white">
                      ${pendingValidation?.amount.toFixed(2)} USD
                    </span>
                  </div>
                  <div className="flex items-center justify-between pb-2 border-b border-white/5">
                    <span className="text-[#9CA3AF]">Payout Method:</span>
                    <span className="text-white font-semibold">{payoutMethod}</span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[11px] text-[#9CA3AF] block font-medium uppercase tracking-wider">
                      Payout Details:
                    </span>
                    <p className="text-xs text-white break-words leading-relaxed font-mono bg-[#181720] p-2.5 rounded-lg border border-white/5">
                      {pendingValidation?.payoutAddress}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setShowConfirmModal(false)}
                    className="py-2.5 rounded-xl bg-[#21202c] border border-white/10 text-[#9CA3AF] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Edit Details
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleFinalConfirmWithdrawal}
                    className="py-2.5 rounded-xl bg-[#3541ED] hover:bg-[#2A34C7] disabled:opacity-50 text-white text-xs font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-[#3541ED]/25"
                  >
                    {submitting ? (
                      <>
                        <FiLoader className="w-3.5 h-3.5 animate-spin" />
                        <span>Confirming...</span>
                      </>
                    ) : (
                      "Confirm Withdrawal"
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {showTermsModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs"
          onClick={() => setShowTermsModal(false)}
        >
          <div
            className="relative w-full max-w-lg rounded-2xl bg-[#181720] border border-white/10 p-6 sm:p-7 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-white">
              Partner Commission Terms
            </h3>
            <div className="text-xs text-[#9CA3AF] space-y-3 leading-relaxed">
              <p>
                1. <strong>30% Recurring Commission:</strong> You earn 30% of
                each referral&apos;s subscription revenue for the first 6 active
                consecutive billing months.
              </p>
              <p>
                2. <strong>Attribution Window:</strong> Referral cookies persist
                for 60 days following the first link click.
              </p>
              <p>
                3. <strong>Payment Schedule:</strong> Payouts are reviewed and
                disbursed on the 15th of every month for cleared earnings.
              </p>
              <p>
                4. <strong>30-Day Clearance:</strong> Commissions clear 30 days
                post-sale to account for refunds and chargeback protection.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowTermsModal(false)}
              className="w-full py-2.5 rounded-xl bg-[#3541ED] text-white text-xs font-semibold hover:bg-[#2A34C7] transition-colors"
            >
              Got it
            </button>
          </div>
        </div>
      )}

      <PaymentProcessingSuccessModal
        open={Boolean(processingSuccessData)}
        onClose={() => setProcessingSuccessData(null)}
        data={processingSuccessData}
        onViewHistory={() => {
          setHistorySubTab("requests");
        }}
      />
    </div>
  );
}
