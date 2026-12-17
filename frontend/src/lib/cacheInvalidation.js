import { revalidatePath, revalidateTag } from "next/cache";

export function invalidateProductCache(slug = null) {
  revalidateTag("products", { expire: 0 });
  if (slug) {
    revalidateTag(`product-${slug}`, { expire: 0 });
    revalidatePath(`/products/${slug}`);
  } else {
    revalidatePath("/products/[slug]", "page");
  }
  revalidatePath("/");
  revalidatePath("/products");
}

export function invalidateCategoryCache() {
  revalidateTag("categories", { expire: 0 });
  revalidateTag("products", { expire: 0 });
  revalidatePath("/", "layout");
  revalidatePath("/products");
}

export function invalidateSettingsCache() {
  revalidateTag("site-settings", { expire: 0 });
  revalidatePath("/", "layout");
}
