import { NextResponse } from "next/server";
import { getVerifiedAdmin } from "@/lib/adminAuth";
import { importReferenceCatalogue } from "@/lib/catalogueImport";

export async function POST(request) {
  const admin = await getVerifiedAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await importReferenceCatalogue(admin.supabase);
    return NextResponse.json({ result });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to import reference catalogue." },
      { status: 500 }
    );
  }
}
