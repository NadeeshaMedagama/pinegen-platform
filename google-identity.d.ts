/**
 * Google Identity Services (GIS) - script loads at runtime from
 * https://accounts.google.com/gsi/client
 */
interface GoogleAccounts {
  id?: {
    initialize: (config: unknown) => void;
    prompt: (callback?: (notification: unknown) => void) => void;
    renderButton: (parent: HTMLElement, options: unknown) => void;
  };
}

interface GoogleIdentity {
  accounts?: GoogleAccounts;
}

declare global {
  interface Window {
    google?: GoogleIdentity;
  }
}

export {};
