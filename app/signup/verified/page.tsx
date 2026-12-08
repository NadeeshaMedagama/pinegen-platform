import { redirect } from "next/navigation";
import { isAllowedPostLoginReturnUrl } from "@/lib/postLoginReturnUrl";
import { verifyAuthFlowToken } from "@/lib/authFlowJwt";
import VerifiedClient from "./VerifiedClient";

import { Metadata } from "next";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

export default async function VerifiedPage({
  searchParams,
}: {
  searchParams: Promise<{ destination?: string; t?: string }>;
}) {
  const params = await searchParams;
  const destParam = params.destination || "/app";
  const token = params.t;

  const safeDestination = isAllowedPostLoginReturnUrl(destParam)
    ? destParam
    : "/app";

  if (!token) {
    redirect(safeDestination);
  }

  const verifyResult = verifyAuthFlowToken(token, "analytics_track");
  if (!verifyResult.valid) {
    redirect(safeDestination);
  }

  return (
    <div className="relative z-[100] flex min-h-screen items-center justify-center bg-dark p-4 md:p-6 font-sans text-white">
      <VerifiedClient safeDestination={safeDestination} token={token} />
    </div>
  );
}
