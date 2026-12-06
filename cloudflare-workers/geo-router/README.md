# PineGen Geo Router (Cloudflare Worker)

Edge-based geo targeting using **CF-IPCountry** (no third-party IP API).

## Behaviour

1. **Global path + mapped country** (e.g. UK visitor on `/pricing`) → `302` to regional URL + `pinegen_region` cookie
2. **CF-IPCountry wins on every global-path visit** - saved region cookie does not lock routing (opt-out only)
3. **GCC** - shared pages route directly to `/ar` (landing-only; no `/ar/pricing` hop)
4. **Explicit global** - `?region=global`, `pinegen_geo_optout=1`, or `pinegen_region=global` → no redirect
5. **Manual override** - `?region=uk` on a global path → redirect + cookie
6. **Skips** - `/api`, `/app`, auth, CMS editor, blog, learn-in-depth, trial, legal pages

Next.js `proxy.ts` runs the same logic as origin fallback when the worker is not deployed.

Keep Worker inlined constants in sync with `lib/geo/geo-constants.ts`:

```bash
npm run test:geo-worker-sync
```

## Deploy

```bash
cd cloudflare-workers/geo-router
npm i -g wrangler   # once
wrangler login
wrangler deploy
```

Attach the worker route to your production zone: `yourdomain.com/*`

## Env vars (Worker)

| Variable               | Default | Description                       |
| ---------------------- | ------- | --------------------------------- |
| `GEO_REDIRECT_ENABLED` | `true`  | Set `false` to pass through       |
| `GEO_SKIP_HOSTS`       | -       | Comma-separated hostnames to skip |

`GEO_SKIP_HOSTS` is also supported on the Next.js origin (`proxy.ts`).

## Local / staging test (origin proxy)

On the Next.js app (development):

```
http://localhost:3000/?cf_country=GB
http://localhost:3000/pricing?cf_country=US
```

Requires `GEO_REDIRECT_ENABLED=true` in `.env.local` (optional; enabled in production when CF header present).

**Security:** Origin `readCfCountry()` requires `cf-ray` - direct origin access cannot spoof country. Ensure production origin is reachable only via Cloudflare.
