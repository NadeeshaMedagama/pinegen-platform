"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { OnboardingShell } from "./components/OnboardingShell";
import dynamic from "next/dynamic";
import { useOnboardingStore } from "./stores/onboardingStore";

const DevScreenSelector = dynamic(
  () =>
    import("./components/DevScreenSelector").then(
      (mod) => mod.DevScreenSelector,
    ),
  { ssr: false },
);
import { ROUTES, routeHelpers } from "@/lib/routes";
import { isAllowedPostLoginReturnUrl } from "@/lib/postLoginReturnUrl";
import LoadingAnimation from "@/app/components/LoadingAnimation";

/** Read a safe post-onboarding destination from the current URL, else fall back to /app. */
function resolvePostOnboardingDestination(): string {
  if (typeof window === "undefined") return ROUTES.APP;
  const returnUrl = new URLSearchParams(window.location.search).get(
    "returnUrl",
  );
  if (returnUrl && isAllowedPostLoginReturnUrl(returnUrl)) {
    return returnUrl;
  }
  return ROUTES.APP;
}

export default function OnboardingPage() {
  const router = useRouter();
  const [access, setAccess] = useState<"checking" | "ok">("checking");

  // Signed-in users who still need onboarding may open this page; everyone else is routed away.
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const res = await fetch("/api/auth/user?t=" + Date.now(), {
          credentials: "include",
          headers: {
            "Cache-Control": "no-cache, no-store, must-revalidate",
            Pragma: "no-cache",
          },
        });
        const data = await res.json();
        if (cancelled) return;

        if (!data.user?.email) {
          router.replace(routeHelpers.loginRedirect(ROUTES.ONBOARDING));
          return;
        }
        if (data.user?.hasCompletedOnboarding === true) {
          router.replace(resolvePostOnboardingDestination());
          return;
        }
        // Clear a stuck submitting state if the user navigated back from /app
        useOnboardingStore.getState().setIsSubmitting(false);
        setAccess("ok");
      } catch {
        if (!cancelled) {
          router.replace(routeHelpers.loginRedirect(ROUTES.ONBOARDING));
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [router]);

  if (access !== "ok") {
    return (
      <div
        className="flex items-center justify-center overflow-hidden min-h-[100dvh] bg-[#0e1013]"
        style={{
          height: "100dvh",
          maxHeight: "100dvh",
          minHeight: "100dvh",
        }}
      >
        <LoadingAnimation size="large" color="#3d7bff" />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#0e1013]">
      <OnboardingShell />
      <DevScreenSelector />
    </div>
  );
}
