/**
 * Standalone CLI Migration Script: Local Sample Product Images -> Supabase Storage
 *
 * Usage (from repository root):
 *   Option A (Admin credentials):
 *     ADMIN_EMAIL=admin@luckyhardwares.com ADMIN_PASSWORD=yourpassword node backend/scripts/migrate-sample-images.mjs
 *
 *   Option B (Server-side service role key — never expose in frontend):
 *     SUPABASE_SERVICE_ROLE_KEY=your_service_role_key node backend/scripts/migrate-sample-images.mjs
 *
 * Note: You can also trigger this exact migration directly inside the Admin Dashboard
 * (/admin/products -> "Migrate Sample Images to Storage") without running any CLI command.
 */

import fs from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..", "..");
const frontendDir = path.join(repoRoot, "frontend");
const publicDir = path.join(frontendDir, "public");

const require = createRequire(import.meta.url);
const { createClient } = require(path.join(
  frontendDir,
  "node_modules",
  "@supabase",
  "supabase-js"
));

const BUCKET = "product-images";
const MAX_BUCKET_BYTES = 524288;
const MIME_BY_EXT = {
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
};

async function loadEnv() {
  const envPath = path.join(frontendDir, ".env.local");
  try {
    const raw = await fs.readFile(envPath, "utf8");
    const parsed = {};
    for (const line of raw.split(/\r?\n/)) {
      const idx = line.indexOf("=");
      if (idx > 0) {
        const key = line.slice(0, idx).trim();
        const val = line.slice(idx + 1).trim();
        if (key && !key.startsWith("#")) parsed[key] = val;
      }
    }
    return parsed;
  } catch {
    return {};
  }
}

async function main() {
  const fileEnv = await loadEnv();
  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL || fileEnv.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    fileEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!supabaseUrl) {
    console.error("Missing NEXT_PUBLIC_SUPABASE_URL in frontend/.env.local.");
    process.exit(1);
  }

  let supabase;
  if (serviceRoleKey) {
    supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  } else if (anonKey && adminEmail && adminPassword) {
    supabase = createClient(supabaseUrl, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await supabase.auth.signInWithPassword({
      email: adminEmail,
      password: adminPassword,
    });
    if (error || !data?.user) {
      console.error("Admin sign-in failed:", error?.message || "Unknown error");
      process.exit(1);
    }
  } else {
    console.error(
      "Provide either ADMIN_EMAIL + ADMIN_PASSWORD or SUPABASE_SERVICE_ROLE_KEY in your shell environment."
    );
    process.exit(1);
  }

  const [{ data: products, error: prodErr }, { data: categories, error: catErr }] =
    await Promise.all([
      supabase.from("products").select("id, name, slug, images"),
      supabase.from("categories").select("id, name, slug, image_url"),
    ]);

  if (prodErr) throw prodErr;
  if (catErr) throw catErr;

  const localPaths = new Set();
  for (const p of products || []) {
    for (const img of p.images || []) {
      if (typeof img === "string" && img.startsWith("/images/products/")) {
        localPaths.add(img);
      }
    }
  }
  for (const c of categories || []) {
    if (
      typeof c.image_url === "string" &&
      c.image_url.startsWith("/images/products/")
    ) {
      localPaths.add(c.image_url);
    }
  }

  if (localPaths.size === 0) {
    console.log("All products and categories already use non-local URLs.");
    return;
  }

  const uploadedUrlMap = new Map();
  const missingFiles = [];

  for (const localPath of localPaths) {
    const cleanRel = localPath.replace(/^\/+/, "");
    const diskPath = path.join(publicDir, cleanRel);

    let buffer;
    try {
      buffer = await fs.readFile(diskPath);
    } catch {
      missingFiles.push(localPath);
      continue;
    }

    const ext = path.extname(diskPath).toLowerCase();
    const contentType = MIME_BY_EXT[ext];
    if (!contentType) {
      console.warn(`Skipping unsupported image format: ${localPath}`);
      continue;
    }
    if (buffer.byteLength > MAX_BUCKET_BYTES) {
      console.warn(`Skipping ${localPath}: exceeds 512 KB limit.`);
      continue;
    }

    const storagePath = `products/${path.basename(diskPath)}`;
    const { error: uploadErr } = await supabase.storage
      .from(BUCKET)
      .upload(storagePath, buffer, {
        contentType,
        cacheControl: "31536000",
        upsert: true,
      });

    if (uploadErr) {
      console.error(`Upload failed for ${localPath}: ${uploadErr.message}`);
      continue;
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from(BUCKET).getPublicUrl(storagePath);

    uploadedUrlMap.set(localPath, publicUrl);
    console.log(`Uploaded ${localPath} -> ${publicUrl}`);
  }

  let updatedProducts = 0;
  for (const p of products || []) {
    const imgs = Array.isArray(p.images) ? p.images : [];
    let changed = false;
    const nextImages = imgs.map((img) => {
      const mapped = uploadedUrlMap.get(img);
      if (mapped && mapped !== img) {
        changed = true;
        return mapped;
      }
      return img;
    });

    if (changed) {
      const { error } = await supabase
        .from("products")
        .update({ images: nextImages })
        .eq("id", p.id);
      if (error) {
        console.error(`Failed to update product ${p.slug}:`, error.message);
      } else {
        updatedProducts += 1;
      }
    }
  }

  let updatedCategories = 0;
  for (const c of categories || []) {
    const mapped = uploadedUrlMap.get(c.image_url);
    if (mapped && mapped !== c.image_url) {
      const { error } = await supabase
        .from("categories")
        .update({ image_url: mapped })
        .eq("id", c.id);
      if (error) {
        console.error(`Failed to update category ${c.slug}:`, error.message);
      } else {
        updatedCategories += 1;
      }
    }
  }

  console.log("\nMigration Summary:");
  console.log(`- Uploaded files: ${uploadedUrlMap.size}`);
  console.log(`- Updated products: ${updatedProducts}`);
  console.log(`- Updated categories: ${updatedCategories}`);
  if (missingFiles.length > 0) {
    console.warn(`- Missing local files (${missingFiles.length}):`, missingFiles);
  } else {
    console.log("- Missing local files: 0");
  }
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
