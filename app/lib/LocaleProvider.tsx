"use client";

import { NextIntlClientProvider } from "next-intl";
import { useLocale } from "./useLocale";
import { ReactNode, useState, useEffect } from "react";
// Static import so server and client have same initial messages (avoids hydration mismatch)
import enMessagesStatic from "../../messages/en.json";
import { resolveMessageLocale } from "@/lib/i18n/resolve-message-locale";

interface LocaleProviderProps {
  children: ReactNode;
}

// Static import map for all locales - HMR-friendly
const messageImports = {
  en: () => import("../../messages/en.json"),
  us: () => import("../../messages/en-us.json"),
  ar: () => import("../../messages/ar.json"),
  de: () => import("../../messages/de.json"),
  fr: () => import("../../messages/fr.json"),
  hi: () => import("../../messages/hi.json"),
  it: () => import("../../messages/it.json"),
  zh: () => import("../../messages/zh.json"),
} as const;

type MessageLocale = keyof typeof messageImports;

// Cache for English messages to use as fallback
let englishMessagesCache: any = null;
let englishLoadingPromise: Promise<any> | null = null;
let messagesLoaded = false;
const localeMessagesCache: Partial<Record<MessageLocale, any>> = {};

// Deep merge function to combine English (fallback) with locale messages
function deepMerge(target: any, source: any): any {
  const output = { ...target };
  if (isObject(target) && isObject(source)) {
    Object.keys(source).forEach((key) => {
      if (isObject(source[key]) && !Array.isArray(source[key])) {
        if (!(key in target)) {
          Object.assign(output, { [key]: source[key] });
        } else {
          output[key] = deepMerge(target[key], source[key]);
        }
      } else {
        Object.assign(output, { [key]: source[key] });
      }
    });
  }
  return output;
}

function isObject(item: any): boolean {
  return item && typeof item === "object" && !Array.isArray(item);
}

// Load English messages as fallback - ensure it's only loaded once
const loadEnglishMessages = async (): Promise<any> => {
  if (englishMessagesCache) {
    messagesLoaded = true;
    return englishMessagesCache;
  }
  if (englishLoadingPromise) return englishLoadingPromise;

  englishLoadingPromise = (async () => {
    try {
      const enModule = await messageImports.en();
      englishMessagesCache = enModule.default || enModule;
      messagesLoaded = true;
      return englishMessagesCache;
    } catch (error) {
      console.error("Failed to load English messages:", error);
      messagesLoaded = true;
      return {};
    } finally {
      englishLoadingPromise = null;
    }
  })();

  return englishLoadingPromise;
};

// Preload English messages immediately on module load for faster initial render (client-side only)
if (typeof window !== "undefined") {
  loadEnglishMessages().catch(() => {
    // Silently handle preload errors - will retry when needed
  });
}

// Use static en messages as initial state so SSR and first client paint match (fixes hydration)
const defaultMessages =
  (enMessagesStatic as any)?.default ?? (enMessagesStatic as any);

export function LocaleProvider({ children }: LocaleProviderProps) {
  const locale = useLocale();
  // Start with static en messages so server and client render the same text
  const [messages, setMessages] = useState<any>(() => defaultMessages);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const loadMessages = async () => {
      try {
        setIsLoading(true);
        const messageLocale = resolveMessageLocale(locale || "en") as MessageLocale;

        // Swap to cached bundle immediately so country switches don't flash stale text
        if (localeMessagesCache[messageLocale]) {
          setMessages(localeMessagesCache[messageLocale]);
        } else if (messageLocale === "en" && englishMessagesCache) {
          setMessages(englishMessagesCache);
        }

        const englishMessages = await loadEnglishMessages();
        if (cancelled) return;

        // English geo regions (uk/au/sg) and global en share en.json
        if (!messageLocale || messageLocale === "en") {
          localeMessagesCache.en = englishMessages;
          setMessages(englishMessages);
          setIsLoading(false);
          return;
        }

        // Try to load locale-specific messages using static import map
        try {
          const localeLoader = messageImports[messageLocale];
          if (localeLoader) {
            const messagesModule = await localeLoader();
            const localeMessages = messagesModule.default || messagesModule;

            // Deep merge: locale messages override English, but English fills in any missing keys
            const mergedMessages = deepMerge(englishMessages, localeMessages);
            localeMessagesCache[messageLocale] = mergedMessages;
            if (!cancelled) {
              setMessages(mergedMessages);
            }
          } else if (!cancelled) {
            setMessages(englishMessages);
          }
        } catch (error) {
          console.warn(
            `Failed to load messages for locale ${locale} (${messageLocale}), using English fallback`,
            error,
          );
          if (!cancelled) {
            setMessages(englishMessages);
          }
        }
        if (!cancelled) {
          setIsLoading(false);
        }
      } catch (error) {
        console.error("Failed to load messages:", error);
        const englishMessages = await loadEnglishMessages();
        if (!cancelled) {
          setMessages(englishMessages);
          setIsLoading(false);
        }
      }
    };

    loadMessages();
    return () => {
      cancelled = true;
    };
  }, [locale]);

  // While loading, use cached English messages or empty object
  // Always provide the NextIntlClientProvider to avoid context errors
  // Never return null - always render children to prevent blank page
  const currentMessages = messages || englishMessagesCache || {};
  const currentLocale =
    messages && locale && locale !== "en" && messages !== englishMessagesCache
      ? locale
      : "en";

  // Always render - never block on message loading
  return (
    <NextIntlClientProvider
      locale={currentLocale}
      messages={currentMessages}
      getMessageFallback={({ namespace, key, error }) => {
        // Try to find the message in the messages object first
        if (currentMessages && namespace && key) {
          try {
            const namespaceObj = currentMessages[namespace];
            if (namespaceObj && typeof namespaceObj === 'object' && key in namespaceObj) {
              const value = namespaceObj[key];
              if (value && typeof value === 'string') {
                return value;
              }
            }
          } catch (e) {
            // Fall through to return key path
          }
        }
        // Return the key as fallback instead of throwing an error
        const path = [namespace, key].filter((part) => part != null).join(".");
        return path;
      }}
      onError={(error) => {
        // Suppress MISSING_MESSAGE and ENVIRONMENT_FALLBACK errors
        if (
          error.code === "MISSING_MESSAGE" ||
          error.code === "ENVIRONMENT_FALLBACK"
        ) {
          // Only log if messages are fully loaded and the key truly doesn't exist
          if (process.env.NODE_ENV === "development" && messagesLoaded && currentMessages && Object.keys(currentMessages).length > 0) {
            // Check if the missing key actually exists in the messages
            const missingKey = error.message?.match(/`([^`]+)`/)?.[1];
            if (missingKey) {
              // Check if the key path exists in messages
              const keyParts = missingKey.split(".");
              let exists = false;
              let current: any = currentMessages;
              for (const part of keyParts) {
                if (current && typeof current === "object" && part in current) {
                  current = current[part];
                  exists = true;
                } else {
                  exists = false;
                  break;
                }
              }
              // Only warn if the key truly doesn't exist after messages are loaded
              if (!exists) {
                console.warn("Translation warning:", error.message);
              }
              // Silently ignore if key exists (false positive during render)
            }
          }
          // Silently ignore during initial load or if messages aren't loaded yet
        } else {
          console.error("Translation error:", error);
        }
      }}
    >
      {children}
    </NextIntlClientProvider>
  );
}
