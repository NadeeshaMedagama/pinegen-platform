"use client";

import React, { createContext, useContext } from "react";
import type { PricingCmsPayload } from "@/lib/cms/types";

const PricingCmsContext = createContext<Partial<PricingCmsPayload> | null>(null);

export function PricingCmsProvider({
  value,
  children,
}: {
  value: Partial<PricingCmsPayload> | null;
  children: React.ReactNode;
}) {
  return (
    <PricingCmsContext.Provider value={value ?? null}>
      {children}
    </PricingCmsContext.Provider>
  );
}

export function usePricingCms(): Partial<PricingCmsPayload> | null {
  return useContext(PricingCmsContext);
}
