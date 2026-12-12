// Runtime configuration (window.env), read by the browser and by the server.
// Everything here is public: every visitor's browser downloads this file, so never
// put secrets in it. This committed copy points at the QA environment for local
// development. Production deployments replace it with the RUNTIME_CONFIG_JS
// variable of the GitHub "production" environment (see docs/VERCEL_DEPLOYMENT.md), and Deploy
// Production stops if production would get QA hosts, test keys or localhost URLs.
// Keep the window.env assignment below formatted as it is: the server looks for it.
//
// For local Stripe + sandbox testing: use http://localhost:3000 for APP_URL / MAIN_DOMAIN
// and pk_test_... from Stripe Dashboard (Test mode). Checkout uses window.location.origin for redirects.
window.env = {
  BACKEND_URL: "https://backend.qa.pinegen.ai",
  APP_URL: "https://www.pinegen.ai",
  STRAPI_URL: "https://cms.pinegen.ai",
  STRIPE_PUBLISHABLE_KEY:
    "pk_test_51RISBOKdU3WrKu66k86T5a2FTLFydiLqbVV7mMasKNJ9ZzVcdvVIw2gcSF9aHAiFHLsbLor6TabhdqwCmUMTcnLS00dxGIzcdr",
  // "stripe" (default when key above is set) or "paddle" for pro/business on /pricing
  CHECKOUT_PROVIDER: "stripe",
  PADDLE_CLIENT_TOKEN: "live_ed2f69ee0b90e327cc4f897b305",
  PADDLE_ENV_ID: "live_ed2f69ee0b90e327cc4f897b305",
  GOOGLE_CLIENT_ID:
    "454203251074-1thkm0c0bji496gvsddtel3mkcbhavfs.apps.googleusercontent.com",
  MAIN_DOMAIN: "https://www.pinegen.ai",
  SUPPORT_CHAT_URL: "https://cs.qa.pinegen.ai/",
  SOCKET_IO_URL: "wss://backend.qa.pinegen.ai",
  OPEN_PANEL_CLIENT_ID: "6422a865-5430-4ec9-934f-3c92b564a203",
  OPEN_PANEL_API_URL: "https://openpanelapi.pinegen.ai",
};
