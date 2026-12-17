import { NextResponse } from "next/server";
import { createSupabasePublicClient } from "@/lib/supabase/server";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request) {
  try {
    const supabase = createSupabasePublicClient();
    if (!supabase) {
      return NextResponse.json(
        {
          error:
            "Supabase is not configured. Please add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to frontend/.env.local.",
        },
        { status: 503 }
      );
    }

    const body = await request.json();
    const customerName = String(body?.customerName || "").trim();
    const rawMobile = String(body?.customerMobile || "").trim();
    const customerMobile = rawMobile.replace(/[\s\-+]/g, "");
    const deliveryAddress = String(body?.deliveryAddress || "").trim();
    const rawItems = Array.isArray(body?.items) ? body.items : [];

    // Server-side validation
    if (customerName.length < 2) {
      return NextResponse.json(
        { error: "Please enter a valid customer name (at least 2 characters)." },
        { status: 400 }
      );
    }

    if (!/^[0-9]{10,15}$/.test(customerMobile)) {
      return NextResponse.json(
        { error: "Please enter a valid 10-digit mobile number." },
        { status: 400 }
      );
    }

    if (deliveryAddress.length < 8) {
      return NextResponse.json(
        { error: "Please enter a complete delivery address." },
        { status: 400 }
      );
    }

    if (rawItems.length === 0) {
      return NextResponse.json(
        { error: "Your cart is empty. Please add at least one product." },
        { status: 400 }
      );
    }

    // Resolve all items in parallel batch queries (instead of sequential N+1 lookups)
    const uuidSet = new Set();
    const slugSet = new Set();
    const validatedEntries = [];

    for (const entry of rawItems) {
      const qty = Math.floor(Number(entry?.quantity) || 0);
      if (qty <= 0 || qty > 1000) {
        return NextResponse.json(
          { error: "Invalid item quantity provided." },
          { status: 400 }
        );
      }

      const candidateId = String(entry?.id || "").trim();
      const candidateSlug = String(entry?.slug || "").trim();
      const isUuid = UUID_REGEX.test(candidateId);

      if (isUuid) {
        uuidSet.add(candidateId);
      } else if (candidateSlug) {
        slugSet.add(candidateSlug);
      }

      validatedEntries.push({
        qty,
        candidateId,
        candidateSlug,
        isUuid,
        name: entry?.name || "Unknown",
      });
    }

    const [byIdRes, bySlugRes] = await Promise.all([
      uuidSet.size > 0
        ? supabase
            .from("products")
            .select("id, slug, name, stock_status")
            .in("id", Array.from(uuidSet))
        : Promise.resolve({ data: [] }),
      slugSet.size > 0
        ? supabase
            .from("products")
            .select("id, slug, name, stock_status")
            .in("slug", Array.from(slugSet))
        : Promise.resolve({ data: [] }),
    ]);

    const productById = new Map();
    for (const row of byIdRes.data || []) {
      productById.set(row.id, row);
    }
    const productBySlug = new Map();
    for (const row of bySlugRes.data || []) {
      if (row.slug) productBySlug.set(row.slug, row);
    }

    const normalizedItems = [];
    const normalizedById = new Map();
    for (const entry of validatedEntries) {
      const productRow = entry.isUuid
        ? productById.get(entry.candidateId) || null
        : entry.candidateSlug
        ? productBySlug.get(entry.candidateSlug) || null
        : null;

      if (!productRow) {
        return NextResponse.json(
          {
            error: `Product "${entry.name}" is no longer available in the database.`,
          },
          { status: 400 }
        );
      }

      if (productRow.stock_status === "out_of_stock") {
        return NextResponse.json(
          { error: `"${productRow.name}" is currently out of stock.` },
          { status: 400 }
        );
      }

      const existing = normalizedById.get(productRow.id);
      if (existing) {
        existing.quantity += entry.qty;
      } else {
        const item = {
          product_id: productRow.id,
          quantity: entry.qty,
        };
        normalizedById.set(productRow.id, item);
        normalizedItems.push(item);
      }
    }

    // Create order via secure PostgreSQL RPC (computes prices & total from DB)
    const { data, error } = await supabase.rpc("create_guest_order", {
      p_customer_name: customerName,
      p_customer_mobile: customerMobile,
      p_delivery_address: deliveryAddress,
      p_items: normalizedItems,
    });

    if (error) {
      return NextResponse.json(
        { error: error.message || "Unable to place order. Please try again." },
        { status: 400 }
      );
    }

    const orderResult = Array.isArray(data) ? data[0] : data;
    if (!orderResult) {
      return NextResponse.json(
        { error: "Order was not returned from database." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        order: {
          orderId: orderResult.order_id,
          orderNumber: orderResult.order_number,
          totalAmount: Number(orderResult.total_amount),
          status: orderResult.status,
          createdAt: orderResult.created_at,
          customerName,
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unexpected error submitting order. Please try again." },
      { status: 500 }
    );
  }
}
