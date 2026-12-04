"use client";

import React from "react";
import { motion } from "framer-motion";
import { Eye, Goal } from "lucide-react";
import { useTranslations } from "next-intl";

interface VisionMissionCard {
  icon: React.ReactNode;
  title: string;
  description: string;
}

const VisionMission: React.FC = () => {
  const t = useTranslations("AboutUs.visionMission");

  const cards: VisionMissionCard[] = [
    {
      icon: (
        <Eye className="w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 lg:w-16 lg:h-16" />
      ),
      title: t("vision.title"),
      description: t("vision.description"),
    },
    {
      icon: (
        <Goal className="w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 lg:w-16 lg:h-16" />
      ),
      title: t("mission.title"),
      description: t("mission.description"),
    },
  ];

  return (
    <section className="w-full bg-[#191919] py-8  ">
      <div className=" mx-auto px-4 sm:px-6 lg:px-8 flex justify-center items-center ">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-x-[50px]  lg:gap-[48px] md:mt-40  justify-center items-center      ">
          {cards.map((card, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              className="w-[80%] h-[250px] rounded-2xl p-6 sm:p-8 md:p-10 text-center flex flex-col justify-center 
              lg:w-[450px] lg:h-[345px] mx-auto md:w-[339px] md:h-[325px] "
              style={{
                background: "linear-gradient(to bottom, #2F3036, #050505)",
              }}
            >
              {/* Icon */}
              <div className="flex justify-center mb-4 sm:mb-5 md:mb-6 text-[#FCFAFA]">
                {card.icon}
              </div>

              {/* Title */}
              <h3 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-[#FCFAFA] mb-3 sm:mb-4 md:mb-10">
                {card.title}
              </h3>

              {/* Description */}
              <p className="text-[#FCFAFA] text-sm sm:text-base md:text-lg lg:text-xl leading-relaxed">
                {card.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default VisionMission;
