# Legacy Geo-Region Pages - Archive

## Why this folder exists

These were manually maintained regional route trees that duplicated global marketing
pages (support, resources, policy mirrors, GCC sub-pages, etc.). They are **not**
part of the current CMS-driven geo model in `lib/cms/region-page-config.ts`.

Inbound traffic is handled by **301 redirects** in `config/redirects.json`.

## What stays live under `app/`

| Prefix | Live routes                              |
| ------ | ---------------------------------------- |
| `/us`  | home, pricing, faq, contact-us, manual   |
| `/uk`  | home, pricing, faq, contact-us           |
| `/au`  | home, pricing, faq, contact-us           |
| `/sg`  | home, pricing, faq, contact-us           |
| `/ar`  | home only (GCC landing-page-only region) |

Global hubs (`/support`, `/resources`, `/about-us`, legal pages, `/trial`, `/manual`)
remain at their unprefixed URLs. Regional archived URLs 301 to those targets
(see `config/redirects.json`).

## Restoring a route

1. Move the folder back under `app/<region>/`
2. Remove or update its 301 redirect in `config/redirects.json`
3. If geo-routing should apply, update `lib/geo/geo-constants.ts` and the Worker copy
