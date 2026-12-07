
export interface ValidationResult {
  isValid: boolean;
  error?: string;
  normalizedUrl?: string;
}

const RESERVED_INSTAGRAM_PATHS = new Set([
  "p",
  "reel",
  "reels",
  "stories",
  "explore",
  "direct",
  "accounts",
  "developer",
  "about",
  "legal",
  "tv",
]);

const RESERVED_TWITTER_PATHS = new Set([
  "home",
  "explore",
  "notifications",
  "messages",
  "settings",
  "search",
  "i",
  "tos",
  "privacy",
  "intent",
  "share",
]);

const RESERVED_YOUTUBE_PATHS = new Set([
  "watch",
  "shorts",
  "feed",
  "playlist",
  "live",
  "results",
  "settings",
  "premium",
  "gaming",
  "about",
]);


export function getPlatformUrlPlaceholder(platform: string): string {
  switch (platform) {
    case "YouTube":
      return "https://youtube.com/@YourChannel";
    case "TradingView":
      return "https://tradingview.com/u/YourUsername";
    case "Instagram":
      return "https://instagram.com/YourUsername";
    case "X / Twitter":
      return "https://x.com/YourHandle";
    case "TikTok":
      return "https://tiktok.com/@YourUsername";
    case "Telegram":
      return "https://t.me/YourChannel";
    case "Discord":
      return "https://discord.gg/YourInvite";
    case "Blog / Website":
      return "https://yourwebsite.com";
    case "Other":
      return "Channel Link";
    default:
      return "Channel Link";
  }
}


export function parseAndNormalizeUrl(rawUrl: string): { url: URL; normalized: string } | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;


  if (/\s/.test(trimmed)) return null;

  const withProtocol = /^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    const hostname = parsed.hostname.toLowerCase();

    if (!hostname.includes(".") || hostname.startsWith(".") || hostname.endsWith(".")) {
      return null;
    }
    return { url: parsed, normalized: parsed.href };
  } catch {
    return null;
  }
}


export function detectUrlPlatform(rawUrl: string): string | null {
  const parsed = parseAndNormalizeUrl(rawUrl);
  if (!parsed) return null;
  const hostname = parsed.url.hostname.toLowerCase();

  if (hostname === "youtube.com" || hostname.endsWith(".youtube.com") || hostname === "youtu.be") {
    return "YouTube";
  }
  if (hostname === "tradingview.com" || hostname.endsWith(".tradingview.com")) {
    return "TradingView";
  }
  if (hostname === "instagram.com" || hostname.endsWith(".instagram.com")) {
    return "Instagram";
  }
  if (
    hostname === "twitter.com" ||
    hostname.endsWith(".twitter.com") ||
    hostname === "x.com" ||
    hostname.endsWith(".x.com")
  ) {
    return "X / Twitter";
  }
  if (hostname === "tiktok.com" || hostname.endsWith(".tiktok.com")) {
    return "TikTok";
  }
  if (
    hostname === "t.me" ||
    hostname === "telegram.me" ||
    hostname === "telegram.dog" ||
    hostname.endsWith(".telegram.org")
  ) {
    return "Telegram";
  }
  if (
    hostname === "discord.gg" ||
    hostname === "discord.com" ||
    hostname.endsWith(".discord.com") ||
    hostname === "discordapp.com" ||
    hostname.endsWith(".discordapp.com")
  ) {
    return "Discord";
  }
  return null;
}


export function validatePlatformUrl(
  platform: string,
  url: string,
  options: { required?: boolean } = {}
): ValidationResult {
  const trimmed = (url || "").trim();

  if (!trimmed) {
    if (options.required) {
      return { isValid: false, error: "Channel / Profile URL is required." };
    }
    return { isValid: true, normalizedUrl: "" };
  }

  const parsed = parseAndNormalizeUrl(trimmed);
  if (!parsed) {
    return { isValid: false, error: "Please enter a valid URL." };
  }

  const { url: urlObj, normalized } = parsed;
  const hostname = urlObj.hostname.toLowerCase();
  const rawPath = urlObj.pathname.replace(/\/+$/, "");
  const segments = rawPath.split("/").filter(Boolean);

  if (!platform) {
    return {
      isValid: false,
      error: "Please select your primary platform for this URL.",
    };
  }

  const detectedPlatform = detectUrlPlatform(trimmed);
  if (
    detectedPlatform &&
    detectedPlatform !== platform &&
    platform !== "Other" &&
    platform !== "Blog / Website"
  ) {
    const example = getPlatformUrlPlaceholder(platform);
    if (platform === "YouTube") {
      return {
        isValid: false,
        error: `You selected YouTube, but entered a ${detectedPlatform} URL. Please enter a valid YouTube Channel/Profile URL (e.g., ${example}).`,
      };
    }
    if (platform === "TradingView") {
      return {
        isValid: false,
        error: `You selected TradingView, but entered a ${detectedPlatform} URL. Please enter a valid TradingView profile URL (e.g., ${example}).`,
      };
    }
    if (platform === "Instagram") {
      return {
        isValid: false,
        error: `You selected Instagram, but entered a ${detectedPlatform} URL. Please enter a valid Instagram profile URL (e.g., ${example}).`,
      };
    }
    return {
      isValid: false,
      error: `You selected ${platform}, but entered a ${detectedPlatform} URL. Please enter a valid ${platform} URL (e.g., ${example}).`,
    };
  }

  switch (platform) {
    case "YouTube": {
      const isYoutubeHost =
        hostname === "youtube.com" ||
        hostname.endsWith(".youtube.com") ||
        hostname === "youtu.be";

      if (!isYoutubeHost) {
        return {
          isValid: false,
          error: "Please enter a valid YouTube Channel/Profile URL (e.g., https://youtube.com/@YourChannel).",
        };
      }

      if (hostname === "youtu.be") {
        return {
          isValid: false,
          error: "Please enter your YouTube Channel URL, not a specific video link.",
        };
      }

      // youtube.com
      if (segments.length === 0) {
        return {
          isValid: false,
          error: "Please include your YouTube channel handle or ID (e.g., https://youtube.com/@YourChannel).",
        };
      }

      const firstSeg = segments[0].toLowerCase();
      // Allow @handle, channel/UC..., c/name, user/name, or custom vanity path
      if (
        firstSeg.startsWith("@") ||
        firstSeg === "channel" ||
        firstSeg === "c" ||
        firstSeg === "user"
      ) {
        if (
          (firstSeg === "channel" || firstSeg === "c" || firstSeg === "user") &&
          segments.length < 2
        ) {
          return {
            isValid: false,
            error: `Please include your complete YouTube ${firstSeg} URL.`,
          };
        }
        return { isValid: true, normalizedUrl: normalized };
      }

      if (RESERVED_YOUTUBE_PATHS.has(firstSeg)) {
        return {
          isValid: false,
          error: "Please enter a YouTube Channel/Profile URL, not a video or generic page link.",
        };
      }


      if (segments.length === 1 && /^[a-zA-Z0-9_\-.]+$/.test(segments[0])) {
        return { isValid: true, normalizedUrl: normalized };
      }

      return { isValid: true, normalizedUrl: normalized };
    }

    case "TradingView": {
      const isTradingViewHost =
        hostname === "tradingview.com" || hostname.endsWith(".tradingview.com");

      if (!isTradingViewHost) {
        return {
          isValid: false,
          error: "Please enter a valid TradingView profile URL (e.g., https://tradingview.com/u/YourUsername).",
        };
      }

      if (segments.length === 0) {
        return {
          isValid: false,
          error: "Please include your TradingView username (e.g., https://tradingview.com/u/YourUsername).",
        };
      }

      const firstSeg = segments[0].toLowerCase();

      if (firstSeg === "u" || firstSeg === "profile") {
        if (segments.length >= 2 && segments[1].trim().length > 0) {
          return { isValid: true, normalizedUrl: normalized };
        }
        return {
          isValid: false,
          error: "Please enter a complete TradingView profile URL with your username.",
        };
      }

      return {
        isValid: false,
        error: "Please enter a valid TradingView profile URL (e.g., https://tradingview.com/u/YourUsername).",
      };
    }

    case "Instagram": {
      const isInstagramHost =
        hostname === "instagram.com" || hostname.endsWith(".instagram.com");

      if (!isInstagramHost) {
        return {
          isValid: false,
          error: "Please enter a valid Instagram profile URL (e.g., https://instagram.com/YourUsername).",
        };
      }

      if (segments.length === 0) {
        return {
          isValid: false,
          error: "Please include your Instagram username (e.g., https://instagram.com/YourUsername).",
        };
      }

      const username = segments[0].toLowerCase();
      if (RESERVED_INSTAGRAM_PATHS.has(username) || segments.length > 2) {
        return {
          isValid: false,
          error: "Please enter a direct Instagram profile URL, not a post or explore link.",
        };
      }

      if (!/^[a-zA-Z0-9_.]+$/.test(segments[0])) {
        return {
          isValid: false,
          error: "Please enter a valid Instagram profile URL.",
        };
      }

      return { isValid: true, normalizedUrl: normalized };
    }

    case "X / Twitter": {
      const isTwitterHost =
        hostname === "twitter.com" ||
        hostname.endsWith(".twitter.com") ||
        hostname === "x.com" ||
        hostname.endsWith(".x.com");

      if (!isTwitterHost) {
        return {
          isValid: false,
          error: "Please enter a valid X / Twitter profile URL (e.g., https://x.com/YourHandle).",
        };
      }

      if (segments.length === 0) {
        return {
          isValid: false,
          error: "Please include your X / Twitter handle (e.g., https://x.com/YourHandle).",
        };
      }

      const handle = segments[0].toLowerCase();
      if (RESERVED_TWITTER_PATHS.has(handle) || segments.length > 2) {
        return {
          isValid: false,
          error: "Please enter a direct X / Twitter profile URL, not a tweet or explore link.",
        };
      }

      if (!/^[a-zA-Z0-9_]+$/.test(segments[0])) {
        return {
          isValid: false,
          error: "Please enter a valid X / Twitter profile URL.",
        };
      }

      return { isValid: true, normalizedUrl: normalized };
    }

    case "TikTok": {
      const isTikTokHost =
        hostname === "tiktok.com" || hostname.endsWith(".tiktok.com");

      if (!isTikTokHost) {
        return {
          isValid: false,
          error: "Please enter a valid TikTok profile URL (e.g., https://tiktok.com/@YourUsername).",
        };
      }

      if (segments.length === 0) {
        return {
          isValid: false,
          error: "Please include your TikTok handle (e.g., https://tiktok.com/@YourUsername).",
        };
      }

      const handleSeg = segments.find((seg) => seg.startsWith("@") || seg.startsWith("%40"));
      const isVideoLink = segments.some((seg) => seg.toLowerCase() === "video");
      if (!handleSeg || isVideoLink) {
        return {
          isValid: false,
          error: "Please enter a valid TikTok profile URL, not a video link.",
        };
      }

      return { isValid: true, normalizedUrl: normalized };
    }

    case "Telegram": {
      const isTelegramHost =
        hostname === "t.me" ||
        hostname === "telegram.me" ||
        hostname === "telegram.dog" ||
        hostname.endsWith(".telegram.org");

      if (!isTelegramHost) {
        return {
          isValid: false,
          error: "Please enter a valid Telegram link (e.g., https://t.me/YourChannel).",
        };
      }

      if (segments.length === 0) {
        return {
          isValid: false,
          error: "Please include your Telegram channel or username.",
        };
      }

      return { isValid: true, normalizedUrl: normalized };
    }

    case "Discord": {
      const isDiscordHost =
        hostname === "discord.gg" ||
        hostname === "discord.com" ||
        hostname.endsWith(".discord.com") ||
        hostname === "discordapp.com" ||
        hostname.endsWith(".discordapp.com");

      if (!isDiscordHost) {
        return {
          isValid: false,
          error: "Please enter a valid Discord invite or profile link (e.g., https://discord.gg/YourInvite).",
        };
      }

      if (segments.length === 0) {
        return {
          isValid: false,
          error: "Please include your Discord invite code or profile link.",
        };
      }

      return { isValid: true, normalizedUrl: normalized };
    }

    case "Blog / Website":
    case "Other": {
      return { isValid: true, normalizedUrl: normalized };
    }

    default: {
      return { isValid: true, normalizedUrl: normalized };
    }
  }
}
