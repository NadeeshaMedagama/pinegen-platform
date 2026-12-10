"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";

export default function InAppBrowserBanner() {
  const [isInAppBrowser, setIsInAppBrowser] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [currentUrl, setCurrentUrl] = useState("");
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    try {
      const ua = navigator.userAgent || navigator.vendor || (window as any).opera;
      
      const android = /android/i.test(ua);
      const ios = /iPad|iPhone|iPod/.test(ua) && !(window as any).MSStream;
      
      setIsAndroid(android);
      setIsIOS(ios);
      try {
        const urlObj = new URL(window.location.href);
        // Only allow safe HTTP/HTTPS protocols to prevent javascript: or data: injection
        if (urlObj.protocol === 'http:' || urlObj.protocol === 'https:') {
          setCurrentUrl(urlObj.href);
        }
      } catch (e) {
        console.warn("Invalid URL protocol");
      }

      // Check for common in-app browsers
      const rules = [
        "WebView",
        "\\bwv\\b", // Android WebView
        "FBAN", // Facebook
        "FBAV", // Facebook
        "Instagram",
        "Twitter",
        "LinkedInApp",
        "Snapchat",
        "\\bLine\\b",
        "Pinterest",
      ];
      
      const regex = new RegExp(`(${rules.join("|")})`, "ig");
      const isApp = regex.test(ua);
      
      if (isApp) {
        setIsInAppBrowser(true);
      }
    } catch (e) {
      console.error("Error detecting in-app browser:", e);
    }
  }, []);

  if (!isInAppBrowser || dismissed) {
    return null;
  }

  const handleForceOpen = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (isAndroid) {
      e.preventDefault();
      try {
        // Enforce strict relative URL building to prevent open redirects
        const safeUrl = new URL(window.location.href);
        const intentUrl = `intent://${safeUrl.host}${safeUrl.pathname}${safeUrl.search}${safeUrl.hash}#Intent;scheme=${safeUrl.protocol.replace(':', '')};package=com.android.chrome;end`;
        window.location.href = intentUrl;
      } catch (err) {
        console.error("Failed to construct intent URL safely");
      }
    }
    // On iOS, we just let the target="_blank" attempt to open a new tab,
    // though often the user still has to use the native menu.
  };

  return (
    <div className="fixed top-[84px] left-0 right-0 z-[200000] bg-[#767EF6] text-white px-4 py-3 shadow-lg flex items-center justify-between gap-3 text-sm font-medium">
      <div className="flex-1 flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4">
        <span>
          For the best experience and to access payments securely, please open this page in {isIOS ? "Safari" : "Chrome"}.
        </span>
        <a
          href={currentUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={handleForceOpen}
          className="bg-white text-[#767EF6] px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap hover:bg-white/90 transition-colors"
        >
          Open in System Browser
        </a>
      </div>
      <button 
        onClick={() => setDismissed(true)}
        className="text-white/80 hover:text-white flex-shrink-0 p-1"
        aria-label="Dismiss banner"
      >
        <X size={16} />
      </button>
    </div>
  );
}
