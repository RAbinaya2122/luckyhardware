import { NextResponse } from "next/server";
import { getVerifiedAdmin } from "@/lib/adminAuth";
import { cleanupUnusedStorageImages } from "@/lib/storageServerCleanup";

export async function PATCH(request, { params }) {
  const admin = await getVerifiedAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const body = await request.json();

    const { data: existing, error: fetchError } = await admin.supabase
      .from("categories")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (fetchError || !existing) {
      return NextResponse.json(
        { error: "Category not found." },
        { status: 404 }
      );
    }

    const name =
      body?.name !== undefined ? String(body.name).trim() : existing.name;
    const description =
      body?.description !== undefined
        ? String(body.description).trim()
        : existing.description || "";
    const icon =
      body?.icon !== undefined
        ? String(body.icon).trim() || "Package"
        : existing.icon || "Package";
    const imageUrl =
      body?.image_url !== undefined
        ? String(body.image_url).trim()
        : existing.image_url || "";
    const displayOrder =
      body?.display_order !== undefined
        ? Math.max(0, Math.floor(Number(body.display_order) || 0))
        : existing.display_order ?? 0;
    const parentId =
      body?.parent_id !== undefined
        ? body.parent_id
          ? String(body.parent_id).trim()
          : null
        : existing.parent_id ?? null;
    const isActive =
      body?.is_active !== undefined
        ? Boolean(body.is_active)
        : existing.is_active !== false;

    if (name.length < 2) {
      return NextResponse.json(
        { error: "Category name must be at least 2 characters." },
        { status: 400 }
      );
    }

    if (parentId && parentId === id) {
      return NextResponse.json(
        { error: "A category cannot be its own parent." },
        { status: 400 }
      );
    }

    const { data: updated, error } = await admin.supabase
      .from("categories")
      .update({
        name,
        description,
        icon,
        image_url: imageUrl,
        display_order: displayOrder,
        parent_id: parentId,
        is_active: isActive,
      })
      .eq("id", id)
      .select(
        "id, name, slug, description, icon, image_url, display_order, parent_id, is_active, created_at"
      )
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (existing.image_url && existing.image_url !== imageUrl) {
      await cleanupUnusedStorageImages(admin.supabase, [existing.image_url]);
    }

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
      await cleanupUnusedStorageImages(admin.supabase, [existing.image_url]);
    }

    return NextResponse.json({ deleted: true, id });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete category." },
      { status: 500 }
    );
  }
}
