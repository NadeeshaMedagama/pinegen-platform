"use client";

import React, { useState } from "react";
import { Facebook, Instagram, Linkedin, Youtube } from "lucide-react";
import { useSafeTranslation } from "@/app/lib/useSafeTranslation";

interface ReferralEarnCardProps {
  referralLink: string;
  onSendInvite: (email: string) => Promise<void>;
  inviteLoading?: boolean;
}

function DiscordOutlineIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 34 34"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden
    >
      <path
        d="M20.6666 23.334L22 26.0006C22 26.0006 27.56 24.2273 29.3333 21.334C29.3333 20.0007 30.04 10.4673 25.3333 7.33398C23.3333 6.00065 20 5.33398 20 5.33398L18.6666 8.00065H16H13.3333L12.04 5.33398C12.04 5.33398 8.70663 6.00065 6.70663 7.33398C1.99997 10.4673 2.70663 20.0007 2.70663 21.334C4.47997 24.2273 10.04 26.0006 10.04 26.0006L11.3733 23.334"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M7.3335 21.334C14.0002 24.6673 18.0002 24.6673 24.6668 21.334"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 18C13.1046 18 14 17.1046 14 16C14 14.8954 13.1046 14 12 14C10.8954 14 10 14.8954 10 16C10 17.1046 10.8954 18 12 18Z"
        fill="currentColor"
      />
      <path
        d="M20 18C21.1046 18 22 17.1046 22 16C22 14.8954 21.1046 14 20 14C18.8954 14 18 14.8954 18 16C18 17.1046 18.8954 18 20 18Z"
        fill="currentColor"
      />
    </svg>
  );
}

function openShareWindow(url: string) {
  window.open(url, "_blank", "noopener,noreferrer,width=600,height=500");
}

const ReferralEarnCard: React.FC<ReferralEarnCardProps> = ({
  referralLink,
  onSendInvite,
  inviteLoading = false,
}) => {
  const { getTranslation } = useSafeTranslation("Referrals.dashboard.earnCard");
  const [copied, setCopied] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteError, setInviteError] = useState("");
  const [inviteSuccess, setInviteSuccess] = useState(false);
  const [socialToast, setSocialToast] = useState("");

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviteError("");
    setInviteSuccess(false);
    const trimmed = inviteEmail.trim();
    if (!trimmed) {
      setInviteError(
        getTranslation(
          "inviteErrorEmpty",
          "Please enter an email address.",
        ),
      );
      return;
    }
    try {
      await onSendInvite(trimmed);
      setInviteEmail("");
      setInviteSuccess(true);
      setTimeout(() => setInviteSuccess(false), 3000);
    } catch (err) {
      setInviteError(
        err instanceof Error
          ? err.message
          : getTranslation("inviteErrorGeneric", "Failed to send invitation."),
      );
    }
  };

  const shareUrl = encodeURIComponent(referralLink);

  const socialActions = [
    {
      label: "Facebook",
      icon: Facebook,
      onClick: () =>
        openShareWindow(
          `https://www.facebook.com/sharer/sharer.php?u=${shareUrl}`,
        ),
    },
    {
      label: "Instagram",
      icon: Instagram,
      onClick: async () => {
        await navigator.clipboard.writeText(referralLink);
        setSocialToast(getTranslation("copiedInstagram", "Link copied! Paste it in your Instagram profile or message."));
        setTimeout(() => setSocialToast(""), 4000);
      },
    },
    {
      label: "LinkedIn",
      icon: Linkedin,
      onClick: () =>
        openShareWindow(
          `https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}`,
        ),
    },
    {
      label: "Discord",
      icon: DiscordOutlineIcon,
      onClick: async () => {
        await navigator.clipboard.writeText(referralLink);
        openShareWindow("https://discord.com/channels/@me");
        setSocialToast(getTranslation("copiedDiscord", "Link copied! Paste it in your Discord channel or message."));
        setTimeout(() => setSocialToast(""), 4000);
      },
    },
    {
      label: "YouTube",
      icon: Youtube,
      onClick: async () => {
        await navigator.clipboard.writeText(referralLink);
        setSocialToast(getTranslation("copiedYoutube", "Link copied! Paste it in your YouTube video description."));
        setTimeout(() => setSocialToast(""), 4000);
      },
    },
  ];

  return (
    <>
      <style>{`
        .referral-earn-card input.referral-earn-link-field[type="text"] {
          background-color: #364153 !important;
          color: rgba(252, 250, 250, 0.8) !important;
        }
        .referral-earn-card button.referral-earn-primary-btn {
          background-color: #1d61ff !important;
          color: #ffffff !important;
        }
        .referral-earn-card button.referral-earn-primary-btn:hover:not(:disabled) {
          background-color: rgba(29, 97, 255, 0.9) !important;
        }
        .referral-earn-card input.referral-earn-email-field[type="email"] {
          background-color: transparent !important;
          color: #FCFAFA !important;
        }
        .referral-earn-card input.referral-earn-email-field[type="email"]:-webkit-autofill,
        .referral-earn-card input.referral-earn-email-field[type="email"]:-webkit-autofill:hover,
        .referral-earn-card input.referral-earn-email-field[type="email"]:-webkit-autofill:focus,
        .referral-earn-card input.referral-earn-email-field[type="email"]:-webkit-autofill:active {
          -webkit-text-fill-color: #FCFAFA !important;
          caret-color: #FCFAFA !important;
          -webkit-box-shadow: 0 0 0 1000px transparent inset !important;
          box-shadow: 0 0 0 1000px transparent inset !important;
          background-color: transparent !important;
          color: #FCFAFA !important;
        }
      `}</style>
      <section className="referral-earn-card rounded-2xl border border-[#5E5959] bg-[linear-gradient(180deg,rgba(53,65,237,0.1)_10%,rgba(0,0,0,0)_90%)] p-5 sm:p-8 md:p-10 overflow-hidden">
      <h2
        className="text-[#FCFAFA] font-medium mb-8 sm:mb-10 text-left"
        style={{ fontSize: "clamp(24px, 3.5vw, 38px)", lineHeight: 1.25 }}
      >
        {getTranslation("title", "Earn Free PineGen AI Credits")}
      </h2>

      <div className="space-y-8 sm:space-y-10 w-full">
        <div>
          <label className="block text-base text-[#D7D6D6] mb-2 font-medium">
            {getTranslation("shareLinkLabel", "Share Your Referral Link")}
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,17fr)_minmax(0,3fr)] gap-2 sm:gap-3 w-full ">
            <input
              type="text"
              readOnly
              value={referralLink}
              className="referral-earn-link-field min-w-0 w-full rounded-[10px] border border-[#4A5565] px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-[#1D61FF]/50"
            />
            <button
              type="button"
              onClick={handleCopy}
              className="referral-earn-primary-btn inline-flex items-center justify-center gap-2 w-full px-4 py-3 rounded-[10px] text-sm font-semibold transition-colors"
            >
              {copied
                ? getTranslation("copied", "Copied")
                : getTranslation("copy", "Copy")}
            </button>
          </div>
        </div>

        <form onSubmit={handleSendInvite}>
          <label className="block text-base text-[#D7D6D6] mb-2 font-medium">
            {getTranslation("emailInviteLabel", "Email An Invite")}
          </label>
          <div className="w-full sm:max-w-[75%]">
            <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-2 sm:gap-3">
            <input
              type="email"
              placeholder={getTranslation("emailPlaceholder", "Email")}
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              disabled={inviteLoading}
              className="referral-earn-email-field min-w-0 w-full rounded-[10px] border border-[#5E5959] px-4 py-3 text-sm placeholder:text-[#FCFAFA]/40 focus:outline-none focus:ring-1 focus:ring-[#1D61FF]/50 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={inviteLoading}
              className="referral-earn-primary-btn inline-flex items-center justify-center w-full px-4 py-3 rounded-[10px] text-sm font-semibold transition-colors disabled:opacity-60 whitespace-nowrap"
            >
              {inviteLoading
                ? getTranslation("sending", "Sending…")
                : getTranslation("sendInvitation", "Send Invitation")}
            </button>
            </div>
          </div>
          {inviteError && (
            <p className="mt-2 text-sm text-red-400">{inviteError}</p>
          )}
          {inviteSuccess && (
            <p className="mt-2 text-sm text-emerald-400">
              {getTranslation(
                "inviteSuccess",
                "Invitation sent successfully.",
              )}
            </p>
          )}
        </form>

        <div>
          <p className="text-base text-[#D7D6D6] mb-3 font-medium">
            {getTranslation("socialLabel", "Post to Social Media")}
          </p>
          <div className="flex flex-wrap gap-2 sm:gap-3">
            {socialActions.map(({ label, icon: Icon, onClick }) => (
              <button
                key={label}
                type="button"
                aria-label={getTranslation("shareOn", "Share on {platform}", {
                  platform: label,
                })}
                onClick={onClick}
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-[10px] bg-[#262626]  flex items-center justify-center text-[#F5F5F5] hover:text-[#1D61FF] transition-colors"
              >
                {label === "Discord" ? (
                  <Icon className="w-[18px] h-[18px] sm:w-[22px] sm:h-[22px]" />
                ) : (
                  <Icon className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={1.75} />
                )}
              </button>
            ))}
          </div>
          {socialToast && (
            <p className="mt-3 text-sm text-emerald-400">
              {socialToast}
            </p>
          )}
        </div>
      </div>
    </section>
    </>
  );
};

export default ReferralEarnCard;