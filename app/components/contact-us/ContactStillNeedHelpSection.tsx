"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { resolveSupportRoute } from "@/app/lib/supportRoute";

import { getRegionFromPath } from "@/config/regions";
import { REGIONS_WITH_USER_MANUAL } from "@/lib/geo/geo-constants";

interface ContactStillNeedHelpSectionProps {
  title?: string;
  description?: string;
  buttonLabel?: string;
  buttonLink?: string;
}

/**
 * Bottom CTA banner - links to the support page for the visitor's geo region or CMS configured link.
 */
export default function ContactStillNeedHelpSection({
  title = "Still need help?",
  description = "Send us a message and our team will be happy to assist you.",
  buttonLabel = "Send Message",
  buttonLink,
}: ContactStillNeedHelpSectionProps) {
  const pathname = usePathname();
  const region = getRegionFromPath(pathname ?? "/");
  const supportHref = resolveSupportRoute(pathname ?? "/");
  let rawHref = (buttonLink || supportHref).trim();

  if (rawHref.includes("Juw") || rawHref.includes("juw") || rawHref === "/ Juw") {
    rawHref = region === "global"
      ? "/help-center/user-manual"
      : `/${region === "ar" ? "sa" : region}/user-manual`;
  } else if (rawHref === "/faq" || rawHref === "/help-center/frequently-asked-questions") {
    if (region && region !== "global" && region !== "ar") {
      rawHref = `/${region}/frequently-asked-questions`;
    }
  } else if (rawHref === "/manual" || rawHref === "/help-center/user-manual") {
    if (region && region !== "global" && region !== "ar" && REGIONS_WITH_USER_MANUAL.has(region)) {
      rawHref = `/${region}/user-manual`;
    }
  }

  const finalHref = rawHref;

  if (!title.trim() && !description.trim()) return null;

  return (
    <section className="mb-20 max-w-4xl md:mx-auto mx-5">
      <div className="flex flex-col gap-6 rounded-2xl px-6 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-10 sm:py-10">
        <div className="min-w-0 text-left">
          {title.trim() ? (
            <h2 className="text-xl sm:text-2xl font-bold text-[#767EF6] mb-2">
              {title}
            </h2>
          ) : null}
          {description.trim() ? (
            <p className="text-sm sm:text-base text-[#F5F5F5]/90 leading-relaxed">
              {description}
            </p>
          ) : null}
        </div>
        <Link
          href={finalHref}
          className="inline-flex shrink-0 items-center justify-center self-start sm:self-center rounded-full bg-[#3541ED] px-8 py-3 text-base font-semibold text-white hover:bg-[#2932b8] transition-colors"
        >
          {buttonLabel}
        </Link>
      </div>
    </section>
  );
}
