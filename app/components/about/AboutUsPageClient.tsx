"use client";

import React, { useEffect } from "react";
import { sendGTMEvent } from "@next/third-parties/google";
import AboutHero from "@/app/components/about/AboutHero";
import OurStory from "@/app/components/about/OurStory";
import VisionMission from "@/app/components/about/VisionMission";
import StartBuilding from "@/app/components/landing/startBuilding";

const AboutUsPageClient: React.FC = () => {
  useEffect(() => {
    // --- GOOGLE ANALYTICS: Event Tracking ---
    // Trigger page_view event for the about us page
    try {
      sendGTMEvent({
        event: "page_view_manual",
        page_name: "about_us",
      });
    } catch (error) {
      console.debug("GTM event error:", error);
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#191919] text-[#FCFAFA]">
      <AboutHero />
      <OurStory />
      <VisionMission />
      <StartBuilding quoteKey="about" />
    </div>
  );
};

export default AboutUsPageClient;
