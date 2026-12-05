"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiMessageSquare,
  FiMail,
  FiCalendar,
  FiHelpCircle,
  FiChevronUp,
  FiChevronDown,
} from "react-icons/fi";

interface AffiliateSupportViewProps {
  onOpenFaq?: () => void;
}

interface FaqItem {
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    question: "When do I get paid?",
    answer:
      "Commissions are paid monthly by the 15th. Sales must clear a 30-day review period first. Full terms are on your Performance page.",
  },
  {
    question: "What counts as a qualifying referral?",
    answer:
      "A new user who clicks your link, signs up within 60 days, and completes a paid subscription. You earn 30% of their payments for their first 6 months.",
  },
  {
    question: "What if a referral requests a refund?",
    answer:
      "Commissions from refunded purchases are deducted from your next payout cycle.",
  },
  {
    question: "Can I promote other Pine Script tools?",
    answer:
      "Not without prior written consent while this agreement is active. See Section 2.2 of your Partner Agreement.",
  },
];

export default function AffiliateSupportView({
  onOpenFaq,
}: AffiliateSupportViewProps) {
  const [openIndexes, setOpenIndexes] = useState<number[]>([0, 1, 2, 3]);

  const toggleFaq = (index: number) => {
    if (openIndexes.includes(index)) {
      setOpenIndexes(openIndexes.filter((i) => i !== index));
    } else {
      setOpenIndexes([...openIndexes, index]);
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8 max-w-6xl">

      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          Partner Support
        </h1>
        <p className="text-xs sm:text-sm text-[#9CA3AF]">
          You have priority access to our team. We're here to help you succeed.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 rounded-2xl bg-[#181720] border border-white/5 hover:border-[#3541ED]/40 shadow-xs flex flex-col justify-between space-y-6 transition-all duration-200">
          <div className="space-y-4">
            <div className="w-10 h-10 rounded-xl bg-[#1a2035] border border-[#3541ED]/20 flex items-center justify-center text-[#5D6BFA]">
              <FiMessageSquare className="w-5 h-5" />
            </div>

            <div className="space-y-2">
              <h2 className="text-sm sm:text-base font-bold text-white tracking-tight">
                Live Chat
              </h2>
              <p className="text-xs text-[#9CA3AF] leading-relaxed">
                Connect directly with the PineGen AI partner team. Priority
                response time - we typically reply within a few hours.
              </p>
            </div>
          </div>

          <div>
            <a
              href="/help-center/support"
              className="w-full py-2.5 rounded-xl bg-[#21202c] hover:bg-[#3541ED] border border-white/5 hover:border-[#3541ED] text-xs sm:text-sm font-semibold text-white transition-all duration-200 text-center flex items-center justify-center cursor-pointer shadow-xs hover:shadow-lg hover:shadow-[#3541ED]/25"
            >
              Open Live Chat
            </a>
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-[#181720] border border-white/5 hover:border-[#3541ED]/40 shadow-xs flex flex-col justify-between space-y-6 transition-all duration-200">
          <div className="space-y-4">
            <div className="w-10 h-10 rounded-xl bg-[#1a2035] border border-[#3541ED]/20 flex items-center justify-center text-[#5D6BFA]">
              <FiMail className="w-5 h-5" />
            </div>

            <div className="space-y-2">
              <h2 className="text-sm sm:text-base font-bold text-white tracking-tight">
                Email Support
              </h2>
              <p className="text-xs text-[#9CA3AF] leading-relaxed">
                Send us a detailed message and we'll get back to you with
                everything you need. Always within 24 hours for partners.
              </p>
            </div>
          </div>

          <div>
            <a
              href="mailto:support@pinegen.ai"
              className="w-full py-2.5 rounded-xl bg-[#21202c] hover:bg-[#3541ED] border border-white/5 hover:border-[#3541ED] text-xs sm:text-sm font-semibold text-white transition-all duration-200 text-center flex items-center justify-center cursor-pointer shadow-xs hover:shadow-lg hover:shadow-[#3541ED]/25"
            >
              Email Partner Team
            </a>
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-[#181720] border border-white/5 hover:border-[#3541ED]/40 shadow-xs flex flex-col justify-between space-y-6 transition-all duration-200">
          <div className="space-y-4">
            <div className="w-10 h-10 rounded-xl bg-[#1a2035] border border-[#3541ED]/20 flex items-center justify-center text-[#5D6BFA]">
              <FiCalendar className="w-5 h-5" />
            </div>

            <div className="space-y-2">
              <h2 className="text-sm sm:text-base font-bold text-white tracking-tight">
                Schedule a Call
              </h2>
              <p className="text-xs text-[#9CA3AF] leading-relaxed">
                Need to talk through strategy, content ideas, sponsorship
                packages, or account details? Book a call with your partner
                contact.
              </p>
            </div>
          </div>

          <div>
            <a
              href="https://calendar.app.google/KvUrCWyT6eZ9iY9L8"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2.5 rounded-xl bg-[#21202c] hover:bg-[#3541ED] border border-white/5 hover:border-[#3541ED] text-xs sm:text-sm font-semibold text-white transition-all duration-200 text-center flex items-center justify-center cursor-pointer shadow-xs hover:shadow-lg hover:shadow-[#3541ED]/25"
            >
              Book a Call
            </a>
          </div>
        </div>
      </div>

      <div className="p-6 sm:p-7 rounded-2xl bg-[#181720] border border-white/5 shadow-xs space-y-6">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#1a2035] border border-[#3541ED]/20 flex items-center justify-center text-[#5D6BFA] shrink-0">
            <FiHelpCircle className="w-5 h-5" />
          </div>
          <div className="space-y-0.5">
            <h2 className="text-sm sm:text-base font-bold text-white tracking-tight">
              Partner FAQ
            </h2>
            <p className="text-xs text-[#9CA3AF] leading-relaxed">
              Answers to the most common questions about commissions, payouts,
              attribution, and what you can and cannot do.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {FAQ_ITEMS.map((item, index) => {
            const isOpen = openIndexes.includes(index);
            return (
              <div
                key={index}
                className="rounded-xl bg-[#14131B] border border-white/5 hover:border-[#3541ED]/40 overflow-hidden transition-all duration-200"
              >
                <button
                  type="button"
                  onClick={() => toggleFaq(index)}
                  className="w-full p-4 sm:p-5 text-left flex items-center justify-between gap-4 cursor-pointer group"
                >
                  <span className="text-xs sm:text-sm font-semibold text-white group-hover:text-[#5D6BFA] transition-colors">
                    {item.question}
                  </span>
                  <span className="text-[#9CA3AF] group-hover:text-[#5D6BFA] shrink-0 transition-colors">
                    {isOpen ? (
                      <FiChevronUp className="w-4 h-4" />
                    ) : (
                      <FiChevronDown className="w-4 h-4" />
                    )}
                  </span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2, ease: "easeInOut" }}
                      className="overflow-hidden"
                    >
                      <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-0 text-xs text-[#9CA3AF] leading-relaxed">
                        {item.answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
