# Legacy Language-Locale Pages - Archive

## Why this folder exists

These were the original language-locale route trees from the first generation of the site
(`/de`, `/fr`, `/hi`, `/it`, `/zh`). They were **not** geo-targeted in the Cloudflare sense -
they were language translations served under a language prefix.

All of these routes have **permanent 301 redirects** defined in `config/redirects.json`
that send visitors to the canonical global equivalents (e.g. `/de/pricing` → `/pricing`).

Because the redirect layer handles all inbound traffic to these paths, keeping live
Next.js `page.tsx` files in `app/` added build time and created ambiguity between the
routing models. They were moved here on 2026-06-09 as part of the geo-targeting refactor.

The remaining `manual/[category]` route stubs were moved here on 2026-06-15.

## Current geo-targeting model

| Prefix | Type                 | Source of truth     | Status                                    |
| ------ | -------------------- | ------------------- | ----------------------------------------- |
| `/ar`  | GEO - GCC/Arabic     | `config/regions.ts` | ✅ Active (primary non-English geo entry) |
| `/us`  | GEO - United States  | `config/regions.ts` | ✅ Active                                 |
| `/uk`  | GEO - United Kingdom | `config/regions.ts` | ✅ Active                                 |
| `/au`  | GEO - Australia      | `config/regions.ts` | ✅ Active                                 |
| `/sg`  | GEO - Singapore      | `config/regions.ts` | ✅ Active                                 |
| `/de`  | Language - German    | _(archived)_        | 🗄 Archived, 301 → global                 |
| `/fr`  | Language - French    | _(archived)_        | 🗄 Archived, 301 → global                 |
| `/hi`  | Language - Hindi     | _(archived)_        | 🗄 Archived, 301 → global                 |
| `/it`  | Language - Italian   | _(archived)_        | 🗄 Archived, 301 → global                 |
| `/zh`  | Language - Chinese   | _(archived)_        | 🗄 Archived, 301 → global                 |

## Restoring a locale

If you ever need to restore one of these locales as a live route:

1. Move the folder back to `app/<locale>/`
2. Add the locale to:
   - `lib/cms/cms-locales.ts` → `CMS_LOCALES` (active section)
   - `app/lib/seo/localeIndexing.ts` → `INDEXABLE_LOCALES`
   - `app/lib/sitemap/discoverAppRoutesCore.ts` → `SITE_MAP_LOCALE_CODES`
   - `i18n.ts` → `validLocales`
3. Remove or update its 301 redirects from `config/redirects.json`

## Message files

Translation message files (`messages/de.json`, `messages/fr.json`, etc.) remain in
`messages/` because they are used as i18n fallbacks for certain shared UI strings.
Do not delete them unless you are certain no component still reads them.
