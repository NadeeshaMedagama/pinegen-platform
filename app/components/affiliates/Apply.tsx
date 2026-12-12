"use client";

import React, { useState, useRef, useEffect } from "react";
import { FiCheck, FiCheckCircle, FiLoader, FiChevronDown } from "react-icons/fi";
import {
  FaYoutube,
  FaTwitter,
  FaInstagram,
  FaTiktok,
  FaTelegramPlane,
  FaDiscord,
  FaGlobe,
  FaChartLine,
  FaLayerGroup,
  FaUsers,
} from "react-icons/fa";
import {
  validatePlatformUrl,
  getPlatformUrlPlaceholder,
} from "@/lib/partnerships/platformUrlValidation";

interface CustomSelectProps {
  label: string;
  value: string;
  onChange: (val: string) => void;
  options: { label: string; value: string; icon?: React.ReactNode; badge?: string }[];
  placeholder: string;
}

function ModernSelect({ label, value, onChange, options, placeholder }: CustomSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedOption = options.find((opt) => opt.value === value);

  return (
    <div className="relative" ref={dropdownRef}>
      <label className="block text-xs font-semibold text-[#9CA3AF] mb-1.5">
        {label}
      </label>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`w-full px-4 py-2.5 rounded-lg bg-[#212126] border text-sm flex items-center justify-between transition-all duration-200 cursor-pointer ${isOpen
          ? "border-[#767EF6] ring-2 ring-[#767EF6]/20 bg-[#26262D]"
          : "border-white/10 hover:border-white/20 hover:bg-[#25252B]"
          }`}
      >
        <div className="flex items-center gap-2.5 truncate">
          {selectedOption ? (
            <>
              {selectedOption.icon && (
                <span className="text-[#767EF6] shrink-0">{selectedOption.icon}</span>
              )}
              <span className="text-white font-medium truncate">{selectedOption.label}</span>
            </>
          ) : (
            <span className="text-[#6B7280]">{placeholder}</span>
          )}
        </div>
        <FiChevronDown
          className={`w-4 h-4 text-[#9CA3AF] transition-transform duration-200 shrink-0 ml-2 ${isOpen ? "rotate-180 text-[#767EF6]" : ""
            }`}
        />
      </button>

      {isOpen && (
        <div className="absolute top-[calc(100%+6px)] left-0 right-0 z-50 rounded-xl bg-[#1C1C22]/95 backdrop-blur-xl border border-white/15 shadow-[0_12px_40px_rgba(0,0,0,0.6)] py-1.5 max-h-60 overflow-y-auto custom-scrollbar animate-in fade-in zoom-in-95 duration-150">
          {options.map((option) => {
            const isSelected = option.value === value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  onChange(option.value);
                  setIsOpen(false);
                }}
                className={`w-full px-3.5 py-2.5 text-xs text-left flex items-center justify-between transition-colors cursor-pointer group ${isSelected
                  ? "bg-[#3541ED]/20 text-white font-semibold"
                  : "text-[#D1D5DB] hover:bg-white/5 hover:text-white"
                  }`}
              >
                <div className="flex items-center gap-2.5 truncate">
                  {option.icon && (
                    <span
                      className={`shrink-0 transition-colors ${isSelected
                        ? "text-[#767EF6]"
                        : "text-[#9CA3AF] group-hover:text-[#767EF6]"
                        }`}
                    >
                      {option.icon}
                    </span>
                  )}
                  <span className="truncate">{option.label}</span>
                </div>
                {isSelected && (
                  <FiCheck className="w-3.5 h-3.5 text-[#767EF6] shrink-0 ml-2" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

const platformOptions = [
  { label: "YouTube", value: "YouTube", icon: <FaYoutube className="w-4 h-4 text-[#FF0000]" /> },
  { label: "TradingView", value: "TradingView", icon: <FaChartLine className="w-4 h-4 text-[#2962FF]" /> },
  { label: "X / Twitter", value: "X / Twitter", icon: <FaTwitter className="w-4 h-4 text-[#1DA1F2]" /> },
  { label: "Instagram", value: "Instagram", icon: <FaInstagram className="w-4 h-4 text-[#E4405F]" /> },
  { label: "TikTok", value: "TikTok", icon: <FaTiktok className="w-4 h-4 text-[#EE1D52]" /> },
  { label: "Telegram", value: "Telegram", icon: <FaTelegramPlane className="w-4 h-4 text-[#229ED9]" /> },
  { label: "Discord", value: "Discord", icon: <FaDiscord className="w-4 h-4 text-[#5865F2]" /> },
  { label: "Blog / Website", value: "Blog / Website", icon: <FaGlobe className="w-4 h-4 text-[#10B981]" /> },
  { label: "Other Platform", value: "Other", icon: <FaLayerGroup className="w-4 h-4 text-[#A855F7]" /> },
];

const audienceOptions = [
  { label: "Under 5,000 members/followers", value: "< 5,000", icon: <FaUsers className="w-3.5 h-3.5" /> },
  { label: "5,000 - 25,000 members/followers", value: "5,000 - 25,000", icon: <FaUsers className="w-3.5 h-3.5" /> },
  { label: "25,000 - 100,000 members/followers", value: "25,000 - 100,000", icon: <FaUsers className="w-3.5 h-3.5" /> },
  { label: "100,000+ members/followers", value: "100,000+", icon: <FaUsers className="w-3.5 h-3.5" /> },
];

export default function AffiliateApply() {
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    platform: "",
    channelUrl: "",
    audienceSize: "",
    contentDescription: "",
  });

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [urlError, setUrlError] = useState("");



  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    if (errorMsg) setErrorMsg("");
    if (name === "channelUrl") {
      const trimmed = value.trim();
      if (!trimmed) {
        setUrlError("");
      } else if (formData.platform) {
        const validation = validatePlatformUrl(formData.platform, trimmed);
        setUrlError(validation.isValid ? "" : validation.error || "");
      }
    }
  };

  const handleSelectChange = (name: "platform" | "audienceSize", value: string) => {
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    if (errorMsg) setErrorMsg("");
    if (name === "platform") {
      if (formData.channelUrl.trim()) {
        const validation = validatePlatformUrl(value, formData.channelUrl);
        setUrlError(validation.isValid ? "" : validation.error || "");
      } else {
        setUrlError("");
      }
    }
  };

  const handleUrlBlur = () => {
    const trimmed = formData.channelUrl.trim();
    if (!trimmed) {
      if (formData.platform) {
        const validation = validatePlatformUrl(formData.platform, "", { required: true });
        setUrlError(validation.error || "");
      } else {
        setUrlError("");
      }
      return;
    }
    const validation = validatePlatformUrl(formData.platform, trimmed, { required: true });
    if (!validation.isValid) {
      setUrlError(validation.error || "Please enter a valid URL.");
    } else {
      setUrlError("");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.firstName.trim() || !formData.email.trim()) {
      setErrorMsg("Please fill in all required fields.");
      return;
    }

    if (!formData.platform.trim()) {
      setErrorMsg("Please select your primary platform.");
      return;
    }

    const trimmedUrl = formData.channelUrl.trim();
    const validation = validatePlatformUrl(formData.platform, trimmedUrl, { required: true });
    if (!validation.isValid) {
      const err = validation.error || "Please enter a valid URL for the selected platform.";
      setUrlError(err);
      setErrorMsg(err);
      return;
    }
    const normalizedChannelUrl = validation.normalizedUrl || trimmedUrl;

    setSubmitting(true);
    setErrorMsg("");
    setUrlError("");

    try {
      const res = await fetch("/api/partnerships/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          channelUrl: normalizedChannelUrl,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        if (res.status >= 500) {
          throw new Error("Unable to submit application at this time. Please try again later or email partners@pinegen.ai.");
        }
        throw new Error(data?.error || "Failed to submit application.");
      }

      setSubmitted(true);
    } catch (err: any) {
      const msg = typeof err?.message === "string" ? err.message : "";
      if (
        !msg ||
        msg.includes("Mongo") ||
        msg.includes("connection") ||
        msg.includes("replica") ||
        msg.includes("ECONN") ||
        msg.includes("failed to fetch")
      ) {
        setErrorMsg("Unable to submit application at this time. Please try again later or email partners@pinegen.ai.");
      } else {
        setErrorMsg(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const partnerPerks = [
    "No commitment, explore the partnership first",
    "Full program terms shared before you sign anything",
    "Pro account activated immediately upon approval",
    "We work with YouTube, X, Instagram, Telegram & more",
    "Transparent, respectful partnership, always",
  ];

  return (
    <section
      id="partner-apply"
      className="py-20 sm:py-28 relative scroll-mt-20 overflow-hidden bg-[linear-gradient(180deg,#1A1335_0%,#12101E_15%,#0D0C0E_40%)]"
    >
      <div
        className="absolute bottom-0 right-0 w-[500px] h-[400px] bg-[#3541ED]/15 blur-[120px] pointer-events-none rounded-full"
        aria-hidden="true"
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          <div className="lg:col-span-5 space-y-6 pt-2">

            <h2 className=" text-2xl sm:text-3xl font-extrabold text-[#FCFAFA] tracking-tight leading-tight">
              Ready to Partner With Us?
            </h2>
            <p className="text-base sm:text-sm text-[#9CA3AF] leading-relaxed">
              We collaborate with the best educators and creators in the trading and Pine Script space. If that sounds like you, we'd love to connect.
            </p>

            <ul className="space-y-4 pt-4">
              {partnerPerks.map((perk, idx) => (
                <li key={idx} className="flex items-start gap-3 text-sm sm:text-base text-[#D1D5DB]">
                  <div className="w-5 h-5 rounded-full bg-[#3541ED]/20 text-[#767EF6] flex items-center justify-center shrink-0 mt-0.5">
                    <FiCheck className="w-3.5 h-3.5 stroke-[3]" />
                  </div>
                  <span>{perk}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-7">
            <div className="p-6 sm:p-10 rounded-2xl bg-[#18181B] border border-white/10 shadow-2xl relative">
              {submitted ? (
                <div className="text-center py-12 space-y-4 animate-fade-in">
                  <div className="w-16 h-16 rounded-full bg-[#10B981]/15 text-[#10B981] mx-auto flex items-center justify-center">
                    <FiCheckCircle className="w-8 h-8" />
                  </div>
                  <h3 className="text-2xl font-bold text-white">
                    Application Received!
                  </h3>
                  <p className="text-sm text-[#9CA3AF] max-w-md mx-auto leading-relaxed">
                    Thank you, <span className="text-white font-medium">{formData.firstName}</span>. Our partner team reviews every application carefully and will reach out to <span className="text-white font-medium">{formData.email}</span> within 24 hours.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setUrlError("");
                      setErrorMsg("");
                      setFormData({
                        firstName: "",
                        lastName: "",
                        email: "",
                        platform: "",
                        channelUrl: "",
                        audienceSize: "",
                        contentDescription: "",
                      });
                    }}
                    className="mt-4 px-6 py-2.5 rounded-full text-xs font-semibold text-white bg-white/10 hover:bg-white/15 transition-colors cursor-pointer"
                  >
                    Submit Another Application
                  </button>
                </div>
              ) : (
                <form noValidate onSubmit={handleSubmit} className="space-y-5">
                  <div>
                    <h3 className="text-2xl font-bold text-[#FCFAFA]">
                      Partner Application
                    </h3>
                    <p className="text-xs sm:text-sm text-[#9CA3AF] mt-1">
                      We review every application shortly
                    </p>
                  </div>

                  {errorMsg && (
                    <div className="p-3 rounded-lg bg-[#EF4444]/15 border border-[#EF4444]/30 text-xs text-[#EF4444]">
                      {errorMsg}
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#9CA3AF] mb-1.5">
                        First Name *
                      </label>
                      <input
                        type="text"
                        name="firstName"
                        required
                        value={formData.firstName}
                        onChange={handleChange}
                        placeholder="Alex"
                        className="w-full px-4 py-2.5 rounded-lg bg-[#212126] border border-white/10 text-white placeholder-[#6B7280] text-sm focus:outline-none focus:border-[#767EF6] transition-colors"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#9CA3AF] mb-1.5">
                        Last Name
                      </label>
                      <input
                        type="text"
                        name="lastName"
                        value={formData.lastName}
                        onChange={handleChange}
                        placeholder="Smith"
                        className="w-full px-4 py-2.5 rounded-lg bg-[#212126] border border-white/10 text-white placeholder-[#6B7280] text-sm focus:outline-none focus:border-[#767EF6] transition-colors"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#9CA3AF] mb-1.5">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      name="email"
                      required
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="alex@example.com"
                      className="w-full px-4 py-2.5 rounded-lg bg-[#212126] border border-white/10 text-white placeholder-[#6B7280] text-sm focus:outline-none focus:border-[#767EF6] transition-colors"
                    />
                  </div>

                  <ModernSelect
                    label="Primary Platform"
                    placeholder="Select your main platform"
                    value={formData.platform}
                    onChange={(val) => handleSelectChange("platform", val)}
                    options={platformOptions}
                  />

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-semibold text-[#9CA3AF]">
                        Channel / Profile URL
                      </label>
                      {formData.platform && (
                        <span className="text-[11px] text-[#767EF6] font-medium">
                          {formData.platform}
                        </span>
                      )}
                    </div>
                    <input
                      type="text"
                      inputMode="url"
                      name="channelUrl"
                      value={formData.channelUrl}
                      onChange={handleChange}
                      onBlur={handleUrlBlur}
                      placeholder={getPlatformUrlPlaceholder(formData.platform)}
                      className={`w-full px-4 py-2.5 rounded-lg bg-[#212126] border text-white placeholder-[#6B7280] text-sm focus:outline-none transition-colors ${
                        urlError
                          ? "border-[#EF4444] focus:border-[#EF4444] ring-1 ring-[#EF4444]/30"
                          : "border-white/10 focus:border-[#767EF6]"
                      }`}
                    />
                    {urlError && (
                      <p className="text-xs text-[#EF4444] mt-1.5 flex items-center gap-1 animate-in fade-in duration-150">
                        {urlError}
                      </p>
                    )}
                  </div>

                  <ModernSelect
                    label="Approximate Audience Size"
                    placeholder="Select your audience size"
                    value={formData.audienceSize}
                    onChange={(val) => handleSelectChange("audienceSize", val)}
                    options={audienceOptions}
                  />

                  <div>
                    <label className="block text-xs font-semibold text-[#9CA3AF] mb-1.5">
                      Tell us about your content & audience
                    </label>
                    <textarea
                      name="contentDescription"
                      rows={3}
                      value={formData.contentDescription}
                      onChange={handleChange}
                      placeholder="I create Pine Script and trading education content for retail traders on TradingView..."
                      className="w-full px-4 py-2.5 rounded-lg bg-[#212126] border border-white/10 text-white placeholder-[#6B7280] text-sm focus:outline-none focus:border-[#767EF6] transition-colors resize-none"
                    />
                  </div>


                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3.5 px-6 rounded-xl text-base font-semibold text-white bg-[#3541ED] hover:bg-[#2A34C7] disabled:opacity-50 active:scale-[0.99] transition-all  flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <FiLoader className="w-5 h-5 animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      "Submit Application"
                    )}
                  </button>

                  <p className="text-[11px] text-[#6B7280] text-center">
                    By submitting you agree that we may contact you at the email address provided. No spam, ever.
                  </p>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
