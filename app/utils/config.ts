interface Config {
    BACKEND_URL: string;
    APP_URL: string;
    STRAPI_URL: string;
    STRIPE_PUBLISHABLE_KEY: string;
    /**
     * Which checkout to open for paid plans: "stripe" | "paddle".
     * If omitted: stripe when STRIPE_PUBLISHABLE_KEY is set, otherwise paddle.
     * Each plan uses Paddle only when `paddlePriceMap` has monthly+yearly price IDs for it.
     */
    CHECKOUT_PROVIDER?: string;
    /** Optional: Paddle client-side token for Paddle.js initialization. */
    PADDLE_CLIENT_TOKEN?: string;
    /** @deprecated Use PADDLE_CLIENT_TOKEN. */
    PADDLE_ENV_ID?: string;
    /** Optional: Default Paddle price ID for subscriptions. */
    PADDLE_PRICE_ID?: string;
    /** Optional: Fallback hosted Paddle checkout URL, used if Paddle.js is not available. */
    PADDLE_CHECKOUT_URL?: string;
    GOOGLE_CLIENT_ID: string;
    MAIN_DOMAIN: string;
    SUPPORT_CHAT_URL: string;
    SOCKET_IO_URL?: string;
    OPEN_PANEL_CLIENT_ID: string;
    OPEN_PANEL_API_URL: string;
}

const DEFAULT_MAIN_DOMAIN = "https://www.pinegen.ai";

function fromEnv(env: Record<string, unknown>): Config {
    return {
        BACKEND_URL: (env.BACKEND_URL as string) || "",
        APP_URL: (env.APP_URL as string) || "",
        STRAPI_URL: (env.STRAPI_URL as string) || "",
        STRIPE_PUBLISHABLE_KEY: (env.STRIPE_PUBLISHABLE_KEY as string) || "",
        CHECKOUT_PROVIDER: (env.CHECKOUT_PROVIDER as string | undefined) || (env.NEXT_PUBLIC_CHECKOUT_PROVIDER as string | undefined),
        PADDLE_CLIENT_TOKEN: (env.PADDLE_CLIENT_TOKEN as string | undefined) || (env.PADDLE_ENV_ID as string | undefined),
        PADDLE_ENV_ID: env.PADDLE_ENV_ID as string | undefined,
        PADDLE_PRICE_ID: env.PADDLE_PRICE_ID as string | undefined,
        PADDLE_CHECKOUT_URL: env.PADDLE_CHECKOUT_URL as string | undefined,
        GOOGLE_CLIENT_ID: (env.GOOGLE_CLIENT_ID as string) || "",
        MAIN_DOMAIN: (env.MAIN_DOMAIN as string) || DEFAULT_MAIN_DOMAIN,
        SUPPORT_CHAT_URL: (env.SUPPORT_CHAT_URL as string) || "",
        SOCKET_IO_URL: (env.SOCKET_IO_URL as string | undefined) || (env.NEXT_PUBLIC_SOCKET_IO_URL as string | undefined),
        OPEN_PANEL_CLIENT_ID: (env.OPEN_PANEL_CLIENT_ID as string) || "",
        OPEN_PANEL_API_URL: (env.OPEN_PANEL_API_URL as string) || "",
    };
}

/**
 * Single source of truth: public/js/config.js (window.env in browser; on server,
 * a getter set by lib/setServerConfig.ts so "fs" is never pulled into client bundle).
 */
function getConfig(): Config {
    if (typeof window !== "undefined" && (window as any).env) {
        return fromEnv((window as any).env);
    }
    const getter = typeof globalThis !== "undefined" && (globalThis as any).__getServerConfig;
    if (typeof getter === "function") {
        return fromEnv(getter());
    }
    return fromEnv({});
}

export default getConfig;
export { DEFAULT_MAIN_DOMAIN };
