"use client";

import React, { Suspense } from "react";
import AuthFlow from "@/app/components/auth/AuthFlow";
import AuthBackground from "@/app/components/auth/AuthBackground";

// Define the core signup logic and UI in a separate component
function SignupContent() {
  return (
    <div className="min-h-[100dvh] h-[100dvh] relative flex items-center justify-center overflow-hidden bg-[#0e1013]">
      {/* Clean Dark Background */}
      <AuthBackground />

      {/* Auth Flow */}
      <div className="relative z-10 w-full">
        <Suspense
          fallback={
            <div className="min-h-screen flex items-center justify-center bg-[#0e1013]">
              <div className="animate-spin w-8 h-8 border-2 border-white/30 border-t-white rounded-full"></div>
            </div>
          }
        >
          <AuthFlow />
        </Suspense>
      </div>
    </div>
  );
}

// The main page component now wraps SignupContent in Suspense

const RegisterPage = () => {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#0e1013]">
          <div className="animate-spin w-8 h-8 border-2 border-white/30 border-t-white rounded-full"></div>
        </div>
      }
    >
      <SignupContent />
    </Suspense>
  );
};

export default RegisterPage;
