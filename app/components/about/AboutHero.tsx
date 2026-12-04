"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { useAuthCheck } from "@/app/lib/authUtils";
import { ROUTES } from "@/lib/routes";
import { useTranslations } from "next-intl";

interface AboutHeroProps {
  imageSrc?: string;
  imageAlt?: string;
}

const AboutHero: React.FC<AboutHeroProps> = ({
  imageAlt = "PineGen AI Team",
}) => {
  const { isAuthenticated } = useAuthCheck();
  const t = useTranslations("AboutUs.hero");

  return (
    <section
      className="relative w-full md:h-screen mb-20 md:mb-20 lg:mb-0 bg-[#191919] pt-10  md:pt-[250px] 
    lg:pt-[50px]  flex items-center justify-center "
    >
      <div className="container max-w-[1200px]   lg:px-8 px-[40px] ">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 lg:gap-16 items-center  ">
          {/* Left Side - Image */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="w-full order-2 lg:order-1 z-[11]"
          >
            <div className="relative rounded-2xl overflow-hidden lg:mt-0 md:mt-20">
              <Image
                src="https://cms.pinegen.ai/uploads/about_5b921c283c.jpg"
                alt={imageAlt}
                width={1200}
                height={800}
                sizes="(max-width: 1024px) 100vw, 50vw"
                priority
                className="w-full h-auto object-cover rounded-2xl"
              />
            </div>
          </motion.div>

          {/* Right Side - Content */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2, ease: "easeOut" }}
            className="w-full order-1 lg:order-2 flex flex-col justify-center "
          >
            <div className="space-y-4 sm:space-y-5 md:space-y-6">
              {/* Heading */}
              <div>
                <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-[clamp(28px,5vw,64px)]  font-bold leading-tight lg:mt-0 mt-20 md:mb-[50px]">
                  <span className="text-[#FCFAFA]">{t("title")}</span>
                  <br />
                  <span className="text-[#767EF6]">{t("titleHighlight")}</span>
                </h1>
              </div>

              {/* Body Text */}
              <p className="text-[#FCFAFA]  text-base sm:text-lg md:text-xl lg:text-2xl font-normal leading-relaxed max-w-[520px]">
                {t("description")}
              </p>

              {/* Get Started Button */}
              <div className="py-5 md:py-0   md:pt-4">
                <Link
                  href={isAuthenticated ? ROUTES.APP : "/signup"}
                  className="inline-flex items-center gap-2 px-4 sm:px-5 md:px-[24px] py-2.5 sm:py-3 md:py-[14px] bg-[#3541ED] text-[#FCFAFA] text-sm sm:text-base font-semibold rounded-[24px] hover:bg-[#3541ED]/90 transition-all duration-200 group"
                >
                  <span>{t("getStarted")}</span>
                  <svg
                    width="18"
                    height="18"
                    className="w-4 h-4 sm:w-5 sm:h-5 transform transition-transform group-hover:translate-x-1"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M5 12h14M12 5l7 7-7 7" />
                  </svg>
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default AboutHero;
