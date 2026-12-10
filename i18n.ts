import { getRequestConfig } from "next-intl/server";
import {
  isKnownRequestLocale,
  messageFileForLocale,
  resolveMessageLocale,
} from "@/lib/i18n/resolve-message-locale";

export default getRequestConfig(async ({ requestLocale }) => {
  let locale = (await requestLocale) || "en";

  // Accept active geo prefixes (us/uk/au/sg/ar) and legacy language locales.
  if (!isKnownRequestLocale(locale)) {
    locale = "en";
  }

  const messageLocale = resolveMessageLocale(locale);

  // Load English messages as fallback
  let englishMessages = {};
  try {
    englishMessages = (await import(`./messages/en.json`)).default;
  } catch (error) {
    console.error("Failed to load English messages:", error);
  }

  // Load locale-specific messages (us → en-us.json, uk/au/sg → en.json, ar → ar.json, …)
  let localeMessages = {};
  const messageFile = messageFileForLocale(locale);
  try {
    localeMessages = (await import(`./messages/${messageFile}`)).default;
  } catch (error) {
    console.warn(
      `Failed to load messages for locale ${locale} (${messageFile}), using English fallback`,
      error,
    );
    localeMessages = englishMessages;
  }

  // Deep merge: locale messages override English, but English fills in missing keys
  const messages = deepMerge(englishMessages, localeMessages);

  return {
    // Keep the resolved message stem (en / us / ar / …) for next-intl consumers
    locale: messageLocale,
    messages,
    getMessageFallback({ namespace, key, error }) {
      const path = [namespace, key].filter((part) => part != null).join(".");
      return path;
    },
    onError(error) {
      if (error.code === "MISSING_MESSAGE") {
        if (process.env.NODE_ENV === "development") {
          console.warn("Missing translation:", error.message);
        }
      } else {
        console.error("Translation error:", error);
      }
    },
  };
});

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
