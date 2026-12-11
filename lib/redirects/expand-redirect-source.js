/**
 * Expand a grouped redirect `source` into its concrete per-locale sources.
 *
 * `config/redirects.json` groups identical retired-locale rules into ONE Next.js rule whose first
 * path segment is a named param with a fixed alternation, for example:
 *
 *   { "source": "/:locale(de|hi|it|zh)/contact-us", "destination": "/help-center/contact-us" }
 *
 * Next.js (and Vercel's router) match that natively, which keeps the total number of custom
 * routes well below the 1,000 at which Next.js warns (`max-custom-routes-reached`).
 *
 * Code that reads `redirects.json` literally (the runtime maps in `proxy.ts`, the HTML sitemap
 * redirect-source filter, tests) calls `expandRedirectSource()` first, so it sees exactly the
 * same per-locale rules as before the rules were grouped:
 *
 *   expandRedirectSource("/:locale(de|hi|it|zh)/contact-us")
 *   // → ["/de/contact-us", "/hi/contact-us", "/it/contact-us", "/zh/contact-us"]
 *
 * Any other source is returned unchanged (as a one-item array).
 */

const LEADING_ALTERNATION =
  /^\/:[A-Za-z_][A-Za-z0-9_]*\(([a-z0-9-]+(?:\|[a-z0-9-]+)+)\)(\/.*)?$/;

/**
 * @param {string} source A Next.js redirect `source`.
 * @returns {string[]} The concrete sources it stands for, in alternation order.
 */
function expandRedirectSource(source) {
  const raw = String(source ?? "");
  const match = LEADING_ALTERNATION.exec(raw);
  if (!match) return [raw];
  const rest = match[2] ?? "";
  return match[1].split("|").map((segment) => `/${segment}${rest}`);
}

module.exports = { expandRedirectSource };
