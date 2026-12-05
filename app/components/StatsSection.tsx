"use client";

import React from "react";
import Image from "next/image";
import { Star } from "lucide-react";
import { LazyMotion, domAnimation, m } from "framer-motion";
import { useTranslations } from 'next-intl';

// Avatar URLs - Using local images from statsUsers folder
const avatarUrls = [
  "/images/statsUsers/1.png",
  "/images/statsUsers/2.png",
  "/images/statsUsers/3.png",
  "/images/statsUsers/4.png",
  "/images/statsUsers/5.png",
];

const StatsSection: React.FC = () => {
  const t = useTranslations('Stats');

  return (
    <LazyMotion features={domAnimation}>
    <m.div
      className="w-full max-w-4xl mx-auto"
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, ease: "easeOut", delay: 0.5 }}
    >
      <m.div
        className="relative overflow-hidden rounded-2xl bg-transparent"
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.7 }}
      >
        <div className="relative z-10 py-3 px-3 sm:py-6 sm:px-4 lg:py-8 lg:px-6">
          <div className="text-center">
            {/* ⭐ Gradient Stars */}
            <div className="flex justify-center items-center mb-2 sm:mb-4 space-x-1 sm:space-x-2">
              {[...Array(5)].map((_, index) => (
                <m.div
                  key={index}
                  className="relative group cursor-pointer"
                  initial={{ opacity: 0, scale: 0, rotate: -180 }}
                  animate={{ opacity: 1, scale: 1, rotate: 0 }}
                  transition={{
                    duration: 0.6,
                    delay: 0.8 + index * 0.1,
                    ease: "easeOut",
                  }}
                  whileHover={{
                    scale: 1.3,
                    rotate: 10,
                    transition: { duration: 0.2 },
                  }}
                >
                  {/* Soft Glow Animation */}
                  <m.div
                    className="absolute inset-0 rounded-full"
                    animate={{
                      opacity: [0.4, 0.8, 0.4],
                      scale: [1, 1.2, 1],
                    }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                    style={{
                      background:
                        "radial-gradient(circle, rgba(255,0,229,0.6) 0%, rgba(84,62,255,0.4) 40%, rgba(0,178,255,0.3) 70%)",
                      filter: "blur(6px)",
                    }}
                  />

                  {/* Star Image with Enhanced Glow */}
                  <Image
                    src={`/images/stars/${(index % 5) + 1}.png`}
                    alt="Star"
                    width={24}
                    height={24}
                    className="relative transition-all duration-500 sm:w-10 sm:h-10"
                  />
                </m.div>
              ))}
            </div>

            {/* 👥 User Avatars */}
            <div className="flex justify-center items-center mb-2 sm:mb-3 -space-x-1 sm:-space-x-2 lg:-space-x-3">
              {avatarUrls.map((url, index) => (
                <m.div
                  key={index}
                  className="relative group cursor-pointer"
                  style={{ zIndex: 5 - index }}
                  initial={{ opacity: 0, scale: 0, x: -60 }}
                  animate={{ opacity: 1, scale: 1, x: 0 }}
                  transition={{
                    duration: 0.5,
                    delay: 1.2 + index * 0.1,
                    ease: "easeOut",
                  }}
                  whileHover={{
                    scale: 1.2,
                    x: index < 2 ? 4 : -4,
                    transition: { duration: 0.2 },
                  }}
                >
                  {/* Gradient Border */}
                  <div className="relative w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12 rounded-full p-0.5 bg-gradient-to-r from-[#FF00E5] via-[#543EFF] to-[#00B2FF]">
                    <div className="w-full h-full rounded-full overflow-hidden bg-black/20 backdrop-blur-sm">
                      <Image
                        src={url}
                        alt={`User ${index + 1}`}
                        width={32}
                        height={32}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110 sm:w-10 sm:h-10 lg:w-12 lg:h-12"
                        priority={index < 2}
                      />
                    </div>
                  </div>

                  {/* Glow on Hover */}
                  <m.div
                    className="absolute inset-0 rounded-full bg-gradient-to-r from-[#FF00E5] via-[#543EFF] to-[#00B2FF] opacity-0 group-hover:opacity-30 blur-sm"
                    animate={{
                      scale: [1, 1.1, 1],
                      opacity: [0, 0.3, 0],
                    }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                  />
                </m.div>
              ))}
            </div>

            {/* 🌍 Trust Text */}
            <m.div
              className="relative"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 1.8, ease: "easeOut" }}
            >
              <m.p
                className="text-gray-200 text-sm sm:text-lg lg:text-xl font-medium px-2"
                style={{
                  background:
                    "linear-gradient(135deg, #E0E0E0 0%, #B0B0B0 50%, #E0E0E0 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                }}
              >
                {t('trustText')}
              </m.p>

              {/* Subtle underline */}
              <m.div
                className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 h-0.5 bg-gradient-to-r from-transparent via-[#FF00E5] to-transparent w-24 sm:w-32 lg:w-40"
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: "6rem", opacity: 1 }}
                transition={{ duration: 1, delay: 2.2 }}
              />
            </m.div>
          </div>
        </div>
      </m.div>
    </m.div>
    </LazyMotion>
  );
};

export default StatsSection;
