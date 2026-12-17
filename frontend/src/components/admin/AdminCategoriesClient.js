"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Upload,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  FolderTree,
} from "lucide-react";
import SafeImage from "@/components/ui/SafeImage";
import { adminFetch, getFreshAccessToken } from "@/lib/adminFetch";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  FALLBACK_IMAGE_DATA_URI,
  PRODUCT_IMAGES_BUCKET,
  compressImageToWebP,
  extractStoragePathFromUrl,
  validateImageFile,
} from "@/lib/storageHelpers";

const ICON_OPTIONS = [
  "Package",
  "Drill",
  "Wrench",
  "Zap",
  "Droplets",
  "Paintbrush",
  "Cylinder",
  "Bricks",
  "ShieldCheck",
];

const EMPTY_FORM = {
  name: "",
  description: "",
  icon: "Package",
  image_url: "",
  display_order: "0",
  parent_id: "",
  is_active: true,
};

const emptySubscribe = () => () => {};

export default function AdminCategoriesClient({ initialCategories = [] }) {
  const router = useRouter();
  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [categories, setCategories] = useState(initialCategories);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [unsavedImgUrls, setUnsavedImgUrls] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [banner, setBanner] = useState("");

  const mainCategories = useMemo(
    () => categories.filter((c) => !c.parent_id),
    [categories]
  );

  const orderedRows = useMemo(() => {
    const rows = [];
    const childrenByParent = new Map();
    for (const c of categories) {
      if (c.parent_id) {
        const arr = childrenByParent.get(c.parent_id) || [];
        arr.push(c);
        childrenByParent.set(c.parent_id, arr);
      }
    }
    for (const main of mainCategories) {
      rows.push({ ...main, isSub: false });
      for (const sub of childrenByParent.get(main.id) || []) {
        rows.push({ ...sub, isSub: true, parentName: main.name });
      }
    }
    // Any orphan subcategories if parent deleted
    for (const c of categories) {
      if (c.parent_id && !mainCategories.some((m) => m.id === c.parent_id)) {
        rows.push({ ...c, isSub: true, parentName: "—" });
      }
    }
    return rows;
  }, [categories, mainCategories]);

  const openAddModal = (parentId = "") => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      parent_id: parentId,
      display_order: String(categories.length + 1),
    });
    setUnsavedImgUrls([]);
    setErrorMsg("");
    setModalOpen(true);
  };

  const openEditModal = (cat) => {
    setEditingId(cat.id);
    setForm({
      name: cat.name || "",
      description: cat.description || "",
      icon: cat.icon || "Package",
      image_url: cat.image_url || "",
      display_order: String(cat.display_order ?? 0),
      parent_id: cat.parent_id || "",
      is_active: cat.is_active !== false,
    });
    setUnsavedImgUrls([]);
    setErrorMsg("");
    setModalOpen(true);
  };

  const closeModal = async () => {
    if (unsavedImgUrls.length > 0) {
      const supabase = createSupabaseBrowserClient();
      const paths = unsavedImgUrls
        .map(extractStoragePathFromUrl)
        .filter(Boolean);
      if (supabase && paths.length > 0) {
        await supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove(paths);
      }
    }
    setModalOpen(false);
    setUnsavedImgUrls([]);
    setErrorMsg("");
  };

  const handleImageUpload = async (file) => {
    if (!file) return;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setErrorMsg("Supabase client is not configured.");
      return;
    }

    setUploading(true);
    setErrorMsg("");
    try {
      await getFreshAccessToken();
      validateImageFile(file);
      const webpFile = await compressImageToWebP(file, {
        defaultBaseName: "category",
      });
      const filePath = `categories/${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 8)}.webp`;

      const { error: uploadErr } = await supabase.storage
        .from(PRODUCT_IMAGES_BUCKET)
        .upload(filePath, webpFile, {
          contentType: "image/webp",
          cacheControl: "31536000",
          upsert: false,
        });

      if (uploadErr) throw new Error(uploadErr.message);

      const {
        data: { publicUrl },
      } = supabase.storage.from(PRODUCT_IMAGES_BUCKET).getPublicUrl(filePath);

      setUnsavedImgUrls((prev) => [...prev, publicUrl]);
      setForm((f) => ({ ...f, image_url: publicUrl }));
    } catch (err) {
      setErrorMsg(err?.message || "Category image upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (form.name.trim().length < 2) {
      setErrorMsg("Category name must be at least 2 characters.");
      return;
    }

    setSaving(true);
    try {
      const endpoint = editingId
        ? `/api/admin/categories/${editingId}`
        : "/api/admin/categories";
      const method = editingId ? "PATCH" : "POST";

      const res = await adminFetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          description: form.description.trim(),
          icon: form.icon,
          image_url: form.image_url.trim(),
          display_order: Number(form.display_order) || 0,
          parent_id: form.parent_id || null,
          is_active: form.is_active,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to save category.");
        return;
      }

      if (editingId) {
        setCategories((prev) =>
          prev.map((c) => (c.id === editingId ? data.category : c))
        );
        setBanner(`Updated "${data.category.name}".`);
      } else {
        setCategories((prev) => [...prev, data.category]);
        setBanner(`Added "${data.category.name}".`);
      }

      setUnsavedImgUrls([]);
      setModalOpen(false);
      router.refresh();
    } catch {
      setErrorMsg("Network error while saving category.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (cat) => {
    setTogglingId(cat.id);
    try {
      const res = await adminFetch(`/api/admin/categories/${cat.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: cat.is_active === false }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner(`Error: ${data.error || "Could not update status."}`);
        return;
      }
      setCategories((prev) =>
        prev.map((c) => (c.id === cat.id ? data.category : c))
      );
      setBanner(
        `${data.category.is_active ? "Enabled" : "Disabled"} "${data.category.name}".`
      );
      router.refresh();
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (cat) => {
    setDeletingId(cat.id);
    try {
      const res = await adminFetch(`/api/admin/categories/${cat.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner(`Error: ${data.error || "Could not delete category."}`);
        return;
      }
      setCategories((prev) => prev.filter((c) => c.id !== cat.id));
      setConfirmDelete(null);
      setBanner(`Deleted "${cat.name}".`);
      router.refresh();
    } finally {
      setDeletingId(null);
    }
  };

  if (!hydrated) {
    return (
      <div className="rounded-2xl bg-white p-10 text-center text-sm text-navy/60 border border-navy/10">
        Loading categories manager...
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-orange">
            Department Hierarchy
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy mt-1">
            Categories &amp; Subcategories ({categories.length})
          </h1>
        </div>

        <button
          type="button"
          onClick={() => openAddModal("")}
          className="inline-flex items-center gap-2 rounded-xl bg-orange px-5 py-2.5 text-sm font-bold text-white shadow-md hover:bg-orange-hover transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Add Category / Subcategory</span>
        </button>
      </div>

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

      <div className="rounded-2xl bg-white border border-navy/10 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-offwhite text-xs uppercase text-navy/65 border-b border-navy/10">
              <tr>
                <th className="px-5 py-3 font-bold">Category</th>
                <th className="px-5 py-3 font-bold">Type</th>
                <th className="px-5 py-3 font-bold">Order</th>
                <th className="px-5 py-3 font-bold">Visibility</th>
                <th className="px-5 py-3 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {orderedRows.map((cat) => (
                <tr
                  key={cat.id}
                  className={`hover:bg-offwhite/40 ${
                    cat.is_active === false ? "opacity-60" : ""
                  }`}
                >
                  <td className="px-5 py-3.5">
                    <div
                      className={`flex items-center gap-3 ${
                        cat.isSub ? "pl-6" : ""
                      }`}
                    >
                      <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-offwhite border border-navy/10">
                        <SafeImage
                          src={cat.image_url || FALLBACK_IMAGE_DATA_URI}
                          alt={cat.name}
                          fill
                          sizes="44px"
                          className="object-cover"
                        />
                      </div>
                      <div>
                        <div className="font-bold text-navy flex items-center gap-1.5">
                          {cat.isSub && (
                            <FolderTree className="h-3.5 w-3.5 text-orange" />
                          )}
                          <span>{cat.name}</span>
                        </div>
                        <div className="text-xs text-navy/55 line-clamp-1">
                          {cat.isSub
                            ? `Subcategory of ${cat.parentName}`
                            : cat.description || cat.slug}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-xs font-semibold text-navy/75">
                    {cat.isSub ? "Subcategory" : "Main Category"}
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs text-navy/70">
                    {cat.display_order ?? 0}
                  </td>
                  <td className="px-5 py-3.5">
                    <button
                      type="button"
                      disabled={togglingId === cat.id}
                      onClick={() => handleToggleActive(cat)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold cursor-pointer ${
                        cat.is_active !== false
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-gray-200 text-gray-700"
                      }`}
                    >
                      {cat.is_active !== false ? (
                        <>
                          <Eye className="h-3 w-3" />
                          <span>Active</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3 w-3" />
                          <span>Hidden</span>
                        </>
                      )}
                    </button>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      {!cat.isSub && (
                        <button
                          type="button"
                          onClick={() => openAddModal(cat.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-orange/30 px-2.5 py-1.5 text-xs font-semibold text-orange hover:bg-orange hover:text-white transition-colors cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Sub
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditModal(cat)}
                        className="inline-flex items-center gap-1 rounded-lg border border-navy/15 px-3 py-1.5 text-xs font-semibold text-navy hover:bg-navy hover:text-white transition-colors cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(cat)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-600 hover:text-white transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Category Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-dark/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-navy/10 overflow-hidden my-8">
            <div className="bg-navy text-white px-6 py-4 flex items-center justify-between">
              <h2 className="text-lg font-extrabold">
                {editingId
                  ? "Edit Category"
                  : form.parent_id
                  ? "Add Subcategory"
                  : "Add Category"}
              </h2>
              <button
                type="button"
                onClick={closeModal}
                className="rounded-lg p-1.5 text-white/80 hover:bg-white/10 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              {errorMsg && (
                <div className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1">
                  Category Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, name: e.target.value }))
                  }
                  placeholder="e.g. PVC Doors & Door Fittings"
                  className="w-full rounded-xl border border-navy/15 bg-offwhite/60 px-3.5 py-2.5 text-sm text-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1">
                    Parent Category (Optional)
                  </label>
                  <select
                    value={form.parent_id}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, parent_id: e.target.value }))
                    }
                    className="w-full rounded-xl border border-navy/15 bg-offwhite/60 px-3 py-2.5 text-sm text-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange"
                  >
                    <option value="">None (Main Category)</option>
                    {mainCategories
                      .filter((m) => m.id !== editingId)
                      .map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.display_order}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, display_order: e.target.value }))
                    }
                    className="w-full rounded-xl border border-navy/15 bg-offwhite/60 px-3.5 py-2.5 text-sm text-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1">
                    Icon
                  </label>
                  <select
                    value={form.icon}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, icon: e.target.value }))
                    }
                    className="w-full rounded-xl border border-navy/15 bg-offwhite/60 px-3 py-2.5 text-sm text-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange"
                  >
                    {ICON_OPTIONS.map((ic) => (
                      <option key={ic} value={ic}>
                        {ic}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 text-sm font-semibold text-navy cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.is_active}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, is_active: e.target.checked }))
                      }
                      className="h-4 w-4 rounded accent-orange"
                    />
                    <span>Visible on Storefront</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, description: e.target.value }))
                  }
                  className="w-full rounded-xl border border-navy/15 bg-offwhite/60 px-3.5 py-2 text-sm text-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange"
                />
              </div>

              <div className="flex items-center gap-4 pt-2 border-t border-navy/10">
                <div className="relative h-16 w-20 rounded-xl overflow-hidden bg-offwhite border border-navy/10 shrink-0">
                  <SafeImage
                    src={form.image_url || FALLBACK_IMAGE_DATA_URI}
                    alt="Category preview"
                    fill
                    sizes="80px"
                    className="object-cover"
                  />
                </div>
                <label className="inline-flex items-center gap-2 rounded-xl bg-navy px-4 py-2 text-xs font-bold text-white hover:bg-orange transition-colors cursor-pointer">
                  {uploading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Uploading...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4" />
                      <span>Upload Thumbnail</span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/webp,image/jpeg,image/png"
                    disabled={uploading}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleImageUpload(f);
                      e.target.value = "";
                    }}
                    className="sr-only"
                  />
                </label>
              </div>

              <div className="pt-4 border-t border-navy/10 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-xl border border-navy/15 px-4 py-2 text-sm font-semibold text-navy hover:bg-offwhite cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="inline-flex items-center gap-2 rounded-xl bg-orange px-5 py-2 text-sm font-bold text-white hover:bg-orange-hover cursor-pointer disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{editingId ? "Save Changes" : "Create"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-dark/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-navy/10 space-y-4">
            <h3 className="text-lg font-extrabold text-navy">
              Delete Category?
            </h3>
            <p className="text-sm text-navy/75">
              Delete <strong className="text-navy">{confirmDelete.name}</strong>?
              Products in this category will not be deleted (their category will
              simply be unset).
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
                onClick={() => handleDelete(confirmDelete)}
                className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2 text-sm font-bold text-white hover:bg-red-700 cursor-pointer disabled:opacity-60"
              >
                {deletingId === confirmDelete.id && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
