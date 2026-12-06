const { getStrapiUrl } = require("../lib/serverPublicConfig.js");

const RESOURCE_SECTIONS = [
  { id: "pine-script-user-case-studies", title: "Pine Script User Case Studies" },
  { id: "pinegen-ai-user-guides", title: "PineGen AI User Guides" },
  { id: "pine-script-strategies", title: "Pine Script Strategies" },
  { id: "pinegen-ai-blogs", title: "PineGen AI Blogs" },
];

const BLOG_ENDPOINTS = ["pine-script-ais", "pine-script-ai-hot-blogs"];

let slugCategoryCache = null;
let slugCategoryPromise = null;

function normalize(value) {
  return String(value || "").trim().toLowerCase();
}

function getSectionIdFromAttributes(attributes) {
  if (!attributes || typeof attributes !== "object") return null;
  const category = attributes.category;
  const categoryName =
    typeof category === "string"
      ? category
      : category &&
          typeof category === "object" &&
          category.data &&
          category.data.attributes &&
          typeof category.data.attributes.name === "string"
        ? category.data.attributes.name
        : category && typeof category === "object" && typeof category.name === "string"
          ? category.name
          : null;

  const typesRaw = attributes.Types;
  const types = Array.isArray(typesRaw)
    ? typesRaw
    : typeof typesRaw === "string"
      ? [typesRaw]
      : [];

  const candidates = [categoryName, ...types]
    .filter(Boolean)
    .map((v) => normalize(v));

  for (const section of RESOURCE_SECTIONS) {
    const sectionId = normalize(section.id);
    const sectionTitle = normalize(section.title);
    if (candidates.includes(sectionId) || candidates.includes(sectionTitle)) {
      return section.id;
    }
  }

  return null;
}

function withTimeout(promise, timeoutMs) {
  if (!timeoutMs || timeoutMs <= 0) return promise;
  return Promise.race([
    promise,
    new Promise((resolve) => setTimeout(() => resolve(null), timeoutMs)),
  ]);
}

async function fetchSlugCategoryMap(strapiUrl) {
  const map = new Map();
  const safeStrapiUrl = String(strapiUrl || "").replace(/\/+$/, "");
  if (!safeStrapiUrl) return map;

  for (const endpoint of BLOG_ENDPOINTS) {
    let page = 1;
    let hasMore = true;
    const pageSize = 100;

    while (hasMore && page <= 30) {
      const url =
        `${safeStrapiUrl}/api/${endpoint}` +
        `?fields[0]=slug&fields[1]=Types&populate[category]=*` +
        `&pagination[page]=${page}&pagination[pageSize]=${pageSize}`;

      const response = await fetch(url, { cache: "no-store" });
      if (!response.ok) break;

      const data = await response.json();
      const items = Array.isArray(data?.data) ? data.data : [];
      if (items.length === 0) break;

      for (const item of items) {
        const attributes = item?.attributes ?? item;
        const slug = normalize(attributes?.slug);
        if (!slug) continue;
        const sectionId = getSectionIdFromAttributes(attributes);
        if (sectionId) {
          map.set(slug, sectionId);
        }
      }

      const pageCount = Number(data?.meta?.pagination?.pageCount || 0);
      if (pageCount > 0) {
        hasMore = page < pageCount;
      } else {
        hasMore = items.length === pageSize;
      }
      page += 1;
    }
  }

  return map;
}

async function getSlugCategoryMap(options = {}) {
  if (slugCategoryCache) return slugCategoryCache;
  if (slugCategoryPromise) return slugCategoryPromise;

  const strapiUrl = getStrapiUrl();
  if (!strapiUrl) {
    slugCategoryCache = new Map();
    return slugCategoryCache;
  }

  slugCategoryPromise = withTimeout(
    fetchSlugCategoryMap(strapiUrl).catch(() => new Map()),
    options.timeoutMs ?? 1800,
  ).then((result) => {
    slugCategoryCache = result instanceof Map ? result : new Map();
    slugCategoryPromise = null;
    return slugCategoryCache;
  });

  return slugCategoryPromise;
}

async function getCanonicalResourcePathForSlug(slug, options = {}) {
  const normalizedSlug = normalize(slug);
  if (!normalizedSlug) return "/resources";

  if (options.categoryId) {
    return `/resources/${options.categoryId}/${normalizedSlug}`;
  }

  const map = await getSlugCategoryMap(options);
  const categoryId = map.get(normalizedSlug);
  if (categoryId) {
    return `/resources/${categoryId}/${normalizedSlug}`;
  }

  return `/resources/${normalizedSlug}`;
}

module.exports = {
  getCanonicalResourcePathForSlug,
  getSlugCategoryMap,
};
