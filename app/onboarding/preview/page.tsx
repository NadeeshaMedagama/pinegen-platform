"use client";

import { useEffect, useState } from "react";
import { notFound } from "next/navigation";
import { OnboardingShell } from "../components/OnboardingShell";
import { DevScreenSelector } from "../components/DevScreenSelector";

export default function OnboardingPreviewPage() {
  const [access, setAccess] = useState<"checking" | "allowed" | "denied">("checking");
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
    fetch("/api/auth/user?t=" + Date.now(), {
      headers: { "Cache-Control": "no-cache" }
    })
      .then((res) => res.json())
      .then((data) => {
        const email = (data?.user?.email || "").toLowerCase();
        if (email.endsWith("@test.pinegen") || email.endsWith("@test.pingen") || email.endsWith("@test.pinegen.ai")) {
          setAccess("allowed");
        } else {
          setAccess("denied");
        }
      })
      .catch(() => setAccess("denied"));
  }, []);

  if (!isClient || access === "checking") return null;

  if (access === "denied") {
    notFound();
  }

  return (
    <div className="relative min-h-screen bg-[#0e1013]">
      <OnboardingShell />
      <DevScreenSelector />
    </div>
  );
}
