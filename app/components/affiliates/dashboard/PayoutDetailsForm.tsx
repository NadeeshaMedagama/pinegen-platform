"use client";

import React from "react";
import {
  COMMON_CURRENCIES,
  PayoutFormState,
  BankPayoutDetails,
  WisePayoutDetails,
} from "@/lib/affiliates/payoutTypes";
import { FiInfo, FiShield } from "react-icons/fi";

interface PayoutDetailsFormProps {
  payoutMethod: string;
  formState: PayoutFormState;
  onChange: React.Dispatch<React.SetStateAction<PayoutFormState>>;
}

export default function PayoutDetailsForm({
  payoutMethod,
  formState,
  onChange,
}: PayoutDetailsFormProps) {
  const normMethod = (payoutMethod || "").trim().toLowerCase();

  const updateBank = (field: keyof BankPayoutDetails, value: string) => {
    onChange((prev) => ({
      ...prev,
      bank: {
        ...prev.bank,
        [field]: value,
      },
    }));
  };

  const updateWise = (field: keyof WisePayoutDetails, value: string) => {
    onChange((prev) => ({
      ...prev,
      wise: {
        ...prev.wise,
        [field]: value,
      },
    }));
  };

  const updatePayPal = (value: string) => {
    onChange((prev) => ({
      ...prev,
      paypalEmail: value,
    }));
  };

  const updateStripe = (value: string) => {
    onChange((prev) => ({
      ...prev,
      stripeEmail: value,
    }));
  };

  if (normMethod === "bank transfer" || normMethod === "bank") {
    const {
      accountHolderName,
      bankName,
      accountNumber,
      swiftBic,
      routingNumber,
      bankCountry,
      currency,
    } = formState.bank;

    return (
      <div className="space-y-3.5 pt-1 animate-in fade-in duration-200">


        <div>
          <label className="block text-xs font-semibold text-[#9CA3AF] mb-1.5">
            Account Holder Full Name *
          </label>
          <input
            type="text"
            placeholder="Full legal name on bank account"
            value={accountHolderName}
            onChange={(e) => updateBank("accountHolderName", e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#21202c] border border-white/10 text-white text-xs placeholder-[#6B7280] focus:outline-none focus:border-[#767EF6] transition-colors"
          />
          <span className="text-[11px] text-[#6B7280] mt-1 block">
            Must exactly match the legal name on your bank statement
          </span>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#9CA3AF] mb-1.5">
            Bank Name *
          </label>
          <input
            type="text"
            placeholder="e.g. Chase Bank / Barclays"
            value={bankName}
            onChange={(e) => updateBank("bankName", e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#21202c] border border-white/10 text-white text-xs placeholder-[#6B7280] focus:outline-none focus:border-[#767EF6] transition-colors"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#9CA3AF] mb-1.5">
            Account Number / IBAN *
          </label>
          <input
            type="text"
            placeholder="e.g. GB29NWBK60161331926819 or 123456789"
            value={accountNumber}
            onChange={(e) => updateBank("accountNumber", e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#21202c] border border-white/10 text-white text-xs font-mono placeholder-[#6B7280] focus:outline-none focus:border-[#767EF6] transition-colors"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#9CA3AF] mb-1.5">
              SWIFT / BIC Code *
            </label>
            <input
              type="text"
              placeholder="e.g. CHASUS33"
              value={swiftBic}
              onChange={(e) => updateBank("swiftBic", e.target.value.toUpperCase())}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#21202c] border border-white/10 text-white text-xs font-mono uppercase placeholder-[#6B7280] focus:outline-none focus:border-[#767EF6] transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#9CA3AF] mb-1.5">
              Routing / Sort Code <span className="text-[#6B7280] font-normal">(Optional)</span>
            </label>
            <input
              type="text"
              placeholder="e.g. 021000021"
              value={routingNumber || ""}
              onChange={(e) => updateBank("routingNumber", e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#21202c] border border-white/10 text-white text-xs font-mono placeholder-[#6B7280] focus:outline-none focus:border-[#767EF6] transition-colors"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#9CA3AF] mb-1.5">
              Bank Country *
            </label>
            <input
              type="text"
              placeholder="e.g. United States"
              value={bankCountry}
              onChange={(e) => updateBank("bankCountry", e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#21202c] border border-white/10 text-white text-xs placeholder-[#6B7280] focus:outline-none focus:border-[#767EF6] transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#9CA3AF] mb-1.5">
              Account Currency *
            </label>
            <select
              value={currency || "USD"}
              onChange={(e) => updateBank("currency", e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#21202c] border border-white/10 text-white text-xs focus:outline-none focus:border-[#767EF6] transition-colors"
            >
              {COMMON_CURRENCIES.map((c) => (
                <option key={c.code} value={c.code} className="bg-[#181720] text-white">
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    );
  }

  if (normMethod === "wise") {
    const { email, fullName, currency, wiseTag } = formState.wise;

    return (
      <div className="space-y-3.5 pt-1 animate-in fade-in duration-200">

        <div>
          <label className="block text-xs font-semibold text-[#9CA3AF] mb-1.5">
            Wise Registered Email *
          </label>
          <input
            type="email"
            placeholder="your-email@wise.com"
            value={email}
            onChange={(e) => updateWise("email", e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#21202c] border border-white/10 text-white text-xs placeholder-[#6B7280] focus:outline-none focus:border-[#767EF6] transition-colors"
          />
          <span className="text-[11px] text-[#6B7280] mt-1 block">
            The email address tied to your personal or business Wise account
          </span>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#9CA3AF] mb-1.5">
            Full Name on Wise Account *
          </label>
          <input
            type="text"
            placeholder="e.g. Johnathan Doe"
            value={fullName}
            onChange={(e) => updateWise("fullName", e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#21202c] border border-white/10 text-white text-xs placeholder-[#6B7280] focus:outline-none focus:border-[#767EF6] transition-colors"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#9CA3AF] mb-1.5">
              Receiving Currency *
            </label>
            <select
              value={currency || "USD"}
              onChange={(e) => updateWise("currency", e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#21202c] border border-white/10 text-white text-xs focus:outline-none focus:border-[#767EF6] transition-colors"
            >
              {COMMON_CURRENCIES.map((c) => (
                <option key={c.code} value={c.code} className="bg-[#181720] text-white">
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#9CA3AF] mb-1.5">
              Wise Tag / Handle <span className="text-[#6B7280] font-normal">(Optional)</span>
            </label>
            <input
              type="text"
              placeholder="e.g. @johnathan or +1..."
              value={wiseTag || ""}
              onChange={(e) => updateWise("wiseTag", e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#21202c] border border-white/10 text-white text-xs placeholder-[#6B7280] focus:outline-none focus:border-[#767EF6] transition-colors"
            />
          </div>
        </div>
      </div>
    );
  }

  if (normMethod === "paypal") {
    return (
      <div className="space-y-2 pt-1 animate-in fade-in duration-200">
        <label className="block text-xs font-semibold text-[#9CA3AF] mb-1.5">
          PayPal Email Address *
        </label>
        <input
          type="email"
          placeholder="partner@paypal.me"
          value={formState.paypalEmail}
          onChange={(e) => updatePayPal(e.target.value)}
          className="w-full px-3.5 py-2.5 rounded-xl bg-[#21202c] border border-white/10 text-white text-xs placeholder-[#6B7280] focus:outline-none focus:border-[#767EF6] transition-colors"
        />
        <span className="text-[11px] text-[#6B7280] block">
          Payouts will be sent directly to your verified PayPal balance
        </span>
      </div>
    );
  }

  return null;
}
