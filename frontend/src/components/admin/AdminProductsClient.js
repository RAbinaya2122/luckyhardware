"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  Upload,
  X,
  Star,
  Loader2,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  CloudUpload,
  DatabaseZap,
  Eye,
  EyeOff,
  ImageOff,
} from "lucide-react";
import SafeImage from "@/components/ui/SafeImage";
import { adminFetch, getFreshAccessToken } from "@/lib/adminFetch";
import { REFERENCE_EXTRACTED_PRODUCTS } from "@/data/referenceCatalogue";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  FALLBACK_IMAGE_DATA_URI,
  PRODUCT_IMAGES_BUCKET,
  compressImageToWebP,
  extractStoragePathFromUrl,
  validateImageFile,
} from "@/lib/storageHelpers";
import { formatPrice } from "@/lib/formatters";

const STOCK_LABELS = {
  in_stock: { label: "In Stock", cls: "bg-emerald-100 text-emerald-800" },
  low_stock: { label: "Limited", cls: "bg-amber-100 text-amber-800" },
  out_of_stock: { label: "Out of Stock", cls: "bg-red-100 text-red-700" },
};

const EMPTY_FORM = {
  name: "",
  description: "",
  category_id: "",
  subcategory: "",
  brand: "",
  model_number: "",
  variants: "",
  price: "",
  is_sample_price: false,
  is_active: true,
  stock_status: "in_stock",
  stock_quantity: "10",
  is_featured: false,
  images: [],
};

const emptySubscribe = () => () => {};

export default function AdminProductsClient({
  initialProducts = [],
  categories = [],
}) {
  const router = useRouter();
  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [products, setProducts] = useState(initialProducts);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [showAll, setShowAll] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [newlyUploadedUrls, setNewlyUploadedUrls] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [banner, setBanner] = useState("");
  const [migrating, setMigrating] = useState(false);
  const [migrationNotice, setMigrationNotice] = useState(null);
  const [importingRef, setImportingRef] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  const mainCategories = useMemo(
    () => categories.filter((c) => !c.parent_id),
    [categories]
  );

  const missingReferenceCount = useMemo(() => {
    const existingSlugs = new Set(products.map((p) => p.slug));
    return REFERENCE_EXTRACTED_PRODUCTS.filter((r) => !existingSlugs.has(r.slug))
      .length;
  }, [products]);

  const handleImportReferenceCatalogue = async () => {
    setImportingRef(true);
    setMigrationNotice(null);
    setBanner("");
    try {
      const res = await adminFetch("/api/admin/import-catalogue", {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setMigrationNotice({
          type: "error",
          text:
            res.status === 401
              ? "Your admin session has expired. Please sign in again."
              : data.error || "Catalogue import failed.",
        });
        return;
      }

      const r = data.result;
      const refreshed = await adminFetch("/api/admin/products");
      if (refreshed.ok) {
        const refreshedData = await refreshed.json();
        if (Array.isArray(refreshedData.products)) {
          setProducts(refreshedData.products);
        }
      }

      const needImgNote =
        r.productsNeedingImage > 0
          ? ` ${r.productsNeedingImage} product(s) marked as needing images.`
          : "";
      const errNote =
        r.errors?.length > 0 ? ` Errors: ${r.errors.join(" | ")}` : "";

      setMigrationNotice({
        type: r.errors?.length > 0 ? "warn" : "success",
        text: `Imported ${r.categoriesAdded} new category(ies), ${r.productsAdded} new product(s), and uploaded ${r.imagesUploaded} WebP image(s) to Supabase Storage.${needImgNote}${errNote}`,
      });
      router.refresh();
    } catch {
      setMigrationNotice({
        type: "error",
        text: "Network error while importing reference catalogue.",
      });
    } finally {
      setImportingRef(false);
    }
  };

  const hasLocalSampleImages = useMemo(() => {
    const prodHasLocal = products.some((p) =>
      (p.images || []).some(
        (img) => typeof img === "string" && img.startsWith("/images/products/")
      )
    );
    const catHasLocal = categories.some(
      (c) =>
        typeof c.image_url === "string" &&
        c.image_url.startsWith("/images/products/")
    );
    return prodHasLocal || catHasLocal;
  }, [products, categories]);

  const handleMigrateSampleImages = async () => {
    setMigrating(true);
    setMigrationNotice(null);
    setBanner("");
    try {
      const res = await adminFetch("/api/admin/migrate-images", {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setMigrationNotice({
          type: "error",
          text:
            res.status === 401
              ? "Your admin session has expired. Please sign in again."
              : data.error || "Migration failed.",
        });
        return;
      }

      const r = data.result;
      const refreshed = await adminFetch("/api/admin/products");
      if (refreshed.ok) {
        const refreshedData = await refreshed.json();
        if (Array.isArray(refreshedData.products)) {
          setProducts(refreshedData.products);
        }
      }

      const missingNote =
        r.missingFiles?.length > 0
          ? ` Missing local files: ${r.missingFiles.join(", ")}.`
          : "";
      const errorNote =
        r.errors?.length > 0 ? ` Errors: ${r.errors.join(" | ")}` : "";

      setMigrationNotice({
        type: r.missingFiles?.length > 0 || r.errors?.length > 0 ? "warn" : "success",
        text: `Migrated ${r.uploadedCount} image(s) to Supabase Storage, updated ${r.updatedProductsCount} product(s) and ${r.updatedCategoriesCount} category thumbnail(s).${missingNote}${errorNote}`,
      });
      router.refresh();
    } catch {
      setMigrationNotice({
        type: "error",
        text: "Network error while migrating sample images.",
      });
    } finally {
      setMigrating(false);
    }
  };

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const catId = p.category_id || p.categories?.id || "";
      const matchCat = categoryFilter === "all" || catId === categoryFilter;
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.brand || "").toLowerCase().includes(q) ||
        (p.model_number || "").toLowerCase().includes(q) ||
        (p.subcategory || "").toLowerCase().includes(q) ||
        (p.description || "").toLowerCase().includes(q) ||
        (p.categories?.name || "").toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [products, search, categoryFilter]);

  const adminPageSize = 25;
  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / adminPageSize));
  const safePage = showAll ? 1 : Math.min(Math.max(1, page), totalPages);
  const paginatedProducts = useMemo(() => {
    if (showAll) return filteredProducts;
    const start = (safePage - 1) * adminPageSize;
    return filteredProducts.slice(start, start + adminPageSize);
  }, [filteredProducts, safePage, showAll]);

  const openAddModal = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      category_id: mainCategories[0]?.id || categories[0]?.id || "",
    });
    setNewlyUploadedUrls([]);
    setErrorMsg("");
    setModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingId(product.id);
    setForm({
      name: product.name || "",
      description: product.description || "",
      category_id: product.category_id || product.categories?.id || "",
      subcategory: product.subcategory || "",
      brand: product.brand || "",
      model_number: product.model_number || "",
      variants: product.variants || "",
      price: String(product.price ?? ""),
      is_sample_price: Boolean(product.is_sample_price),
      is_active: product.is_active !== false,
      stock_status: product.stock_status || "in_stock",
      stock_quantity: String(product.stock_quantity ?? 0),
      is_featured: Boolean(product.is_featured),
      images: Array.isArray(product.images) ? [...product.images] : [],
    });
    setNewlyUploadedUrls([]);
    setErrorMsg("");
    setModalOpen(true);
  };

  const closeModalAndCleanupUnsaved = async () => {
    if (newlyUploadedUrls.length > 0) {
      const supabase = createSupabaseBrowserClient();
      if (supabase) {
        const paths = newlyUploadedUrls
          .map(extractStoragePathFromUrl)
          .filter(Boolean);
        if (paths.length > 0) {
          await supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove(paths);
        }
      }
    }
    setModalOpen(false);
    setNewlyUploadedUrls([]);
    setErrorMsg("");
  };

  const uploadFilesToStorage = async (fileList, replaceIndex = null) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setErrorMsg("Supabase client is not configured.");
      return;
    }

    setUploading(true);
    setErrorMsg("");

    try {
      await getFreshAccessToken();
      const uploadedUrls = [];
      for (const file of files) {
        validateImageFile(file);
        const webpFile = await compressImageToWebP(file);
        const filePath = `products/${Date.now()}-${Math.random()
          .toString(36)
          .slice(2, 8)}.webp`;

        const { error: uploadError } = await supabase.storage
          .from(PRODUCT_IMAGES_BUCKET)
          .upload(filePath, webpFile, {
            contentType: "image/webp",
            cacheControl: "31536000",
            upsert: false,
          });

        if (uploadError) {
          throw new Error(uploadError.message);
        }

        const {
          data: { publicUrl },
        } = supabase.storage.from(PRODUCT_IMAGES_BUCKET).getPublicUrl(filePath);

        uploadedUrls.push(publicUrl);
      }

      setNewlyUploadedUrls((prev) => [...prev, ...uploadedUrls]);

      if (replaceIndex !== null && uploadedUrls[0]) {
        setForm((prev) => {
          const nextImages = [...prev.images];
          nextImages[replaceIndex] = uploadedUrls[0];
          return { ...prev, images: nextImages };
        });
      } else {
        setForm((prev) => ({
          ...prev,
          images: [...prev.images, ...uploadedUrls],
        }));
      }
    } catch (err) {
      setErrorMsg(err?.message || "Image upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveImage = (index) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index),
    }));
  };

  const handleSetPrimaryImage = (index) => {
    if (index === 0) return;
    setForm((prev) => {
      const next = [...prev.images];
      const [chosen] = next.splice(index, 1);
      next.unshift(chosen);
      return { ...prev, images: next };
    });
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (form.name.trim().length < 2) {
      setErrorMsg("Please enter a valid product name.");
      return;
    }

    setSaving(true);
    try {
      const endpoint = editingId
        ? `/api/admin/products/${editingId}`
        : "/api/admin/products";
      const method = editingId ? "PATCH" : "POST";

      const res = await adminFetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          description: form.description.trim(),
          category_id: form.category_id || null,
          subcategory: form.subcategory.trim(),
          brand: form.brand.trim(),
          model_number: form.model_number.trim(),
          variants: form.variants.trim(),
          price: Number(form.price),
          is_sample_price: form.is_sample_price,
          is_active: form.is_active,
          stock_status: form.stock_status,
          stock_quantity: Number(form.stock_quantity) || 0,
          is_featured: form.is_featured,
          images: form.images,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to save product.");
        setSaving(false);
        return;
      }

      if (editingId) {
        setProducts((prev) =>
          prev.map((p) => (p.id === editingId ? data.product : p))
        );
        setBanner(`Updated "${data.product.name}".`);
      } else {
        setProducts((prev) => [data.product, ...prev]);
        setBanner(`Added "${data.product.name}".`);
      }

      setNewlyUploadedUrls([]);
      setModalOpen(false);
      router.refresh();
    } catch {
      setErrorMsg("Network error while saving product.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (product) => {
    setDeletingId(product.id);
    try {
      const res = await adminFetch(`/api/admin/products/${product.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner(`Error: ${data.error || "Could not delete product."}`);
        return;
      }
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      setBanner(`Deleted "${product.name}" and cleaned up its storage images.`);
      setConfirmDelete(null);
      router.refresh();
    } finally {
      setDeletingId(null);
    }
  };

  const handleToggleProductActive = async (product) => {
    setTogglingId(product.id);
    try {
      const res = await adminFetch(`/api/admin/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: product.is_active === false }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner(`Error: ${data.error || "Could not update status."}`);
        return;
      }
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? data.product : p))
      );
      setBanner(
        `${data.product.is_active ? "Enabled" : "Disabled"} "${data.product.name}".`
      );
      router.refresh();
    } finally {
      setTogglingId(null);
    }
  };

  if (!hydrated) {
    return (
      <div className="rounded-2xl bg-white p-10 text-center text-sm text-navy/60 border border-navy/10">
        Loading products manager...
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-orange">
            Inventory Management
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy mt-1">
            Products ({products.length})
          </h1>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 rounded-xl bg-orange px-5 py-2.5 text-sm font-bold text-white shadow-md hover:bg-orange-hover transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Add New Product</span>
        </button>
      </div>

      {missingReferenceCount > 0 && (
        <div className="rounded-2xl bg-offwhite p-4 sm:p-5 border border-orange/40 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-bold uppercase tracking-wider text-orange">
              Reference Catalogue Ready ({missingReferenceCount} New Products)
            </div>
            <p className="text-xs sm:text-sm text-navy/80">
              Import the 8 new categories and {missingReferenceCount} extracted
              products (with original WebP visuals uploaded to Supabase Storage
              and products without visuals flagged as needing images).
            </p>
          </div>
          <button
            type="button"
            disabled={importingRef}
            onClick={handleImportReferenceCatalogue}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-navy px-4 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-orange transition-colors shrink-0 cursor-pointer disabled:opacity-60"
          >
            {importingRef ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Importing Catalogue...</span>
              </>
            ) : (
              <>
                <DatabaseZap className="h-4 w-4 text-orange" />
                <span>Import Reference Catalogue</span>
              </>
            )}
          </button>
        </div>
      )}

      {hasLocalSampleImages && (
        <div className="rounded-2xl bg-navy text-white p-4 sm:p-5 border border-navy/10 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-bold uppercase tracking-wider text-orange">
              Supabase Storage Migration Available
            </div>
            <p className="text-xs sm:text-sm text-white/85">
              Some products or categories still point to local{" "}
              <code className="text-orange">/images/products/</code> paths.
              Upload them to Supabase Storage and update database records in one
              click.
            </p>
          </div>
          <button
            type="button"
            disabled={migrating}
            onClick={handleMigrateSampleImages}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange px-4 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-orange-hover transition-colors shrink-0 cursor-pointer disabled:opacity-60"
          >
            {migrating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Migrating Images...</span>
              </>
            ) : (
              <>
                <CloudUpload className="h-4 w-4" />
                <span>Migrate Sample Images to Storage</span>
              </>
            )}
          </button>
        </div>
      )}

      {migrationNotice && (
        <div
          role="status"
          className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm shadow-sm ${
            migrationNotice.type === "error"
              ? "bg-red-50 border-red-200 text-red-700"
              : migrationNotice.type === "warn"
              ? "bg-amber-50 border-amber-200 text-amber-800"
              : "bg-white border-emerald-200 text-emerald-800"
          }`}
        >
          <span>{migrationNotice.text}</span>
          <button
            type="button"
            onClick={() => setMigrationNotice(null)}
            className="text-navy/40 hover:text-navy cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {banner && (
        <div className="flex items-center justify-between gap-3 rounded-xl bg-white border border-emerald-200 px-4 py-3 text-sm text-emerald-800 shadow-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>{banner}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner("")}
            className="text-navy/40 hover:text-navy cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Search & Category Filter */}
      <div className="rounded-2xl bg-white p-4 border border-navy/10 shadow-sm flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-navy/40" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search products by name or category..."
            className="w-full rounded-xl border border-navy/15 bg-offwhite/60 pl-10 pr-4 py-2 text-sm text-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-navy/15 bg-offwhite/60 px-3.5 py-2 text-sm font-medium text-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange cursor-pointer"
        >
          <option value="all">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      {/* Products Table */}
      <div className="rounded-2xl bg-white border border-navy/10 shadow-sm overflow-hidden">
        {filteredProducts.length === 0 ? (
          <div className="p-12 text-center text-sm text-navy/65">
            No products match your search or filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-offwhite text-xs uppercase text-navy/65 border-b border-navy/10">
                <tr>
                  <th className="px-5 py-3 font-bold">Product</th>
                  <th className="px-5 py-3 font-bold">Category</th>
                  <th className="px-5 py-3 font-bold">Price</th>
                  <th className="px-5 py-3 font-bold">Stock</th>
                  <th className="px-5 py-3 font-bold">Featured</th>
                  <th className="px-5 py-3 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy/10">
                {paginatedProducts.map((product) => {
                  const thumb =
                    product.images?.[0] || FALLBACK_IMAGE_DATA_URI;
                  const stock =
                    STOCK_LABELS[product.stock_status] || STOCK_LABELS.in_stock;

                  return (
                    <tr
                      key={product.id}
                      className={`hover:bg-offwhite/40 ${
                        product.is_active === false ? "opacity-60" : ""
                      }`}
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="relative h-12 w-14 shrink-0 overflow-hidden rounded-lg bg-offwhite border border-navy/10">
                            <SafeImage
                              src={thumb}
                              alt={product.name}
                              fill
                              sizes="56px"
                              className="object-cover"
                            />
                          </div>
                          <div>
                            <div className="font-bold text-navy line-clamp-1">
                              {product.name}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 text-xs text-navy/55 mt-0.5">
                              {product.brand && (
                                <span className="font-semibold text-navy/75">
                                  {product.brand}
                                </span>
                              )}
                              <span>• {product.images?.length || 0} image(s)</span>
                              {product.specifications?.image_type ===
                                "Representative Demo Visual" && (
                                <span className="inline-flex items-center rounded bg-orange/10 border border-orange/30 px-1.5 py-0.5 text-[10px] font-semibold text-orange">
                                  Demo Visual
                                </span>
                              )}
                              {(product.needs_image ||
                                (product.images?.length || 0) === 0) && (
                                <span className="inline-flex items-center gap-0.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                                  <ImageOff className="h-2.5 w-2.5" />
                                  Needs Image
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-navy/75">
                        <div>{product.categories?.name || "—"}</div>
                        {product.subcategory && (
                          <div className="text-[11px] text-navy/50">
                            {product.subcategory}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-3.5 font-bold text-navy">
                        <div>{formatPrice(product.price)}</div>
                        {product.is_sample_price && (
                          <div className="text-[10px] font-semibold text-orange">
                            Sample Price
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${stock.cls}`}
                        >
                          {stock.label} ({product.stock_quantity ?? 0})
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex flex-col items-start gap-1">
                          {product.is_featured ? (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-orange">
                              <Star className="h-3.5 w-3.5 fill-orange" />
                              Featured
                            </span>
                          ) : (
                            <span className="text-xs text-navy/45">Standard</span>
                          )}
                          <button
                            type="button"
                            disabled={togglingId === product.id}
                            onClick={() => handleToggleProductActive(product)}
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold cursor-pointer ${
                              product.is_active !== false
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-gray-200 text-gray-700"
                            }`}
                          >
                            {product.is_active !== false ? (
                              <>
                                <Eye className="h-2.5 w-2.5" />
                                Active
                              </>
                            ) : (
                              <>
                                <EyeOff className="h-2.5 w-2.5" />
                                Hidden
                              </>
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(product)}
                            className="inline-flex items-center gap-1 rounded-lg border border-navy/15 px-3 py-1.5 text-xs font-semibold text-navy hover:bg-navy hover:text-white transition-colors cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(product)}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-600 hover:text-white transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {filteredProducts.length > adminPageSize && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-navy/10 bg-offwhite/60 px-5 py-3 text-xs sm:text-sm">
            <span className="font-medium text-navy/70">
              {showAll
                ? `Showing all ${filteredProducts.length} products`
                : `Showing ${(safePage - 1) * adminPageSize + 1}–${Math.min(
                    safePage * adminPageSize,
                    filteredProducts.length
                  )} of ${filteredProducts.length} products (Page ${safePage} of ${totalPages})`}
            </span>
            <div className="flex items-center gap-2">
              {!showAll && (
                <>
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="rounded-lg border border-navy/15 bg-white px-3 py-1.5 text-xs font-bold text-navy hover:bg-navy hover:text-white transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="rounded-lg border border-navy/15 bg-white px-3 py-1.5 text-xs font-bold text-navy hover:bg-navy hover:text-white transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => {
                  setShowAll((prev) => !prev);
                  setPage(1);
                }}
                className="rounded-lg bg-navy px-3 py-1.5 text-xs font-bold text-white hover:bg-orange transition-colors cursor-pointer"
              >
                {showAll ? `Paginate (${adminPageSize})` : "Show All"}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-dark/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-3xl bg-white shadow-2xl border border-navy/10 overflow-hidden my-8">
            <div className="bg-navy text-white px-6 py-4 flex items-center justify-between">
              <h2 className="text-lg font-extrabold">
                {editingId ? "Edit Product" : "Add New Product"}
              </h2>
              <button
                type="button"
                onClick={closeModalAndCleanupUnsaved}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-white/80 hover:bg-white/10 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveProduct}
              className="p-6 space-y-5 max-h-[80vh] overflow-y-auto"
            >
              {errorMsg && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 p-3 text-xs sm:text-sm text-red-700"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, name: e.target.value }))
                    }
                    placeholder="e.g. Heavy-Duty 13mm Hammer Drill"
                    className="w-full rounded-xl border border-navy/15 bg-offwhite/60 px-3.5 py-2.5 text-sm text-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1">
                    Category *
                  </label>
                  <select
                    required
                    value={form.category_id}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, category_id: e.target.value }))
                    }
                    className="w-full rounded-xl border border-navy/15 bg-offwhite/60 px-3.5 py-2.5 text-sm text-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1">
                    Subcategory (Optional)
                  </label>
                  <input
                    type="text"
                    value={form.subcategory}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, subcategory: e.target.value }))
                    }
                    placeholder="e.g. CPVC Pipes, Impact Drills"
                    className="w-full rounded-xl border border-navy/15 bg-offwhite/60 px-3.5 py-2.5 text-sm text-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1">
                    Brand
                  </label>
                  <input
                    type="text"
                    value={form.brand}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, brand: e.target.value }))
                    }
                    placeholder="e.g. Finolex, Bosch, Asian Paints"
                    className="w-full rounded-xl border border-navy/15 bg-offwhite/60 px-3.5 py-2.5 text-sm text-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1">
                    Model Number
                  </label>
                  <input
                    type="text"
                    value={form.model_number}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, model_number: e.target.value }))
                    }
                    placeholder="e.g. GSB 600 RE, H-700"
                    className="w-full rounded-xl border border-navy/15 bg-offwhite/60 px-3.5 py-2.5 text-sm text-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1">
                    Variants / Size / Capacity
                  </label>
                  <input
                    type="text"
                    value={form.variants}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, variants: e.target.value }))
                    }
                    placeholder="e.g. 1 Inch (25mm) | 3 Meter Length | SDR 11"
                    className="w-full rounded-xl border border-navy/15 bg-offwhite/60 px-3.5 py-2.5 text-sm text-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1">
                    Price (₹) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={form.price}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, price: e.target.value }))
                    }
                    placeholder="e.g. 1450"
                    className="w-full rounded-xl border border-navy/15 bg-offwhite/60 px-3.5 py-2.5 text-sm text-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1">
                    Availability Status
                  </label>
                  <select
                    value={form.stock_status}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, stock_status: e.target.value }))
                    }
                    className="w-full rounded-xl border border-navy/15 bg-offwhite/60 px-3.5 py-2.5 text-sm text-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange"
                  >
                    <option value="in_stock">In Stock</option>
                    <option value="low_stock">Limited Stock</option>
                    <option value="out_of_stock">Out of Stock</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1">
                    Stock Quantity
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.stock_quantity}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, stock_quantity: e.target.value }))
                    }
                    className="w-full rounded-xl border border-navy/15 bg-offwhite/60 px-3.5 py-2.5 text-sm text-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, description: e.target.value }))
                    }
                    placeholder="Describe key specs, size, material, and usage..."
                    className="w-full rounded-xl border border-navy/15 bg-offwhite/60 px-3.5 py-2.5 text-sm text-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange"
                  />
                </div>

                <div className="sm:col-span-2 flex flex-wrap gap-5">
                  <label className="inline-flex items-center gap-2 text-sm font-semibold text-navy cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.is_featured}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, is_featured: e.target.checked }))
                      }
                      className="h-4 w-4 rounded accent-orange"
                    />
                    <span>Featured on Homepage</span>
                  </label>

                  <label className="inline-flex items-center gap-2 text-sm font-semibold text-navy cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.is_active}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, is_active: e.target.checked }))
                      }
                      className="h-4 w-4 rounded accent-orange"
                    />
                    <span>Active on Storefront</span>
                  </label>

                  <label className="inline-flex items-center gap-2 text-sm font-semibold text-navy cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.is_sample_price}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          is_sample_price: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 rounded accent-orange"
                    />
                    <span>Sample / Estimated Price</span>
                  </label>
                </div>
              </div>

              {/* Images Management (Multi-Upload WebP + Replace + Remove) */}
              <div className="space-y-3 pt-2 border-t border-navy/10">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-navy/80">
                      Product Images (Auto-optimized to WebP ~100–200 KB)
                    </div>
                    <div className="text-xs text-navy/60">
                      First image is the primary thumbnail. You can upload
                      multiple images, replace existing ones, or leave empty to
                      flag as needing an image.
                    </div>
                  </div>

                  <label className="inline-flex items-center gap-2 rounded-xl bg-navy px-4 py-2 text-xs font-bold text-white hover:bg-orange transition-colors cursor-pointer">
                    {uploading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Optimizing &amp; Uploading...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="h-4 w-4" />
                        <span>Upload Images</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/webp,image/jpeg,image/png"
                      multiple
                      disabled={uploading}
                      onChange={(e) => {
                        uploadFilesToStorage(e.target.files);
                        e.target.value = "";
                      }}
                      className="sr-only"
                    />
                  </label>
                </div>

                {form.images.length === 0 ? (
                  <div className="rounded-2xl border-2 border-dashed border-navy/20 bg-offwhite/50 p-6 text-center text-xs text-navy/60">
                    No images selected yet. Click <strong>Upload Images</strong>{" "}
                    to add one or more product photos.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {form.images.map((imgUrl, idx) => (
                      <div
                        key={`${imgUrl}-${idx}`}
                        className="rounded-xl border border-navy/15 bg-offwhite p-2 space-y-2"
                      >
                        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-white">
                          <SafeImage
                            src={imgUrl}
                            alt={`Product image ${idx + 1}`}
                            fill
                            sizes="150px"
                            className="object-cover"
                          />
                          {idx === 0 && (
                            <span className="absolute top-1.5 left-1.5 rounded bg-orange px-1.5 py-0.5 text-[10px] font-bold text-white">
                              Primary
                            </span>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-1">
                          {idx > 0 ? (
                            <button
                              type="button"
                              onClick={() => handleSetPrimaryImage(idx)}
                              className="text-[11px] font-semibold text-navy hover:text-orange cursor-pointer"
                            >
                              Make Primary
                            </button>
                          ) : (
                            <span className="text-[10px] text-navy/50">Main</span>
                          )}

                          <div className="flex items-center gap-1">
                            <label
                              title="Replace image"
                              className="p-1 rounded hover:bg-white text-navy/70 hover:text-orange cursor-pointer"
                            >
                              <RefreshCw className="h-3.5 w-3.5" />
                              <input
                                type="file"
                                accept="image/webp,image/jpeg,image/png"
                                disabled={uploading}
                                onChange={(e) => {
                                  uploadFilesToStorage(e.target.files, idx);
                                  e.target.value = "";
                                }}
                                className="sr-only"
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => handleRemoveImage(idx)}
                              title="Remove image"
                              className="p-1 rounded hover:bg-white text-red-600 cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-navy/10 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={closeModalAndCleanupUnsaved}
                  className="rounded-xl border border-navy/15 px-5 py-2.5 text-sm font-semibold text-navy hover:bg-offwhite cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="inline-flex items-center gap-2 rounded-xl bg-orange px-6 py-2.5 text-sm font-bold text-white hover:bg-orange-hover transition-colors cursor-pointer disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{editingId ? "Save Changes" : "Create Product"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-dark/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-navy/10 space-y-4">
            <h3 className="text-lg font-extrabold text-navy">
              Delete Product?
            </h3>
            <p className="text-sm text-navy/75">
              Are you sure you want to delete{" "}
              <strong className="text-navy">{confirmDelete.name}</strong>? Any
              uploaded images in Supabase Storage for this product will also be
              removed.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="rounded-xl border border-navy/15 px-4 py-2 text-sm font-semibold text-navy hover:bg-offwhite cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingId === confirmDelete.id}
                onClick={() => handleDeleteProduct(confirmDelete)}
                className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2 text-sm font-bold text-white hover:bg-red-700 cursor-pointer disabled:opacity-60"
              >
                {deletingId === confirmDelete.id && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                <span>Delete Product</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
