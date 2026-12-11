"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { getRegionFromPath } from "@/config/regions";
import { REGIONS_WITH_USER_MANUAL } from "@/lib/geo/geo-constants";

interface ContactBeforeContactSectionProps {
  title?: string;
  body?: string;
}

function resolveContactLink(rawHref: string, region: string): string {
  const cleanHref = rawHref.trim();

  // Fix broken / Juw link (Saudi user manual link typo)
  if (cleanHref.includes("Juw") || cleanHref.includes("juw") || cleanHref === "/ Juw") {
    return region === "global"
      ? "/help-center/user-manual"
      : `/${region === "ar" ? "sa" : region}/user-manual`;
  }

  // Localize FAQ link so users stay within their region
  if (cleanHref === "/faq" || cleanHref === "/help-center/frequently-asked-questions") {
    if (region && region !== "global" && region !== "ar") {
      return `/${region}/frequently-asked-questions`;
    }
    return "/help-center/frequently-asked-questions";
  }

  // Localize Manual link so users stay within their region
  if (cleanHref === "/manual" || cleanHref === "/help-center/user-manual") {
    if (
      region &&
      region !== "global" &&
      region !== "ar" &&
      REGIONS_WITH_USER_MANUAL.has(region)
    ) {
      return `/${region}/user-manual`;
    }
    return "/help-center/user-manual";
  }

  return cleanHref;
}

function LinkedText({ text, region }: { text: string; region: string }) {
  const parts = text.split(/(\[[^\]]+\]\([^)]+\))/g);

  return (
    <>
      {parts.map((part, index) => {
        const match = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
        if (!match) return <span key={index}>{part}</span>;

        const [, label, rawHref] = match;
        const resolvedHref = resolveContactLink(rawHref, region);
        const external = /^https?:\/\//i.test(resolvedHref);

        if (external) {
          return (
            <a
              key={index}
              href={resolvedHref}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4 hover:text-[#767EF6]"
            >
              {label}
            </a>
          );
        }

        return (
          <Link
            key={index}
            href={resolvedHref}
            className="underline underline-offset-4 hover:text-[#767EF6]"
          >
            {label}
          </Link>
        );
      })}
    </>
  );
}

export default function ContactBeforeContactSection({
  title = "Before You Contact Us",
  body,
}: ContactBeforeContactSectionProps) {
  const pathname = usePathname();
  const region = getRegionFromPath(pathname ?? "/");
  const paragraphs = (body ?? "")
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  if (!title.trim() && !paragraphs.length) return null;

  return (
    <section className="mb-20 max-w-4xl md:mx-auto mx-5" aria-label={title}>
      <div className="px-6 sm:px-14">
        {title.trim() ? (
          <h2 className="text-2xl font-bold text-[#F5F5F5]">{title}</h2>
        ) : null}
        {paragraphs.length ? (
          <div className="mt-10 space-y-8 text-lg leading-8 text-[#F5F5F5]/90">
            {paragraphs.map((paragraph, index) => (
              <p key={index}>
                <LinkedText text={paragraph} region={region} />
              </p>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
