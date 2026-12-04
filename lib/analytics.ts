import { sendGTMEvent } from "@next/third-parties/google";

// Track signup events for GTM(Google Tag Manager) / GA4.
export const trackSignup = (method: "google" | "email"): void => {
  // Push event using next/third-parties helper. GTM is configured to forward this to GA4.
  try {
    sendGTMEvent({ event: "sign_up", method });
  } catch (error) {
    console.debug("GTM event error:", error);
  }
};

// Helper to track Google signups.
export const trackGoogleSignupAnalytics = (): void => {
  trackSignup("google");
};

// Helper to track Email signups.
export const trackEmailSignupAnalytics = (): void => {
  trackSignup("email");
};

