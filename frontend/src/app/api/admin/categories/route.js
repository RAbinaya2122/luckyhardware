import { NextResponse } from "next/server";
import { getVerifiedAdmin } from "@/lib/adminAuth";
import { invalidateCategoryCache } from "@/lib/cacheInvalidation";
import { slugify } from "@/lib/formatters";

export async function GET(request) {
  const admin = await getVerifiedAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await admin.supabase
    .from("categories")
    .select(
      "id, name, slug, description, icon, image_url, display_order, parent_id, is_active, created_at"
    )
    .order("display_order", { ascending: true })
    .order("name", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ categories: data || [] });
}

export async function POST(request) {
  const admin = await getVerifiedAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const name = String(body?.name || "").trim();
    const description = String(body?.description || "").trim();
    const icon = String(body?.icon || "Package").trim() || "Package";
    const imageUrl = String(body?.image_url || "").trim();
    const displayOrder = Math.max(
      0,
      Math.floor(Number(body?.display_order) || 0)
    );
    const parentId = body?.parent_id ? String(body.parent_id).trim() : null;
    const isActive = body?.is_active !== false;

    if (name.length < 2) {
      return NextResponse.json(
        { error: "Category name must be at least 2 characters." },
        { status: 400 }
      );
    }

    const baseSlug = slugify(name) || `category-${Date.now()}`;
    const { data: existingSlug } = await admin.supabase
      .from("categories")
      .select("id")
      .eq("slug", baseSlug)
      .maybeSingle();

    const finalSlug = existingSlug
      ? `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`
      : baseSlug;

    const { data: inserted, error } = await admin.supabase
      .from("categories")
      .insert({
        name,
        slug: finalSlug,
        description,
        icon,
        image_url: imageUrl,
        display_order: displayOrder,
        parent_id: parentId,
        is_active: isActive,
      })
      .select(
        "id, name, slug, description, icon, image_url, display_order, parent_id, is_active, created_at"
      )
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    invalidateCategoryCache();

    return NextResponse.json({ category: inserted }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to create category." },
      { status: 500 }
    );
  }
}
