"use client";

import AboutHero from "@/app/components/about/AboutHero";
import OurStory from "@/app/components/about/OurStory";
import VisionMission from "@/app/components/about/VisionMission";
import StartBuilding from "@/app/components/landing/startBuilding";
import { LocaleProvider } from "@/app/lib/LocaleProvider";

const AboutUsPage = () => {
  return (
    <LocaleProvider>
      <div className="min-h-screen bg-[#191919] text-[#FCFAFA]">
        <AboutHero />
        <OurStory />
        <VisionMission />
        <StartBuilding quoteKey="about" />
      </div>
    </LocaleProvider>
  );
};

export default AboutUsPage;

