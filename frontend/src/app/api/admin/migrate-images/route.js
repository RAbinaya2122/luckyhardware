import { NextResponse } from "next/server";
import { getVerifiedAdmin } from "@/lib/adminAuth";
import { invalidateCategoryCache } from "@/lib/cacheInvalidation";
import { migrateSampleProductImages } from "@/lib/sampleMigration";

export async function POST(request) {
  const admin = await getVerifiedAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await migrateSampleProductImages(admin.supabase);
    invalidateCategoryCache();
    return NextResponse.json({ result });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to migrate sample product images." },
      { status: 500 }
    );
  }
}
