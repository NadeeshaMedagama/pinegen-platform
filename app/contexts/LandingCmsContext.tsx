"use client";

import React, { createContext, useContext } from "react";
import type { HomeCmsPayload } from "@/lib/cms/types";

const LandingCmsContext = createContext<Partial<HomeCmsPayload> | null>(null);

export function LandingCmsProvider({
  value,
  children,
}: {
  value: Partial<HomeCmsPayload> | null;
  children: React.ReactNode;
}) {
  return (
    <LandingCmsContext.Provider value={value ?? null}>
      {children}
    </LandingCmsContext.Provider>
  );
}

export function useLandingCms(): Partial<HomeCmsPayload> | null {
  return useContext(LandingCmsContext);
}
