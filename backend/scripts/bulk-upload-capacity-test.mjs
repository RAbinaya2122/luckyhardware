/**
 * Lucky Hardwares — Automated Bulk Product & Image Capacity Test Script
 *
 * Safely migrates the 13 existing products marked needs_image = true and adds
 * 256 new unique hardware products (300 total products) with optimized WebP
 * Representative Demo Visuals stored in Supabase Storage bucket "product-images".
 *
 * Security:
 *   - Uses backend-only credentials (process.env / optional backend/.env).
 *   - NEVER expose SUPABASE_SERVICE_ROLE_KEY in frontend code or Git.
 *
 * Usage (from repository root):
 *   Dry-run validation (no Supabase writes):
 *     node backend/scripts/bulk-upload-capacity-test.mjs --dry-run
 *
 *   Live capacity upload (PowerShell):
 *     $env:SUPABASE_SERVICE_ROLE_KEY="your_service_role_key"; node backend/scripts/bulk-upload-capacity-test.mjs
 *
 *   Or using Admin credentials (PowerShell):
 *     $env:ADMIN_EMAIL="admin@example.com"; $env:ADMIN_PASSWORD="your_password"; node backend/scripts/bulk-upload-capacity-test.mjs
 */

import dns from "node:dns";
dns.setDefaultResultOrder("ipv4first");

import fs from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..", "..");
const frontendDir = path.join(repoRoot, "frontend");
const backendDir = path.join(repoRoot, "backend");
const imagesDir = path.join(backendDir, "seed-images-bulk");
const reportsDir = path.join(backendDir, "reports");

const require = createRequire(import.meta.url);
const { createClient } = require(path.join(
  frontendDir,
  "node_modules",
  "@supabase",
  "supabase-js"
));

const BUCKET = "product-images";
const MAX_BUCKET_BYTES = 524288; // 512 KB enforced by 03_storage.sql
const BATCH_SIZE = 5;

async function parseEnvFile(envPath) {
  try {
    const raw = await fs.readFile(envPath, "utf8");
    const parsed = {};
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const idx = trimmed.indexOf("=");
      if (idx > 0) {
        const key = trimmed.slice(0, idx).trim();
        let val = trimmed.slice(idx + 1).trim();
        if (
          (val.startsWith('"') && val.endsWith('"')) ||
          (val.startsWith("'") && val.endsWith("'"))
        ) {
          val = val.slice(1, -1);
        }
        parsed[key] = val;
      }
    }
    return parsed;
  } catch {
    return {};
  }
}

async function listAllBucketObjects(supabase, folder) {
  const files = [];
  let offset = 0;
  const limit = 1000;
  while (true) {
    const { data, error } = await supabase.storage.from(BUCKET).list(folder, {
      limit,
      offset,
      sortBy: { column: "name", order: "asc" },
    });
    if (error) {
      throw new Error(`Storage list error on "${folder}": ${error.message}`);
    }
    if (!data || data.length === 0) break;
    for (const item of data) {
      if (item.id || item.metadata?.size != null) {
        files.push({
          path: folder ? `${folder}/${item.name}` : item.name,
          name: item.name,
          size: Number(item.metadata?.size || 0),
        });
      }
    }
    if (data.length < limit) break;
    offset += limit;
  }
  return files;
}

function isValidWebp(buffer) {
  if (!buffer || buffer.length < 12) return false;
  return (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  );
}

async function runDryCheck(existing13, items256) {
  console.log("=== DRY-RUN VALIDATION (No Supabase Writes) ===");
  const allTargets = [...existing13, ...items256];
  const sizes = [];
  const missingFiles = [];
  const invalidFiles = [];

  const slugSet = new Set();
  for (const item of allTargets) {
    if (slugSet.has(item.slug)) {
      throw new Error(`Duplicate slug in manifests: ${item.slug}`);
    }
    slugSet.add(item.slug);

    const filePath = path.join(imagesDir, `${item.slug}.webp`);
    try {
      const buf = await fs.readFile(filePath);
      if (!isValidWebp(buf) || buf.length > MAX_BUCKET_BYTES) {
        invalidFiles.push({ slug: item.slug, size: buf.length });
      } else {
        sizes.push(buf.length);
      }
    } catch {
      missingFiles.push(item.slug);
    }
  }

  const totalBytes = sizes.reduce((sum, s) => sum + s, 0);
  const avgKb = sizes.length ? totalBytes / sizes.length / 1024 : 0;
  const maxKb = sizes.length ? Math.max(...sizes) / 1024 : 0;
  const minKb = sizes.length ? Math.min(...sizes) / 1024 : 0;

  console.log(`Manifest products: ${existing13.length} existing needs_image + ${items256.length} new = ${allTargets.length}`);
  console.log(`Valid WebP images ready: ${sizes.length}/${allTargets.length}`);
  console.log(`Missing images: ${missingFiles.length} | Invalid/Oversized images: ${invalidFiles.length}`);
  console.log(
    `Prepared Image Footprint: ${(totalBytes / (1024 * 1024)).toFixed(2)} MB | Avg: ${avgKb.toFixed(1)} KB | Min: ${minKb.toFixed(1)} KB | Max: ${maxKb.toFixed(1)} KB`
  );

  if (missingFiles.length > 0 || invalidFiles.length > 0) {
    console.error("Dry run found missing or invalid image files.");
    process.exit(1);
  }
  console.log("Dry-run check PASSED.");
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const dryRun = args.has("--dry-run");
  const forceUpload = args.has("--force-upload");

  const existing13 = JSON.parse(
    await fs.readFile(path.join(backendDir, "data", "existing-needs-image-13.json"), "utf8")
  );
  const items256 = JSON.parse(
    await fs.readFile(path.join(backendDir, "data", "bulk-catalogue-256.json"), "utf8")
  );

  if (dryRun) {
    await runDryCheck(existing13, items256);
    return;
  }

  const frontendEnv = await parseEnvFile(path.join(frontendDir, ".env.local"));
  const backendEnv = await parseEnvFile(path.join(backendDir, ".env"));

  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    backendEnv.NEXT_PUBLIC_SUPABASE_URL ||
    frontendEnv.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    backendEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    frontendEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceRoleKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY || backendEnv.SUPABASE_SERVICE_ROLE_KEY;
  const adminEmail = process.env.ADMIN_EMAIL || backendEnv.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD || backendEnv.ADMIN_PASSWORD;

  if (!supabaseUrl) {
    console.error("Error: NEXT_PUBLIC_SUPABASE_URL not found in frontend/.env.local or env.");
    process.exit(1);
  }

  let supabase;
  if (serviceRoleKey) {
    supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    console.log("Authenticated using backend-only SUPABASE_SERVICE_ROLE_KEY.");
  } else if (anonKey && adminEmail && adminPassword) {
    supabase = createClient(supabaseUrl, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await supabase.auth.signInWithPassword({
      email: adminEmail,
      password: adminPassword,
    });
    if (error || !data?.user) {
      console.error("Admin sign-in failed:", error?.message || "Invalid credentials");
      process.exit(1);
    }
    console.log(`Authenticated as admin: ${data.user.email}`);
  } else {
    console.error(
      [
        "Missing backend upload credentials.",
        "Run with either SUPABASE_SERVICE_ROLE_KEY or ADMIN_EMAIL + ADMIN_PASSWORD in your shell or backend/.env.",
        "Example (PowerShell):",
        '  $env:SUPABASE_SERVICE_ROLE_KEY="your_service_role_key"; node backend/scripts/bulk-upload-capacity-test.mjs',
      ].join("\n")
    );
    process.exit(1);
  }

  // 1. Load categories and existing products
  const { data: categories, error: catErr } = await supabase
    .from("categories")
    .select("id, name, slug, display_order")
    .order("display_order", { ascending: true });
  if (catErr) throw new Error(`Failed to load categories: ${catErr.message}`);

  const catBySlug = new Map(categories.map((c) => [c.slug, c]));

  const { data: existingProducts, error: prodErr } = await supabase
    .from("products")
    .select("id, name, slug, category_id, images, needs_image, specifications, is_active");
  if (prodErr) throw new Error(`Failed to load products: ${prodErr.message}`);

  const existingBySlug = new Map(existingProducts.map((p) => [p.slug, p]));
  console.log(`Initial DB state: ${categories.length} categories, ${existingProducts.length} products.`);

  // 2. Snapshot current bucket contents so reruns skip redundant uploads
  const preExistingFiles = await listAllBucketObjects(supabase, "products");
  const existingStorageMap = new Map(preExistingFiles.map((f) => [f.name, f.size]));
  console.log(`Initial bucket objects in products/: ${preExistingFiles.length}`);

  // 3. Prepare tasks: 13 existing needs_image items + 256 new products
  const tasks = [
    ...existing13.map((item) => ({ kind: "existing_needs_image", item })),
    ...items256.map((item) => ({ kind: "new_product", item })),
  ];

  const stats = {
    scriptUploadedCount: 0,
    scriptReusedStorageCount: 0,
    scriptUploadedBytes: 0,
    scriptUploadedSizes: [],
    updatedExistingNeedsImage: 0,
    insertedNewProducts: 0,
    skippedAlreadyComplete: 0,
    failedUploads: [],
    failedDbWrites: [],
  };

  async function processTask(task) {
    const { kind, item } = task;
    const filename = `${item.slug}.webp`;
    const storagePath = `products/${filename}`;
    const localFile = path.join(imagesDir, filename);

    // Read & validate local WebP
    let buf;
    try {
      buf = await fs.readFile(localFile);
    } catch (e) {
      stats.failedUploads.push({ slug: item.slug, reason: `Local file missing: ${e.message}` });
      return;
    }

    if (!isValidWebp(buf) || buf.length > MAX_BUCKET_BYTES) {
      stats.failedUploads.push({
        slug: item.slug,
        reason: `Invalid WebP or > 512 KB (${buf.length} bytes)`,
      });
      return;
    }

    const existingProd = existingBySlug.get(item.slug);
    const hasImageAlready =
      existingProd &&
      Array.isArray(existingProd.images) &&
      existingProd.images.length > 0 &&
      !existingProd.needs_image;

    if (kind === "new_product" && hasImageAlready && !forceUpload) {
      stats.skippedAlreadyComplete += 1;
      return;
    }
    if (kind === "existing_needs_image" && hasImageAlready && !forceUpload) {
      stats.skippedAlreadyComplete += 1;
      return;
    }

    // Upload image if not already present in Storage (or --force-upload)
    let uploadedNow = false;
    if (forceUpload || !existingStorageMap.has(filename) || existingStorageMap.get(filename) === 0) {
      const { error: upErr } = await supabase.storage.from(BUCKET).upload(storagePath, buf, {
        contentType: "image/webp",
        cacheControl: "86400",
        upsert: true,
      });
      if (upErr) {
        stats.failedUploads.push({ slug: item.slug, reason: upErr.message });
        return;
      }

      // Verify uploaded object exists in bucket listing
      const { data: verifyList, error: listErr } = await supabase.storage
        .from(BUCKET)
        .list("products", { search: filename, limit: 10 });
      const verifiedObj = verifyList?.find((f) => f.name === filename);
      if (listErr || !verifiedObj) {
        stats.failedUploads.push({
          slug: item.slug,
          reason: listErr?.message || "Upload verification lookup failed",
        });
        return;
      }

      uploadedNow = true;
      stats.scriptUploadedCount += 1;
      stats.scriptUploadedBytes += buf.length;
      stats.scriptUploadedSizes.push(buf.length);
      existingStorageMap.set(filename, buf.length);
    } else {
      stats.scriptReusedStorageCount += 1;
    }

    const { data: pubData } = supabase.storage.from(BUCKET).getPublicUrl(storagePath);
    const rawPublicUrl = pubData?.publicUrl;
    if (!rawPublicUrl) {
      stats.failedUploads.push({ slug: item.slug, reason: "Unable to resolve Storage public URL" });
      return;
    }
    const publicUrl = forceUpload ? `${rawPublicUrl}?v=2` : rawPublicUrl;

    // DB Update or Insert
    if (kind === "existing_needs_image") {
      if (!existingProd) {
        stats.failedDbWrites.push({ slug: item.slug, reason: "Expected existing product not found in DB" });
        return;
      }
      const nextSpecs = {
        ...(existingProd.specifications && typeof existingProd.specifications === "object"
          ? existingProd.specifications
          : {}),
        image_type: "Representative Product Photo",
      };
      const { error: updErr } = await supabase
        .from("products")
        .update({
          images: [publicUrl],
          needs_image: false,
          specifications: nextSpecs,
        })
        .eq("id", existingProd.id);
      if (updErr) {
        stats.failedDbWrites.push({ slug: item.slug, reason: updErr.message });
      } else {
        stats.updatedExistingNeedsImage += 1;
      }
    } else {
      const cat = catBySlug.get(item.category_slug);
      if (!cat) {
        stats.failedDbWrites.push({
          slug: item.slug,
          reason: `Unknown category_slug "${item.category_slug}"`,
        });
        return;
      }

      if (existingProd) {
        // Safe repair if product row existed without image
        const { error: repairErr } = await supabase
          .from("products")
          .update({
            images: [publicUrl],
            needs_image: false,
            specifications: {
              ...(existingProd.specifications || {}),
              ...(item.specifications || {}),
              image_type: "Representative Product Photo",
            },
          })
          .eq("id", existingProd.id);
        if (repairErr) {
          stats.failedDbWrites.push({ slug: item.slug, reason: repairErr.message });
        } else {
          stats.updatedExistingNeedsImage += 1;
        }
      } else {
        const { error: insErr } = await supabase.from("products").insert({
          name: item.name,
          slug: item.slug,
          category_id: cat.id,
          subcategory: item.subcategory,
          brand: item.brand,
          model_number: item.model_number,
          variants: item.variants,
          description: item.description,
          specifications: item.specifications,
          price: item.price,
          is_sample_price: true,
          stock_status: item.stock_status || "in_stock",
          stock_quantity: item.stock_quantity ?? 20,
          images: [publicUrl],
          needs_image: false,
          is_featured: Boolean(item.is_featured),
          is_active: true,
        });
        if (insErr) {
          stats.failedDbWrites.push({ slug: item.slug, reason: insErr.message });
        } else {
          stats.insertedNewProducts += 1;
        }
      }
    }

    if (uploadedNow && stats.scriptUploadedCount % 25 === 0) {
      console.log(`Uploaded & verified ${stats.scriptUploadedCount} images so far...`);
    }
  }

  // Execute batches safely
  for (let i = 0; i < tasks.length; i += BATCH_SIZE) {
    const batch = tasks.slice(i, i + BATCH_SIZE);
    await Promise.all(batch.map(processTask));
  }

  // 4. Final Live Verification & Capacity Report
  const { data: finalProducts, error: finalErr } = await supabase
    .from("products")
    .select("id, name, slug, category_id, images, needs_image, is_active");
  if (finalErr) throw new Error(`Final verification query failed: ${finalErr.message}`);

  const storageProducts = await listAllBucketObjects(supabase, "products");
  const storageBranding = await listAllBucketObjects(supabase, "branding");
  const storageCategories = await listAllBucketObjects(supabase, "categories");
  const allBucketFiles = [...storageProducts, ...storageBranding, ...storageCategories];

  const totalBucketBytes = allBucketFiles.reduce((sum, f) => sum + f.size, 0);
  const productsMissingImage = finalProducts.filter(
    (p) => p.needs_image || !Array.isArray(p.images) || p.images.length === 0
  );

  const categoryBreakdown = categories.map((cat) => ({
    name: cat.name,
    slug: cat.slug,
    count: finalProducts.filter((p) => p.category_id === cat.id).length,
  }));

  const report = {
    generated_at: new Date().toISOString(),
    database: {
      total_products: finalProducts.length,
      target_count: 300,
      exact_300_achieved: finalProducts.length === 300,
      total_categories: categories.length,
      products_without_images: productsMissingImage.length,
      products_per_category: categoryBreakdown,
    },
    bulk_script_run: {
      new_images_uploaded_this_run: stats.scriptUploadedCount,
      existing_storage_images_reused: stats.scriptReusedStorageCount,
      updated_existing_needs_image: stats.updatedExistingNeedsImage,
      inserted_new_products: stats.insertedNewProducts,
      skipped_already_complete: stats.skippedAlreadyComplete,
      uploaded_bytes_this_run: stats.scriptUploadedBytes,
      uploaded_mb_this_run: Number((stats.scriptUploadedBytes / (1024 * 1024)).toFixed(2)),
      average_uploaded_kb: stats.scriptUploadedSizes.length
        ? Number((stats.scriptUploadedBytes / stats.scriptUploadedSizes.length / 1024).toFixed(1))
        : 0,
      largest_uploaded_kb: stats.scriptUploadedSizes.length
        ? Number((Math.max(...stats.scriptUploadedSizes) / 1024).toFixed(1))
        : 0,
      failed_uploads: stats.failedUploads,
      failed_db_writes: stats.failedDbWrites,
    },
    supabase_storage_bucket_observed: {
      bucket_name: BUCKET,
      products_folder_files: storageProducts.length,
      branding_folder_files: storageBranding.length,
      categories_folder_files: storageCategories.length,
      total_bucket_files: allBucketFiles.length,
      total_bucket_bytes: totalBucketBytes,
      total_bucket_mb: Number((totalBucketBytes / (1024 * 1024)).toFixed(2)),
      average_file_kb: allBucketFiles.length
        ? Number((totalBucketBytes / allBucketFiles.length / 1024).toFixed(1))
        : 0,
      largest_file_kb: allBucketFiles.length
        ? Number((Math.max(...allBucketFiles.map((f) => f.size)) / 1024).toFixed(1))
        : 0,
      note: "Computed directly from object metadata in bucket product-images; total project quota across other buckets/WAL requires Supabase Dashboard.",
    },
  };

  await fs.mkdir(reportsDir, { recursive: true });
  const reportPath = path.join(reportsDir, "capacity-test-report.json");
  await fs.writeFile(reportPath, JSON.stringify(report, null, 2));

  console.log("\n=== LUCKY HARDWARES CAPACITY TEST REPORT ===");
  console.log(`Total products in DB        : ${report.database.total_products} (Target: 300)`);
  console.log(`Total categories            : ${report.database.total_categories}`);
  console.log(`Products without images     : ${report.database.products_without_images}`);
  console.log(`Images uploaded this run    : ${report.bulk_script_run.new_images_uploaded_this_run} (${report.bulk_script_run.uploaded_mb_this_run} MB)`);
  console.log(`Total files in bucket       : ${report.supabase_storage_bucket_observed.total_bucket_files} (${report.supabase_storage_bucket_observed.total_bucket_mb} MB)`);
  console.log(`Avg / Largest bucket image  : ${report.supabase_storage_bucket_observed.average_file_kb} KB / ${report.supabase_storage_bucket_observed.largest_file_kb} KB`);
  console.log(`Failed uploads / DB writes  : ${report.bulk_script_run.failed_uploads.length} / ${report.bulk_script_run.failed_db_writes.length}`);
  console.log(`Full JSON report written to : ${reportPath}`);

  if (stats.failedUploads.length > 0 || stats.failedDbWrites.length > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
