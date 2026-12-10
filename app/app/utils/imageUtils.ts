"use client";

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const SUPPORTED_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
];

export interface ImageValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Validates file size and mime type for image uploads.
 */
export function validateImageFile(file: File): ImageValidationResult {
  if (!file.type.startsWith("image/")) {
    return {
      valid: false,
      error: "Only image files (PNG, JPEG, WebP, GIF) are supported.",
    };
  }

  if (SUPPORTED_MIME_TYPES.length > 0 && !SUPPORTED_MIME_TYPES.includes(file.type)) {
    return {
      valid: false,
      error: `Unsupported image format (${file.type}). Please upload PNG, JPEG, WebP, or GIF.`,
    };
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    const sizeInMB = (file.size / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      error: `Image size (${sizeInMB} MB) exceeds maximum allowed limit of 5 MB.`,
    };
  }

  return { valid: true };
}

/**
 * Converts a File or Blob into a Base64 Data URI string.
 * Resizes very large images (e.g. 4K screenshots) to max dimension of 2048px to keep
 * payload fast and well within request limits while maintaining high clarity for charts.
 */
export async function fileToBase64DataUri(
  file: File,
  maxDimension: number = 2048,
  quality: number = 0.88,
): Promise<string> {
  return new Promise((resolve, reject) => {
    // If it's a GIF or SVG, read directly to preserve animation/vector
    if (file.type === "image/gif" || file.type === "image/svg+xml") {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (err) => reject(err);
      reader.readAsDataURL(file);
      return;
    }

    const reader = new FileReader();
    reader.onerror = (err) => reject(err);
    reader.onload = () => {
      const result = reader.result as string;
      if (typeof window === "undefined") {
        resolve(result);
        return;
      }

      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        // If the image is smaller than maxDimension and under 1.5MB, no resizing needed
        if (width <= maxDimension && height <= maxDimension && file.size < 1.5 * 1024 * 1024) {
          resolve(result);
          return;
        }

        // Scale proportionally down
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");

        if (!ctx) {
          resolve(result);
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);

        // Export as JPEG if original is JPEG, otherwise WebP or PNG
        const outputMime = file.type === "image/jpeg" ? "image/jpeg" : "image/png";
        const compressedUri = canvas.toDataURL(
          outputMime,
          outputMime === "image/jpeg" ? quality : undefined,
        );
        resolve(compressedUri);
      };
      img.onerror = () => {
        // Fallback to original data URI on image decode error
        resolve(result);
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Extracts image files from a ClipboardEvent (e.g. user pressed Cmd+V with a screenshot).
 */
export function extractImagesFromClipboard(e: React.ClipboardEvent): File[] {
  const files: File[] = [];
  if (e.clipboardData && e.clipboardData.items) {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.type.indexOf("image") !== -1) {
        const file = item.getAsFile();
        if (file) {
          files.push(file);
        }
      }
    }
  }
  return files;
}
