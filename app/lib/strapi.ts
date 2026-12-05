/**
 * Strapi media URL normalization helpers.
 * Unused legacy `getAllBlogs` and `getBlogBySlug` helpers (which used `createdAt` before `publishedAt`)
 * were removed per N28 / D16; active resource loaders live in `app/lib/resourcePosts.ts` and
 * `app/lib/resourceCollection.ts`.
 */

/**
 * Normalize image URL from CMS.
 * Handles cases where URL might already be absolute or have double slashes.
 */
export function normalizeImageUrl(baseUrl: string, imagePath: string): string {
  if (!imagePath) return "/placeholder-image.jpg";

  if (imagePath.startsWith("http://") || imagePath.startsWith("https://")) {
    return imagePath;
  }

  const cleanBaseUrl = baseUrl.replace(/\/+$/, "");
  const cleanImagePath = imagePath.startsWith("/")
    ? imagePath
    : `/${imagePath}`;

  return `${cleanBaseUrl}${cleanImagePath}`;
}

/**
 * Extract image URL from Strapi media field.
 * Handles both single media and array of media across Strapi v4 and v5 response shapes.
 */
export function getImageUrl(mediaField: any, baseUrl: string): string | null {
  if (!mediaField) {
    return null;
  }

  // Strapi v4 array of media
  if (Array.isArray(mediaField.data) && mediaField.data.length > 0) {
    const firstImage = mediaField.data[0];
    if (firstImage?.attributes?.url) {
      return normalizeImageUrl(baseUrl, firstImage.attributes.url);
    }
  }

  // Strapi v4 single media object
  if (mediaField.data?.attributes?.url) {
    return normalizeImageUrl(baseUrl, mediaField.data.attributes.url);
  }

  // Direct attributes object
  if (mediaField.attributes?.url) {
    return normalizeImageUrl(baseUrl, mediaField.attributes.url);
  }

  // Strapi v5 flat object
  if (mediaField.url && typeof mediaField.url === "string") {
    return normalizeImageUrl(baseUrl, mediaField.url);
  }

  // Strapi v5 array of objects
  if (Array.isArray(mediaField) && mediaField.length > 0) {
    const firstImage = mediaField[0];
    if (firstImage?.url && typeof firstImage.url === "string") {
      return normalizeImageUrl(baseUrl, firstImage.url);
    }
    if (firstImage?.attributes?.url) {
      return normalizeImageUrl(baseUrl, firstImage.attributes.url);
    }
  }

  if (mediaField.data === null) {
    return null;
  }

  return null;
}
