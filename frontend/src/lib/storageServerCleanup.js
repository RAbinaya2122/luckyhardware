import {
  PRODUCT_IMAGES_BUCKET,
  extractStoragePathFromUrl,
} from "./storageHelpers";

/**
 * Deletes Supabase Storage objects for `candidateUrls` only if no remaining
 * product, category, or shop setting still references that URL.
 */
export async function cleanupUnusedStorageImages(supabase, candidateUrls) {
  const uniqueCandidates = Array.from(
    new Set(
      (candidateUrls || []).filter((u) => Boolean(extractStoragePathFromUrl(u)))
    )
  );
  if (uniqueCandidates.length === 0) return;

  const [{ data: products }, { data: categories }, settingsRes] =
    await Promise.all([
      supabase.from("products").select("images"),
      supabase.from("categories").select("image_url"),
      supabase.from("site_settings").select("shop_logo_url").maybeSingle(),
    ]);

  const inUseUrls = new Set();
  for (const p of products || []) {
    for (const img of p.images || []) {
      if (img) inUseUrls.add(img);
    }
  }
  for (const c of categories || []) {
    if (c.image_url) inUseUrls.add(c.image_url);
  }
  if (!settingsRes?.error && settingsRes?.data?.shop_logo_url) {
    inUseUrls.add(settingsRes.data.shop_logo_url);
  }

  const pathsToDelete = uniqueCandidates
    .filter((url) => !inUseUrls.has(url))
    .map(extractStoragePathFromUrl)
    .filter(Boolean);

  if (pathsToDelete.length > 0) {
    await supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove(pathsToDelete);
  }
}
