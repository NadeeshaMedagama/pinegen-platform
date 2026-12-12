# Pricing fallbacks: wrong prices shown and charged

**Status:** urgent · **Owner:** billing · **Found:** 23 Nov 2026, while reviewing `feature/nadeesha/schema-platform`
**Scope:** this branch does not change the price cards, checkout or any charge. Everything below is in `qa`, `develop` and `demo` today.

## Summary

| # | Problem | Who is affected | Effect |
|---|---|---|---|
| 1 | Invented card prices: Pro **$20**, Business **$55** (yearly **$192 / $528**) | Every visitor, when `/api/pricing` fails or is slow | The pricing page, home page and app modals show prices that are neither production ($39 / $99) nor QA ($19 / $90) |
| 2 | Extra-credits overcharge | Paid users buying extra credits while problem 1 is active | A Pro user who types **$10** is charged **$19.50** |
| 3 | Checkout fallback | Anyone checking out while the backend's `/tier-plan` is failing | Pro is charged **$19** instead of $39, Business **$90** instead of $99. These are the QA backend's prices |

## How prices reach the page and checkout

- Real prices come from the backend: `GET {BACKEND_URL}/tier-plan`.
  - Production, from the live `https://www.pinegen.ai/api/pricing` on 23 Nov 2026: Pro $39 / $375, Business $99 / $950.
  - QA (`https://backend.qa.pinegen.ai/tier-plan`, same day): Pro $19 / $183, Business $90 / $864.
- Server: `PricingService.getPricing()` in `lib/pricing.service.ts` fetches `/tier-plan`. It uses the Next.js fetch cache (`revalidate: 60`) and a 10 s timeout.
  - On any failure it does **not** throw. It returns built-in numbers 19 / 183 / 90 / 864 (`lib/pricing.service.ts:185-199` and `:232-243`).
- Browser: the price cards and the app modals call `/api/pricing` (`app/api/pricing/route.ts`) and wait 10 s at most.
  - `PricingSection.tsx:623` and `HeroPricingSection.tsx:270` wait 10 s.
  - `app/app/page.tsx` waits 2 s at `:1050` and 8 s at `:1820`.

## Problem 1: invented card prices ($20 / $55, yearly $192 / $528)

**Where:** a hard-coded `DEFAULT_PRICING` in four components.

| File | Lines | Used on | First added | On `qa` since |
|---|---|---|---|---|
| `app/components/pricing/PricingSection.tsx` | 345-352 | Pricing page cards | `1b6ea5a3`, 23 Apr 2026 | 23 Apr 2026 (#1150) |
| `app/components/landing/HeroPricingSection.tsx` | 120-127 | Home page price section | `72363ad8`, 30 Mar 2026 | 31 Mar 2026 |
| `app/app/components/modals/PricingModal.tsx` | 22-27 | App pricing modal | `01269e58`, 31 Dec 2025 | 1 Jan 2026 |
| `app/app/components/modals/AppPricingModal.tsx` | 42-49 | App modal; also imported by `app/app/page.tsx:175` and used at `:678` | `1675ec7e`, 12 Feb 2026 | 24 Feb 2026 (#1022) |

**What happens:** each component starts with these numbers and replaces them only when `/api/pricing` answers `success: true`. Visitors see $20 / $55 if any of these happens:
- the call fails;
- the call answers `success: false`;
- the call takes longer than the browser waits.

**Why `/api/pricing` can take 10 s and then fail, even with cached prices:**
1. When the cached `/tier-plan` copy is older than 60 s, Next.js returns the cached copy and refreshes it in the background.
2. Next.js waits for that refresh before it closes the response.
3. If the refresh fails, the response fails (`⨯ Error: failed to pipe response`, HTTP 500).

In Next.js 16.2.10:
- `node_modules/next/dist/server/lib/patch-fetch.js:759-774` keeps the refresh in `pendingRevalidates`.
- `node_modules/next/dist/build/templates/app-route.js:335` passes `context.renderOpts.pendingWaitUntil` to `sendResponse`, even when a `waitUntil` exists.

So this also applies to `next start` and the standalone production server.

**Seen on 23 Nov 2026** (local dev server, QA backend, at 20:12:09): three `TypeError: fetch failed` / `ConnectTimeoutError` lines for `backend.qa.pinegen.ai` (132.226.25.166, 10 s timeout), then `⨯ Error: failed to pipe response` and `GET /api/pricing 500 in 10.5s`. This happened twice. The browser had already given up at 10 s, so the page showed $20 / $55.

## Problem 2: extra-credits overcharge

The browser works out the number of credits from the **card** price and sends only that count. The server charges the count at **its own** price.

**Browser** (credit count from the card price, Pro ÷ 50 and Business ÷ 500):

| File | Lines | What the user enters | First on `qa` |
|---|---|---|---|
| `app/components/pricing/PricingSection.tsx` | 1239-1277 | Dollars → "You will get N extra AI code generations" | 23 Apr 2026 |
| `app/app/components/modals/PricingModal.tsx` | 427-474 | Dollars → "You will get N extra credits" | 1 Jan 2026 |
| `app/app/page.tsx` | 688-723 | Dollars → credit count | 1 Jan 2026 |
| `app/app/components/modals/BuyExtraCreditsModal.tsx` | 59-72, 214-218 (used at `app/app/page.tsx:4941-4960`) | Credits → shows "$X.XX/credit" and "Total Amount" | 24 Feb 2026 (`0dfebc15`) |

**Server:** `app/api/auth/checkout-session/route.ts:161-169` charges `(server monthly price ÷ included credits) × requested credits`. Included credits are Pro 50, Business 500 and Enterprise 2500. The monthly price comes from `getMonthlyPlanPrice` (`route.ts:57-68`) through `PricingService`. This formula has been on `qa` since 10 Apr 2026 (`293dad2d`, #1136).

**Examples with production prices while the cards show the invented prices:**

| Case | Browser (invented price) | Charged by Stripe |
|---|---|---|
| Pro, types $10 | 10 ÷ ($20 / 50) = **25 credits** | 25 × ($39 / 50) = **$19.50** |
| Business, types $10 | 10 ÷ ($55 / 500) = **90 credits** | 90 × ($99 / 500) = **$17.82** |
| Pro, picks 20 credits in `BuyExtraCreditsModal` | shows Total **$8.00** ($0.40/credit) | 20 × $0.78 = **$15.60** |

The opposite also happens. If the **server** falls back (problem 3) while the browser has the real price, a Pro user who types $10 requests 12 credits and pays 12 × ($19 / 50) = **$4.56**.

## Problem 3: checkout charges the fallback prices

**Where:** `app/api/auth/checkout-session/route.ts`
- **Plan checkout:** `PricingService.getPlanPrice()` at `:440-447`. Its own `catch` at `:448-464` uses the same numbers (`:457` Pro 183 / 19, `:459` Business 864 / 90). The amount goes to Stripe as `unit_amount` at `:595`.
- **Extra credits:** `getMonthlyPlanPrice` at `:57-68`, with its own fallback at `:64-65` (Pro 19, Business 90). The amount goes to Stripe at `:288`.

**What happens:** if `/tier-plan` fails and no cached copy is available, `PricingService` quietly returns 19 / 183 / 90 / 864, and checkout charges it:

| Plan | Should charge | Charges on fallback |
|---|---|---|
| Pro monthly | $39 | **$19** |
| Pro yearly | $375 | **$183** |
| Business monthly | $99 | **$90** |
| Business yearly | $950 | **$864** |

These numbers are exactly what the **QA** backend returns today (`/tier-plan` on 23 Nov 2026: 19 / 183 / 90 / 864). They look like QA prices copied into the code.

- **History:** first added in `01269e58` (31 Dec 2025) and on `qa` since 1 Jan 2026 (merge `7c180827`). The extra-credits fallback has been on `qa` since 10 Apr 2026 (`293dad2d`).
- **When it bites:** most likely after a deploy or restart (an empty fetch cache) while the backend is unreachable or answering errors.

## Suggested fixes

1. **Keep the last real prices.**
   - Store the last real `/tier-plan` response with the time it was fetched, in a place that survives restarts and new server instances. One option is a Supabase table keyed by backend host. Keying by host stops a local or QA run from saving QA prices for production.
   - Give `/tier-plan` a short timeout (about 3 s). When it is slow or fails, answer from the stored prices at once.
   - Log a warning when stored prices are used, and when they are older than 24 hours.
   - Don't rely on the Next.js fetch cache for this, because of the background-refresh failure described in problem 1.
2. **Remove the built-in numbers:**
   - $20 / $55 / $192 / $528 from the four components in problem 1;
   - 19 / 183 / 90 / 864 from `lib/pricing.service.ts` and `app/api/auth/checkout-session/route.ts`.
3. **When no real price exists:**
   - The cards and app modals show **"Prices unavailable, please try again"**.
   - Every Buy button is disabled: plans, extra credits and `BuyExtraCreditsModal`.
   - `/api/auth/checkout-session` refuses with HTTP 503 and the same message instead of creating a Stripe session. Don't cache that state for long.
4. **Extra credits: let the server decide.** Send the dollar amount (or the credit count) and have the server compute the other side from its own price. Show the exact Stripe total before checkout, so the browser and Stripe can never disagree.
5. **Tests:**
   - backend down with stored prices;
   - backend down with no stored prices;
   - slow backend;
   - the browser getting no answer from `/api/pricing`.

## How to test with sandbox purchases

Use local or QA with Stripe **test mode**. The repo's local `public/js/config.js` already uses a `pk_test_…` key. Use test card `4242 4242 4242 4242`, any future date and any CVC.

**A. Plan checkout while `/tier-plan` fails (problem 3)**
1. Make `/tier-plan` unreachable for the server. Locally, set `BACKEND_URL` in `public/js/config.js` to `https://backend.invalid`. Don't commit that.
2. Clear the fetch cache (`.next/cache/fetch-cache` and `.next/dev/cache/fetch-cache`) and restart.
3. Log in as a test user and start Pro monthly checkout.
4. **Before the fix:** Stripe's test checkout shows **$19.00**.
5. **After the fix:** no Stripe session is created and the page says "Prices unavailable, please try again". Check *Checkout sessions* in the Stripe test dashboard.

**B. Invented card prices and extra credits (problems 1 and 2)**
1. Keep the backend working. In Chrome DevTools → Network → **Block request URL**, block `*/api/pricing`, then reload `/pricing`.
2. **Before the fix:** the cards show $20 / $55. **After:** "Prices unavailable…" and the Buy buttons are disabled.
3. As a test Pro user, open extra credits and type $10.
   - **Before the fix:** "You will get 25…", and Stripe charges 25 × (server Pro price ÷ 50). On QA ($19 Pro) that is $9.50; with production prices it is $19.50.
   - **After the fix:** Buy stays disabled until real prices load.
4. In `BuyExtraCreditsModal`, pick 20 credits. **Before:** it shows Total $8.00, and Stripe charges 20 × (server Pro price ÷ 50).

**C. Normal path (regression)**
- With the backend working, buy Pro and Business (monthly and yearly) and $10 of extra credits in test mode.
- Every Stripe total must equal what the page showed.

## Check past production payments

Look in the Stripe dashboard in **live** mode.

**Plan payments**
- Look for subscription payments of **$19.00, $183.00, $90.00 or $864.00** (USD). The real prices are $39 / $375 / $99 / $950, so these would be fallback charges (problem 3).

**Extra credits**
- These sessions store `type = extra-generations`, `package`, `generations` and the charged `amount` in their metadata (`route.ts:296-310`). Check `amount ÷ generations`:
  - It should be **$0.78** for Pro (39 / 50) and **$0.198** for Business (99 / 500).
  - **$0.38** (Pro) or **$0.18** (Business) means the server used the fallback price, which is an undercharge.
- Overcharges from the invented card price (problem 2) can't be proven from Stripe alone, because the amount the user typed is not stored. Check:
  - refund requests and support tickets;
  - amounts of about 1.95× (Pro) or 1.8× (Business) a round number, for example $19.50, $39.00 or $17.82;
  - front-end "Error fetching pricing" logs around those times.

**Paddle:** if Paddle is used for any plan (`CHECKOUT_PROVIDER` / `paddlePriceMap`), it charges its own price IDs and is not affected by these amounts. Extra credits always go through Stripe (`route.ts:276`).

## Evidence (23 Nov 2026)

- QA `GET https://backend.qa.pinegen.ai/tier-plan`: Pro 19 / 183, Business 90 / 864, Enterprise 999 / 9990.
- Live `GET https://www.pinegen.ai/api/pricing`: Pro 39 / 375, Business 99 / 950, Enterprise 999 / 9990.
- Local dev log 20:12:09: `ConnectTimeoutError` to `backend.qa.pinegen.ai` (132.226.25.166), `⨯ Error: failed to pipe response`, `GET /api/pricing 500 in 10.5s`.
- On all 15 pricing pages, given the same production prices, the local and live cards computed the same numbers. The only differences were exchange-rate timing and the official AED peg. So the card maths is fine; only the fallbacks above are wrong.

## What `feature/nadeesha/schema-platform` does about it

- It does not change the cards, checkout or any charge.
- Its schema prints **no offers** on Home and Pricing pages when `PricingService` returns the built-in fallback (`lib/schema/services/PriceCalculator.ts:51-63`).
  - The test is `lib/schema/__tests__/services/pricingFallbackNoOffers.test.ts`. It covers network error, timeout, HTTP 503, a body that isn't JSON, no plans, a missing Pro plan and a missing Business plan.
- The schema can't see the browser-only case, where the browser gets no answer from `/api/pricing` and the cards fall back to $20 / $55. Only the fixes above remove that.
