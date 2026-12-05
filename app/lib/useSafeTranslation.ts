"use client";

import { useEffect, useState, useCallback } from "react";
import { useTranslations } from "next-intl";
import { useLocale } from "./useLocale";

function applyValues(
  text: string,
  values?: Record<string, string | number>,
): string {
  if (!values) return text;
  return Object.entries(values).reduce(
    (result, [name, value]) =>
      result.replace(new RegExp(`\\{${name}\\}`, "g"), String(value)),
    text,
  );
}

/**
 * next-intl hook with hydration-safe fallbacks (same pattern as PricingFAQ / StartBuilding).
 */
export function useSafeTranslation(namespace: string) {
  const locale = useLocale();
  const t = useTranslations(namespace);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    setIsHydrated(true);
  }, [locale]);

  const getTranslation = useCallback(
    (
      key: string,
      fallback: string,
      values?: Record<string, string | number>,
    ) => {
      const formattedFallback = applyValues(fallback, values);

      if (!isHydrated) {
        return formattedFallback;
      }

      try {
        const translated = values ? t(key, values) : t(key);
        const fullKey = `${namespace}.${key}`;

        if (
          !translated ||
          translated === fullKey ||
          translated === key ||
          translated === `${namespace}.${key}`
        ) {
          return formattedFallback;
        }

        return translated;
      } catch {
        return formattedFallback;
      }
    },
    [isHydrated, locale, namespace, t],
  );

  return { t, getTranslation, isHydrated, locale };
}
