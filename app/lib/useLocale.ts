'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { isTrialPathname } from '@/lib/trial-route';
import {
  getCurrentLanguageFromPath,
  getUserLanguagePreference,
  setUserLanguagePreference,
  isLegacyLanguagePreference,
  LANGUAGE_PREFERENCE_CHANGED_EVENT,
  getTrialRegionPreference,
  type SupportedLanguage,
} from './languageUtils';

function resolveLocale(
  pathname: string,
  preference: SupportedLanguage | null,
): SupportedLanguage {
  const fromPath = getCurrentLanguageFromPath(pathname);
  if (fromPath !== 'en') {
    return fromPath;
  }

  if (isTrialPathname(pathname)) {
    return 'en';
  }

  // On global / English GEO paths, only honor legacy language prefs (de/hi/…).
  // Ignore stale us/ar/fr left in localStorage after switching regions in the navbar.
  if (preference && preference !== 'en' && preference !== 'fr' && isLegacyLanguagePreference(preference)) {
    return preference;
  }

  return 'en';
}

export function useLocale() {
  const pathname = usePathname();
  const [preference, setPreference] = useState<SupportedLanguage | null>(null);

  useEffect(() => {
    const fromPath = getCurrentLanguageFromPath(pathname);

    if (fromPath !== 'en') {
      setUserLanguagePreference(fromPath);
      setPreference(fromPath);
      return;
    }

    const syncPreference = () => {
      const stored = getUserLanguagePreference();
      if (isTrialPathname(pathname)) {
        setPreference("en");
        return;
      }
      if (stored === "us" || stored === "ar" || stored === "fr") {
        setPreference("en");
        return;
      }
      setPreference(stored);
    };

    syncPreference();
    window.addEventListener(LANGUAGE_PREFERENCE_CHANGED_EVENT, syncPreference);
    return () =>
      window.removeEventListener(
        LANGUAGE_PREFERENCE_CHANGED_EVENT,
        syncPreference,
      );
  }, [pathname]);

  const locale = useMemo(
    () => resolveLocale(pathname, preference),
    [pathname, preference],
  );

  return locale;
}
