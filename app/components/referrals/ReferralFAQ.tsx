"use client";

import React, { useState } from "react";
import { useSafeTranslation } from "@/app/lib/useSafeTranslation";
import FaqAccordionItem from "@/app/components/faq/FaqAccordionItem";

const FAQ_KEYS = ["q1", "q2", "q3", "q4", "q5", "q6", "q7"] as const;

const FAQ_FALLBACK: Record<
  (typeof FAQ_KEYS)[number],
  { question: string; answer: string }
> = {
  q1: {
    question: "How do you get a referral link?",
    answer:
      "Log in to PineGen AI, open the Referrals page, create your account, and copy your unique referral link. You can share it with friends, trading communities, or team members.",
  },
  q2: {
    question: "How do I earn credits?",
    answer:
      "You earn credits when someone joins PineGen AI using your referral link, verifies their email, and starts using the platform.",
  },
  q3: {
    question: "How many credits can I earn?",
    answer:
      "You can earn credits for valid signups and extra rewards when referred users upgrade to Pro or Business.",
  },
  q4: {
    question:
      "Will I still get credits if my referral uses a different email?",
    answer:
      "Credits are only awarded when the referral is connected to your referral link or code during signup.",
  },
  q5: {
    question: "When are credits added to my account?",
    answer:
      "Credits are added automatically after the referral is verified, upgraded, or marked as valid.",
  },
  q6: {
    question: "Can I refer myself?",
    answer:
      "No. Self-referrals, duplicate accounts, fake signups, and suspicious activity are not eligible for rewards.",
  },
  q7: {
    question: "How can I keep track of my progress?",
    answer:
      "Once you signup and login to your account, you can view a dashboard with all important metrics including conversations and credits earned in real-time so you can see how your link is performing.",
  },
};

const ReferralFAQ: React.FC = () => {
  const { getTranslation } = useSafeTranslation("Referrals.faq");
  const [openFaqKey, setOpenFaqKey] = useState<string | null>(null);

  const toggleFaq = (key: string) => {
    setOpenFaqKey((current) => (current === key ? null : key));
  };

  return (
    <section className="relative w-full flex flex-col items-center justify-center overflow-hidden bg-[#191919] py-12 sm:py-16 lg:py-20">
      <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 md:px-8 lg:px-12">
        <div className="text-center">
          <h2 className="text-[#767EF6] sm:mb-4 md:mb-6 text-2xl md:text-3xl lg:text-[40px] !leading-8 md:!leading-10 lg:!leading-[55px] text-center mx-auto font-extrabold">
            {getTranslation("title", "PineGen AI referral program FAQs:")}
          </h2>
        </div>

        <div className="space-y-4 md:space-y-6 mt-12">
          {FAQ_KEYS.map((key) => {
            const fallback = FAQ_FALLBACK[key];
            const question = getTranslation(
              `items.${key}.question`,
              fallback.question,
            );
            const answer = getTranslation(`items.${key}.answer`, fallback.answer);

            return (
              <FaqAccordionItem
                key={key}
                id={`referral-faq-${key}`}
                isOpen={openFaqKey === key}
                onToggle={() => toggleFaq(key)}
                question={question}
              >
                <p className="text-white font-semibold md:text-base lg:text-lg text-sm text-left leading-relaxed">
                  {answer}
                </p>
              </FaqAccordionItem>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default ReferralFAQ;
