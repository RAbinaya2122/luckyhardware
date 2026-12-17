import { NextResponse, after } from "next/server";
import { getVerifiedAdmin } from "@/lib/adminAuth";
import { invalidateCategoryCache } from "@/lib/cacheInvalidation";
import { cleanupUnusedStorageImages } from "@/lib/storageServerCleanup";

const CATEGORY_SELECT =
  "id, name, slug, description, icon, image_url, display_order, parent_id, is_active, created_at";

export async function PATCH(request, { params }) {
  const admin = await getVerifiedAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const body = await request.json();

    const updates = {};

    if (body?.name !== undefined) {
      const name = String(body.name).trim();
      if (name.length < 2) {
        return NextResponse.json(
          { error: "Category name must be at least 2 characters." },
          { status: 400 }
        );
      }
      updates.name = name;
    }

    if (body?.description !== undefined) {
      updates.description = String(body.description).trim();
    }
    if (body?.icon !== undefined) {
      updates.icon = String(body.icon).trim() || "Package";
    }
    if (body?.display_order !== undefined) {
      updates.display_order = Math.max(
        0,
        Math.floor(Number(body.display_order) || 0)
      );
    }
    if (body?.parent_id !== undefined) {
      const parentId = body.parent_id ? String(body.parent_id).trim() : null;
      if (parentId && parentId === id) {
        return NextResponse.json(
          { error: "A category cannot be its own parent." },
          { status: 400 }
        );
      }
      updates.parent_id = parentId;
    }
    if (body?.is_active !== undefined) {
      updates.is_active = Boolean(body.is_active);
    }

    const hasImageUpdate = body?.image_url !== undefined;
    let oldImageUrl = null;
    if (hasImageUpdate) {
      const { data: existing, error: fetchError } = await admin.supabase
        .from("categories")
        .select("id, image_url")
        .eq("id", id)
        .maybeSingle();

      if (fetchError || !existing) {
        return NextResponse.json(
          { error: "Category not found." },
          { status: 404 }
        );
      }

      oldImageUrl = existing.image_url || "";
      updates.image_url = String(body.image_url).trim();
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "No valid fields provided for update." },
        { status: 400 }
      );
    }

    const { data: updated, error } = await admin.supabase
      .from("categories")
      .update(updates)
      .eq("id", id)
      .select(CATEGORY_SELECT)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (!updated) {
      return NextResponse.json(
        { error: "Category not found." },
        { status: 404 }
      );
    }

    if (hasImageUpdate && oldImageUrl && oldImageUrl !== updates.image_url) {
      after(async () => {
        try {
          await cleanupUnusedStorageImages(admin.supabase, [oldImageUrl]);
        } catch {
          // Best-effort storage cleanup
        }
      });
    }

    invalidateCategoryCache();

    return NextResponse.json({ category: updated });
  } catch {
    return NextResponse.json(
      { error: "Failed to update category." },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  const admin = await getVerifiedAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;

    const { data: existing, error: fetchError } = await admin.supabase
      .from("categories")
      .select("id, image_url")
      .eq("id", id)
      .maybeSingle();

    if (fetchError || !existing) {
      return NextResponse.json(
        { error: "Category not found." },
        { status: 404 }
      );
    }

    const { error: deleteError } = await admin.supabase
      .from("categories")
      .delete()
      .eq("id", id);

    if (deleteError) {
      return NextResponse.json({ error: deleteError.message }, { status: 400 });
    }

    if (existing.image_url) {
      after(async () => {
        try {
          await cleanupUnusedStorageImages(admin.supabase, [existing.image_url]);
        } catch {
          // Best-effort storage cleanup
        }
      });
    }

    invalidateCategoryCache();

    return NextResponse.json({ deleted: true, id });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete category." },
      { status: 500 }
    );
  }
}
