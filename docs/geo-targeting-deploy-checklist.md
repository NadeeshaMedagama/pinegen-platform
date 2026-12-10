# GEO Targeting - Pre-Deploy Checklist

Run this checklist before deploying each phase to production.

---

## Phase 0 - Redirects

```bash
# Test deprecated locale homepages redirect to /
curl -sI https://pinegen.ai/fr | grep -i location
curl -sI https://pinegen.ai/de | grep -i location
curl -sI https://pinegen.ai/hi | grep -i location
curl -sI https://pinegen.ai/it | grep -i location
curl -sI https://pinegen.ai/zh | grep -i location

# Test deprecated locale subpaths redirect to global equivalent
curl -sI https://pinegen.ai/fr/pricing | grep -i location   # → /pricing
curl -sI https://pinegen.ai/de/contact-us | grep -i location # → /contact-us

# Test /ar homepage is NOT redirected
curl -sI https://pinegen.ai/ar | grep -i location  # Should return 200, not 301

# Test /ar subpages collapse to landing (GCC is landing-only)
curl -sI https://pinegen.ai/ar/pricing | grep -i location    # → /ar
curl -sI https://pinegen.ai/ar/contact-us | grep -i location # → /ar
curl -sI https://pinegen.ai/ar/manual | grep -i location     # → /ar

# GCC geo redirect skips double hop (global /pricing → /ar directly)
curl -sI https://pinegen.ai/pricing -H "CF-IPCountry: AE" | grep -i location  # → /ar
```

---

## Phase 1 - URL Structure

```bash
# All new GEO pages must return 200
curl -sI https://pinegen.ai/uk | grep -i "HTTP/"
curl -sI https://pinegen.ai/uk/pricing | grep -i "HTTP/"
curl -sI https://pinegen.ai/uk/faq | grep -i "HTTP/"
curl -sI https://pinegen.ai/uk/contact-us | grep -i "HTTP/"
curl -sI https://pinegen.ai/uk/manual | grep -i "HTTP/"
curl -sI https://pinegen.ai/uk/resources | grep -i location  # → /resources (global hub)
curl -sI https://pinegen.ai/au | grep -i "HTTP/"
curl -sI https://pinegen.ai/sg | grep -i "HTTP/"
curl -sI https://pinegen.ai/us/faq | grep -i "HTTP/"
```

---

## Phase 4 - SEO Metadata

- [ ] Run seed script after deploy: `npx ts-node scripts/seed-region-seo.ts`
- [ ] Verify `/uk` page has correct `<title>` and `<meta name="description">`
- [ ] Verify `/au` page meta title includes "Australia"
- [ ] Verify `/sg` page meta title includes "Singapore"
- [ ] Verify `/us` page meta title matches spec
- [ ] Verify canonical tag: `<link rel="canonical" href="https://pinegen.ai/uk">`
- [ ] Verify hreflang tags on `/uk`: en-US, en-GB, en-AU, en-SG, ar, x-default
- [ ] Check Google Search Console for coverage after submit

---

## Phase 5 - Country Switcher

- [ ] Country dropdown shows: Global, United States, United Kingdom, Australia, Singapore, GCC
- [ ] Switching from `/us/pricing` → UK navigates to `/uk/pricing` (not homepage)
- [ ] Switching from `/uk/faq` → AU navigates to `/au/faq`
- [ ] Globe icon shown (not a flag) as default
- [ ] Cookie `pinegen_region` set after switching (check DevTools > Application > Cookies)
- [ ] Cloudflare Worker `geo-router` deployed and routed to production domain
- [ ] First visit from UK/US/AU/SG/GCC redirects to `/uk`, `/us`, etc. (check `pinegen_region` cookie)
- [ ] Return visit: global `/pricing` redirects using **CF-IPCountry** unless country switcher set sticky manual cookie (`pinegen_region_manual=1`)
- [ ] `/resources` stays global for all regions (no `/uk/resources` geo redirect)
- [ ] `npm run test:geo-worker-sync` passes (Worker constants match `lib/geo/geo-constants.ts`)
- [ ] `?region=global` opts out of geo redirect; Country switcher → Global sets `pinegen_region=global`
- [ ] Nav links (Header/Footer) stay in-region when browsing `/uk/**`
- [ ] Origin fallback: `proxy.ts` applies same logic when Worker is not attached
- [ ] Dev test: `/?cf_country=GB` with `GEO_REDIRECT_ENABLED=true` in `.env.local`
- [ ] Logo click goes to `/` (global), not regional home
- [ ] On `/`, cookie banner appears if `pinegen_region` cookie is set
- [ ] Cookie banner shows correct region name and "Go there" link
- [ ] Dropdown works on mobile

---

## Phase 6 - Currency

- [ ] `/uk/pricing` shows "Prices shown in GBP. Billed in USD." disclaimer
- [ ] `/au/pricing` shows "Prices shown in AUD. Billed in USD." disclaimer
- [ ] `/sg/pricing` shows "Prices shown in SGD. Billed in USD." disclaimer
- [ ] Exchange rate API responds: `GET /api/exchange-rate/GBP` returns `{rate: X}`
- [ ] `/us/pricing` shows NO currency disclaimer (USD = USD, no conversion)

---

## Phase 8 - CMS Dashboard

- [ ] Navigate to `/cms-editor-space` in production
- [ ] Page dropdown shows: Landing page (home), Pricing page, FAQ page, Contact Us page, Manual page, Resources page
- [ ] Region / Language dropdown shows: English (Global), United States, United Kingdom, Australia, Singapore, GCC (Arabic), German, French, Hindi, Italian, Chinese
- [ ] Region quick-nav shows 6 region buttons
- [ ] Editing UK home meta title does NOT change the US or global meta title (compound key test)
- [ ] SEO tab route categories correctly bucket `/uk/*` routes

---

## Phase 9 - Sitemap

- [ ] `/sitemap.xml` returns 200 with XML content
- [ ] Sitemap includes `/uk`, `/uk/pricing`, `/uk/faq`, `/uk/contact-us`, `/uk/manual`, `/uk/resources`
- [ ] Sitemap includes `/au` and `/sg` entries
- [ ] Submit updated sitemap to Google Search Console

---

## General

- [ ] All existing routes still return 200 (no 404s introduced)
- [ ] `/ar` homepage returns 200
- [ ] `/faq` global page still works
- [ ] `/contact-us` global page still works
- [ ] Pricing pages load correctly for all regions
- [ ] No TypeScript build errors
- [ ] All new CMS pages show fallback content when CMS record is missing (no blank pages)
