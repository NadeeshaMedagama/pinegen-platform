"use client";

import React, { Suspense } from "react";
import AuthFlow from "@/app/components/auth/AuthFlow";
import AuthBackground from "@/app/components/auth/AuthBackground";

// Define the core login logic and UI in a separate component
function LoginContent() {
  return (
    <div className="min-h-screen relative flex items-center justify-center overflow-hidden bg-[#0e1013]">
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

// The main page component now wraps LoginContent in Suspense
const LoginPage = () => {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#0e1013]">
          <div className="animate-spin w-8 h-8 border-2 border-white/30 border-t-white rounded-full"></div>
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
};

export default LoginPage;
