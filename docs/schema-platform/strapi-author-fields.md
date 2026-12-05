# Strapi Author Collection Fields (D8 / N31)

Action list for the person managing the Strapi `Author` collection (`api::author.author`, endpoint `/api/authors`).

The Next.js app (`normalizeStrapiAuthor` in `app/resources/authors/lib/authors.ts` and `AuthorService` in `lib/schema/services/AuthorService.ts`) already reads these fields when populated and omits any that are empty. **Never guess `Person` vs `Organization` from the author's name** — set the `type` field explicitly in Strapi.

## Fields to add to `Author` in Strapi

| Field name (preferred) | Accepted aliases in code | Strapi field type | Schema output (`ProfilePage` / `Person` / `Organization`) | Notes |
|---|---|---|---|---|
| `image` | `photo`, `avatar`, `profileImage` | Media (Single image) | `Person.image` (absolute URL) | Relative `/uploads/...` paths are resolved against `STRAPI_URL`; empty values are omitted (never `/placeholder-image.jpg`). |
| `sameAs` | `socialLinks`, `socials` | JSON array of URLs, repeatable component with `url`, or newline/comma-separated Text | `Person.sameAs` (`string[]`) | Only valid `http(s)` URLs are emitted (LinkedIn, X/Twitter, GitHub, personal site, etc.). |
| `jobTitle` | `role`, `job_title` | Text (Short text) | `Person.jobTitle` | Plain role string (e.g. `"Quantitative Strategist"`, `"Lead Pine Script Writer"`). |
| `type` | `authorType`, `entityType`, `kind` | Enumeration: `Person`, `Organization` (default `Person`) | Chooses `@type: "Person"` (`{url}#person`) vs `@type: "Organization"` (`{url}#organization`) on both the author page and `Article.author` | Required for company/team authors (see `ranga-technologies` below). |

## Existing fields (keep as-is)

- `slug` (UID / Text, unique, lowercase) — drives `/resources/authors/{slug}`.
- `name` (Text) — display name in bylines, `ProfilePage`, `Person`/`Organization`, and breadcrumbs.
- `bio` (Rich text / Text) — stripped to plain text for `Person.description` and meta description.

## Action for `ranga-technologies` (D8 / N29 / N31)

1. In Phase 8, the hard-coded fallback link from `"PineGen AI"` bylines to `/resources/authors/ranga-technologies` was removed (`AuthorNames.tsx`), and the `metaauthors.id IS NULL` fallback query for `ranga-technologies` was removed from `authors.ts`. Posts without a Strapi author now show `"PineGen AI"` as plain text and emit `author: { "@id": "https://www.pinegen.ai/#organization" }`.
2. On the Strapi `ranga-technologies` author record (if kept for posts explicitly authored by Ranga Technologies), set **`type = Organization`** once the `type` field above is added so `/resources/authors/ranga-technologies` and any posts referencing it emit `@type: "Organization"` (`https://www.pinegen.ai/resources/authors/ranga-technologies#organization`) instead of `@type: "Person"`.
3. For any post that currently has no Strapi author relation (`metaauthors` empty) or only a text-only `metaauthor` string, link it to a real Strapi `Author` record only when that person or team has a genuine profile page to index under D15.
