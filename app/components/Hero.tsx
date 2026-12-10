"use client";
import React, { useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import HeroSection from "./landing/hero";
import getConfig from "@/app/utils/config";
import type { PricingCurrencyContext } from "./pricing/pricingCurrencyContext";
import { isGccLandingPath } from "@/app/lib/gccLandingPath";

function LandingSectionFallback({ minHeight }: { minHeight: number }) {
  return (
    <div className="w-full bg-[#191919]" style={{ minHeight }} aria-hidden />
  );
}

// All sections are dynamic to keep the initial JS bundle lean and reduce TBT.
// HeroSection stays synchronous - it's the above-the-fold LCP content.
const KeyFeaturesOfPineGenAI = dynamic(
  () => import("./landing/KeyFeaturesOfPineGenAI"),
  {
    loading: () => <LandingSectionFallback minHeight={600} />,
  },
);
const TradingStrategy = dynamic(() => import("./landing/tradingStrategy"), {
  loading: () => <LandingSectionFallback minHeight={600} />,
});
const WhyChoose = dynamic(() => import("./landing/whyChoose"), {
  loading: () => <LandingSectionFallback minHeight={600} />,
});
const StartBuilding = dynamic(() => import("./landing/startBuilding"), {
  loading: () => <LandingSectionFallback minHeight={300} />,
});
const HeroPricingSection = dynamic(
  () => import("./landing/HeroPricingSection"),
  {
    loading: () => <LandingSectionFallback minHeight={700} />,
  },
);
const FAQ = dynamic(() => import("./landing/FAQ"), {
  loading: () => <LandingSectionFallback minHeight={720} />,
});
const ContactUs = dynamic(() => import("./landing/ContactUs"), {
  loading: () => <LandingSectionFallback minHeight={480} />,
});
const ProductOverview = dynamic(() => import("./landing/ProductOverview"), {
  loading: () => <LandingSectionFallback minHeight={420} />,
});
const FeaturedUserGuides = dynamic(
  () => import("./landing/FeaturedUserGuides"),
  {
    loading: () => <LandingSectionFallback minHeight={640} />,
  },
);

// YouTube Player API types
// test comment
declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}

// Helper function to get user IP
async function getUserIp() {
  try {
    const response = await fetch("/api/get-ip");
    const contentType = response.headers.get("content-type");
    if (!response.ok || !contentType?.includes("application/json")) {
      return null;
    }
    const text = await response.text();
    const data = JSON.parse(text) as { ip?: string };
    return data.ip ?? null;
  } catch (error) {
    if (process.env.NODE_ENV === "development") {
      console.error("Error getting IP:", error);
    }
    return null;
  }
}

// Helper function to get email by IP
async function getEmailByIp(ip: string) {
  try {
    const response = await fetch("/api/auth/email-by-ip", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ ip }),
    });
    const contentType = response.headers.get("content-type");
    if (!response.ok || !contentType?.includes("application/json")) {
      return null;
    }
    const text = await response.text();
    const data = JSON.parse(text) as { email?: string };
    return data.email ?? null;
  } catch (error) {
    if (process.env.NODE_ENV === "development") {
      console.error("Error getting email by IP:", error);
    }
    return null;
  }
}

import type { LandingFaqDisplayItem } from "./landing/FAQ";

type HeroProps = {
  showFeaturedResources?: boolean;
  pricingCurrencyContext?: PricingCurrencyContext | null;
  faqItems?: readonly LandingFaqDisplayItem[];
};

const Hero = ({
  showFeaturedResources = true,
  pricingCurrencyContext = null,
  faqItems,
}: HeroProps) => {
  const [showFeedbackDialog, setShowFeedbackDialog] = useState(false);
  const [feedbackRecordId, setFeedbackRecordId] = useState<string | null>(null);
  const [userIp, setUserIp] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [selectedFeedbackStatus, setSelectedFeedbackStatus] = useState<
    "satisfied" | "not_satisfied" | null
  >(null);
  const [showServerBusyAlert, setShowServerBusyAlert] = useState(false);
  const [showServerAvailableAlert, setShowServerAvailableAlert] =
    useState(false);
  const [isServerBusy, setIsServerBusy] = useState(false);
  const pollServerStatus = useRef<NodeJS.Timeout | null>(null);
  const pathname = usePathname();
  const isGccLandingPage = isGccLandingPath(pathname);

  // Animation variants for reusable animations

  useEffect(() => {
    let isMounted = true;

    // Defer IP, email, and feedback fetch until after LCP (3.5 seconds)
    const timer = setTimeout(async () => {
      const ip = await getUserIp();
      let email = null;
      let showFeedback = false;
      let recordId = null;

      if (ip) {
        email = await getEmailByIp(ip);
        try {
          const res = await fetch("/api/copy-feedback/check", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ip }),
          });
          if (res.ok) {
            const data = await res.json();
            showFeedback = data.showFeedback;
            recordId = data.recordId;
          }
        } catch (error) {
          if (process.env.NODE_ENV === "development") {
            console.error("Error checking feedback:", error);
          }
        }
      }

      // Check mount status once before updating state
      if (!isMounted) return;

      if (ip) {
        setUserIp(ip);
        if (email) setUserEmail(email);
        if (showFeedback && recordId) {
          setShowFeedbackDialog(true);
          setFeedbackRecordId(recordId);
          localStorage.setItem("pendingFeedbackRecordId", recordId);
        }
      }
    }, 3500);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, []);

  // Handle feedback submission
  const submitFeedback = async () => {
    if (!selectedFeedbackStatus || !feedbackRecordId) return;

    try {
      await fetch("/api/copy-feedback/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recordId: feedbackRecordId,
          status: selectedFeedbackStatus,
          message: feedbackMessage,
        }),
      });
      setShowFeedbackDialog(false);
      localStorage.removeItem("pendingFeedbackRecordId");
    } catch (error) {
      if (process.env.NODE_ENV === "development") {
        console.error("Error submitting feedback:", error);
      }
    }
  };

  // Handle feedback skip
  const submitIgnoreFeedback = async () => {
    if (!feedbackRecordId) return;

    try {
      await fetch("/api/copy-feedback/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recordId: feedbackRecordId,
          status: "ignored",
          message: "",
        }),
      });
      setShowFeedbackDialog(false);
      localStorage.removeItem("pendingFeedbackRecordId");
    } catch (error) {
      if (process.env.NODE_ENV === "development") {
        console.error("Error submitting feedback:", error);
      }
    }
  };

  // Handle feedback dialog close
  const handleCloseFeedbackDialog = () => {
    setShowFeedbackDialog(false);
  };

  const checkServerStatus = async () => {
    // Get API URL from config API (server-side env var)
    const apiUrl = getConfig().BACKEND_URL;

    try {
      const res = await fetch(`${apiUrl}/run/status`);
      const data = await res.json();
      return data.is_deepseek_running;
    } catch {
      // If error, assume busy
      return true;
    }
  };

  useEffect(() => {
    let isMounted = true;
    if (isServerBusy) {
      pollServerStatus.current = setInterval(async () => {
        const busy = await checkServerStatus();
        if (!isMounted) return;
        if (!busy) {
          setIsServerBusy(false);
          setShowServerBusyAlert(false);
          setShowServerAvailableAlert(true);
          if (pollServerStatus.current) clearInterval(pollServerStatus.current);
          setTimeout(() => {
            if (isMounted) setShowServerAvailableAlert(false);
          }, 2000);
        }
      }, 2000); // Poll every 2 seconds
    }
    return () => {
      isMounted = false;
      if (pollServerStatus.current) clearInterval(pollServerStatus.current);
    };
  }, [isServerBusy]);

  useEffect(() => {
    let isMounted = true;
    const handleVisibilityChange = async () => {
      if (document.visibilityState === "visible") {
        if (localStorage.getItem("showFeedbackOnReturn") === "true") {
          let recordId = localStorage.getItem("pendingFeedbackRecordId");
          let ip = userIp;
          let email = userEmail;
          if (!ip) {
            ip = await getUserIp();
          }
          if (!email && ip) {
            email = await getEmailByIp(ip);
          }

          let showFeedback = false;
          let newRecordId = null;

          if (ip) {
            try {
              const res = await fetch("/api/copy-feedback/check", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ip, email }),
              });
              if (res.ok) {
                const data = await res.json();
                showFeedback = data?.showFeedback;
                newRecordId = data?.recordId;
              }
            } catch (err) {
              // Silently catch check feedback error
              if (process.env.NODE_ENV === "development") {
                console.error("Error checking feedback:", err);
              }
            }
          }

          // Check mount status once before updating state
          if (!isMounted) return;

          if (ip) setUserIp(ip);
          if (email) setUserEmail(email);

          if (showFeedback && newRecordId) {
            setFeedbackRecordId(newRecordId);
            setShowFeedbackDialog(true);
            localStorage.setItem("pendingFeedbackRecordId", newRecordId);
          } else {
            setShowFeedbackDialog(false);
            setFeedbackRecordId(null);
            localStorage.removeItem("pendingFeedbackRecordId");
          }
          localStorage.removeItem("showFeedbackOnReturn");
        }
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      isMounted = false;
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [userIp, userEmail]);

  return (
    <div>
      {/* HERO SECTION WITH VIDEO BACKGROUND */}
      <HeroSection />

      {/* Key Features Of PineGenAI Section */}
      <KeyFeaturesOfPineGenAI />

      {/* Trading Strategy Section */}
      <TradingStrategy />

      {/* Why Choose Section */}
      <WhyChoose />

      {/* Pricing Section */}
      <HeroPricingSection currencyContext={pricingCurrencyContext} />

      {/* Start Building Section */}
      <StartBuilding quoteKey="landing" bgColor="transparent" />

      {/*Featured User Guides Section*/}
      {showFeaturedResources && <FeaturedUserGuides />}

      {/* Product overview section  */}
      <ProductOverview
        showCaseStudyButton={showFeaturedResources && !isGccLandingPage}
      />

      {/* FAQ Section */}
      <FAQ items={faqItems} />

      {/* Contact Us section */}
      <ContactUs />
    </div>
  );
};

export default Hero;
