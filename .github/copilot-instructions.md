# Copilot instructions for PineGen AI

PineGen AI is a Next.js 16 App Router app (TypeScript, React, Tailwind) that turns trading ideas into TradingView Pine Script. It is deployed to Vercel and also shipped as Docker images. `apps/cms` is a separate Next.js app for content editing.

## Code review priorities

Review for correctness and security first, then readability. Skip style nits that a formatter would fix.

1. **Secrets.** No keys, tokens, passwords or connection strings in code, tests, docs or `public/`. Secrets come from environment variables (`.env.local` locally, Vercel and GitHub secrets in CI/CD). `public/js/config.js` is served to every visitor, so it may only hold public values (URLs, publishable keys, client IDs).
2. **API routes (`app/api/**/route.ts`).** Every route that reads or changes user data must check the session or token. Admin routes must call `requireAdminAccess` from `lib/adminAuth.ts`. Request bodies and query strings must be validated (`withValidation` and the Joi schemas in `lib/validation-schemas.ts`) before they reach MongoDB.
3. **MongoDB.** Never pass request data straight into a query or update; watch for operator injection (`$where`, `$regex`, `$ne`, keys starting with `$`). Use `connectToDatabase()` from `lib/mongodb.ts` instead of opening new clients.
4. **Payments.** Stripe and Paddle webhooks (`app/api/webhooks/*`) must verify the signature before trusting the payload, and must be safe to receive twice (idempotent).
5. **Logging.** Server code logs through `lib/serverLogger.ts`. Never log tokens, OTP codes, passwords, payment data or full request bodies.
6. **Server and client boundaries.** Files with `"use client"` must not import server-only modules (`fs`, `mongodb`, `lib/serverLogger`, anything reading secrets). Server code reads public runtime config through `getConfig()` from `app/utils/config.ts`.
7. **Vercel runtime.** The filesystem is read-only outside `/tmp`, and background timers do not run between requests. Flag new code that writes files at runtime or relies on `setInterval` in the server.

## Project conventions

- TypeScript runs with `strict: false`. Narrow unions explicitly (`if (result.allowed === false)`), because `!result.allowed` does not narrow here.
- User-facing text uses `next-intl` (`messages/*.json`) wherever the surrounding component already does; keep all locales in step when adding keys.
- Tests use Jest and Testing Library in `__tests__` folders. New logic in `lib/` and API routes should come with tests.
- Checks that must pass: `npm run lint` (tsc type check), `npm test`, `npm run build`.
