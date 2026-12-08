"use client";
import { useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ROUTES } from "@/lib/routes";

function PaymentResultPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const payment = searchParams.get("payment");
  const generations = searchParams.get("generations");
  const pkg = searchParams.get("package");

  useEffect(() => {
    // After payment, check if user has set password
    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/auth/user", { method: "GET" });
        if (res.ok) {
          const data = await res.json();
          if (data.user && data.user.hasSetPassword === false) {
            // Redirect to activate page (or signup page)
            router.push(
              `/activate?email=${encodeURIComponent(data.user.email)}`
            );
            return;
          }
        }
      } catch {}
      // Default: redirect to chat
      router.push(ROUTES.APP);
    }, 2000);
    return () => clearTimeout(timer);
  }, [router]);

  if (payment === "success") {
    return (
      <div className="min-h-[calc(100vh-20px)] flex items-center justify-center bg-[#191919] text-white">
        <div className="text-center bg-[#18171C] p-8 rounded-2xl">
          <svg
            className="h-12 w-12 mx-auto mb-4 text-green-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M5 13l4 4L19 7"
            />
          </svg>
          <h1 className="text-2xl font-bold mb-2">Thank you!</h1>
          {generations ? (
            <p className="mb-2">
              Your purchase of <b>{generations}</b> extra Credits
              {pkg ? ` for the ${pkg} package` : ""} was successful.
            </p>
          ) : (
            <p className="mb-2">Your payment was successful.</p>
          )}
          <p className="text-green-400 font-semibold">Redirecting to chat...</p>
        </div>
      </div>
    );
  }

  // Default: failure
  return (
    <div className="min-h-[calc(100vh-20px)] flex items-center justify-center bg-[#191919] text-white">
      <div className="text-center bg-[#18171C] p-8 rounded-2xl">
        <svg
          className="h-12 w-12 mx-auto mb-4 text-red-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M6 18L18 6M6 6l12 12"
          />
        </svg>
        <h1 className="text-2xl font-bold mb-2">Payment Failed</h1>
        <p className="mb-2">
          Your payment could not be processed. Please try again or contact
          support.
        </p>
        <p className="text-red-400 font-semibold">Redirecting to chat...</p>
      </div>
    </div>
  );
}

export default function PaymentResultPage() {
  return (
    <Suspense>
      <PaymentResultPageInner />
    </Suspense>
  );
}
