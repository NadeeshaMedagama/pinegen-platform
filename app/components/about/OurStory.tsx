"use client";

import React from "react";
import { motion } from "framer-motion";
import { useTranslations } from "next-intl";

interface StoryItem {
  number: string;
  title: string;
  description: string;
}

const OurStory: React.FC = () => {
  const t = useTranslations("AboutUs.ourStory");

  const storyItems: StoryItem[] = [
    {
      number: "01",
      title: t("beginning.title"),
      description: t("beginning.description"),
    },
    {
      number: "02",
      title: t("discovery.title"),
      description: t("discovery.description"),
    },
    {
      number: "03",
      title: t("challenge.title"),
      description: t("challenge.description"),
    },
    {
      number: "04",
      title: t("solution.title"),
      description: t("solution.description"),
    },
  ];

  return (
    <section className="w-full bg-[#191919] py-8 sm:py-12 lg:py-0 md:mt-20 ">
      <div className="container mx-auto px-[40px]  lg:px-8">
        {/* Title */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12 md:mb-[200px] lg:mb-[100px] "
        >
          <h2 className="text-3xl sm:text-4xl md:text-5xl md:mb-40 md:mt-20 mt-2 lg:text-6xl xl:text-7xl font-bold text-[#FCFAFA]">
            {t("title")}
          </h2>
        </motion.div>

        {/* Story Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-20   lg:gap-x-[15px] md:gap-x-[100px] gap-y-[60px] md:gap-y-[100px] md:mt-0 mt-20 md:mb-0 mb-20   max-w-7xl mx-auto">
          {storyItems.map((item, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              className="flex flex-col w-full max-w-full md:w-[569px] md:h-[367px] mx-auto "
            >
              {/* Number */}
              <div className="mb-3 sm:mb-4 pb-5">
                <span className="text-4xl sm:text-5xl  md:text-6xl lg:text-7xl font-bold text-[#767EF6]">
                  {item.number}
                </span>
              </div>

              {/* Title */}
              <h3 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-[#FCFAFA] mb-3 sm:mb-4">
                {item.title}
              </h3>

              {/* Description */}
              <p className="text-[#FCFAFA]/70 font-semibold text-sm sm:text-base md:text-lg lg:text-xl leading-relaxed md:mt-6">
                {item.description.includes("\n\n") ? (
                  <>
                    {item.description.split("\n\n")[0]}
                    <br />
                    <span className="block mt-4">
                      {item.description.split("\n\n").slice(1).join("\n\n")}
                    </span>
                  </>
                ) : (
                  item.description
                )}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default OurStory;
