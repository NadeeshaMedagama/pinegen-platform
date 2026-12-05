"use client";

import { useMemo } from "react";
import { usePricingCms } from "@/app/contexts/PricingCmsContext";
import { cmsArrayFromKeyedMap } from "@/lib/cms/normalize-cms-payload";
import type { PricingPlanCmsOverride } from "@/lib/cms/types";

/** Plan-level CMS overrides keyed by plan id (hobby, pro, business, enterprise). */
export function usePricingPlanCmsById(): Map<string, PricingPlanCmsOverride> {
  const cms = usePricingCms();

  return useMemo(() => {
    const m = new Map<string, PricingPlanCmsOverride>();
    const list = cmsArrayFromKeyedMap<PricingPlanCmsOverride>(cms?.planOverrides);
    for (const o of list) {
      if (o?.id) m.set(o.id, o);
    }
    return m;
  }, [cms?.planOverrides]);
}
