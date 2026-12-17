export const PRODUCT_IMAGES_BUCKET = "product-images";
export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/webp",
  "image/jpeg",
  "image/png",
];
export const MAX_IMAGE_INPUT_BYTES = 10 * 1024 * 1024; // 10 MB input limit
export const MAX_BUCKET_FILE_BYTES = 524288; // 512 KB Supabase bucket limit

export const FALLBACK_IMAGE_DATA_URI =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" fill="none">
      <rect width="400" height="300" fill="#F7F4ED"/>
      <rect x="24" y="24" width="352" height="252" rx="18" fill="#FFFFFF" stroke="#172B4D" stroke-opacity="0.12" stroke-width="2"/>
      <g transform="translate(168 104)" stroke="#F28C28" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M40.7 13.3a2.5 2.5 0 0 0 0 3.5l4.3 4.3a2.5 2.5 0 0 0 3.5 0l9.4-9.4a15 15 0 0 1-19.8 19.8L20.8 48.8a5.3 5.3 0 0 1-7.5-7.5l17.3-17.3a15 15 0 0 1 19.8-19.8l-9.7 9.1z"/>
      </g>
      <text x="200" y="206" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="700" fill="#172B4D" fill-opacity="0.65">Image Unavailable</text>
    </svg>`
  );

const ALLOWED_EXT_REGEX = /\.(webp|jpe?g|png)$/i;

/**
 * Validates file type (WebP, JPEG, PNG) and maximum input size before upload/compression.
 */
export function validateImageFile(file) {
  if (!file) {
    throw new Error("No image file selected.");
  }

  const hasAllowedMime = ALLOWED_IMAGE_MIME_TYPES.includes(file.type);
  const hasAllowedExt = ALLOWED_EXT_REGEX.test(file.name || "");

  if (!hasAllowedMime && !(file.type === "" && hasAllowedExt)) {
    throw new Error(
      `"${file.name}" has an unsupported format. Please upload a WebP, JPG, or PNG image.`
    );
  }

  if (file.size <= 0) {
    throw new Error(`"${file.name}" appears to be empty.`);
  }

  if (file.size > MAX_IMAGE_INPUT_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(1);
    throw new Error(
      `"${file.name}" is too large (${mb} MB). Maximum allowed file size is 10 MB.`
    );
  }
}

/**
 * Extracts the storage object path from a Supabase public storage URL.
 * Returns null for local `/images/...` or data URIs so sample/fallback files
 * are never sent to Supabase Storage delete API.
 */
export function extractStoragePathFromUrl(url) {
  if (!url || typeof url !== "string") return null;
  const marker = `/storage/v1/object/public/${PRODUCT_IMAGES_BUCKET}/`;
  const idx = url.indexOf(marker);
  if (idx === -1) return null;
  const rawPath = url.slice(idx + marker.length).split("?")[0];
  return rawPath ? decodeURIComponent(rawPath) : null;
}

async function encodeCanvasToWebP(
  bitmap,
  maxWidth,
  maxHeight,
  quality,
  preserveTransparency = false
) {
  const ratio = Math.min(maxWidth / bitmap.width, maxHeight / bitmap.height, 1);
  const width = Math.max(1, Math.round(bitmap.width * ratio));
  const height = Math.max(1, Math.round(bitmap.height * ratio));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!preserveTransparency) {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(bitmap, 0, 0, width, height);

  return await new Promise((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) resolve(result);
        else reject(new Error("WebP image conversion failed."));
      },
      "image/webp",
      quality
    );
  });
}

/**
 * Client-side browser image compressor targeting ~100-200 KB WebP images
 * and staying strictly under the 512 KB Supabase bucket limit.
 */
export async function compressImageToWebP(file, options = {}) {
  if (typeof window === "undefined") {
    throw new Error("compressImageToWebP can only run in the browser");
  }

  validateImageFile(file);

  const {
    maxWidth = 1000,
    maxHeight = 750,
    preserveTransparency = false,
    defaultBaseName = "product",
  } = options;

  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error(
      `Could not decode "${file.name}". Please choose a valid WebP, JPG, or PNG image.`
    );
  }

  try {
    let blob = await encodeCanvasToWebP(
      bitmap,
      maxWidth,
      maxHeight,
      0.82,
      preserveTransparency
    );

    // Second pass if still above 200 KB
    if (blob.size > 200 * 1024) {
      blob = await encodeCanvasToWebP(
        bitmap,
        Math.round(maxWidth * 0.85),
        Math.round(maxHeight * 0.85),
        0.72,
        preserveTransparency
      );
    }

    // Third pass if still above 350 KB
    if (blob.size > 350 * 1024) {
      blob = await encodeCanvasToWebP(
        bitmap,
        Math.round(maxWidth * 0.72),
        Math.round(maxHeight * 0.72),
        0.62,
        preserveTransparency
      );
    }

    // Final pass to guarantee <= 512 KB bucket limit
    if (blob.size > MAX_BUCKET_FILE_BYTES) {
      blob = await encodeCanvasToWebP(
        bitmap,
        Math.round(maxWidth * 0.58),
        Math.round(maxHeight * 0.58),
        0.5,
        preserveTransparency
      );
    }

    if (blob.size > MAX_BUCKET_FILE_BYTES) {
      throw new Error(
        `"${file.name}" is still over 512 KB after WebP optimization. Please upload a smaller image.`
      );
    }

    const cleanBase = (file.name || "")
      .replace(/\.[^.]+$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/(^-|-$)+/g, "")
      .slice(0, 40);

    return new File([blob], `${cleanBase || defaultBaseName}.webp`, {
      type: "image/webp",
    });
  } finally {
    bitmap.close();
  }
}
