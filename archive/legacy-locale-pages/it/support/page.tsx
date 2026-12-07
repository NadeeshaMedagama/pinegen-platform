"use client";

import SupportPageClient from "@/app/support/SupportPageClient";
import { LocaleProvider } from "@/app/lib/LocaleProvider";

export default function ItSupportPage() {
  return (
    <LocaleProvider>
      <div className="min-h-screen bg-[#191919]">
        <SupportPageClient />
      </div>
    </LocaleProvider>
  );
}

