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

    // Resolve each item against Supabase products by UUID or slug so stale localStorage IDs work seamlessly
    const normalizedItems = [];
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

      let productRow = null;
      if (UUID_REGEX.test(candidateId)) {
        const { data } = await supabase
          .from("products")
          .select("id, name, stock_status")
          .eq("id", candidateId)
          .maybeSingle();
        productRow = data;
      } else if (candidateSlug) {
        const { data } = await supabase
          .from("products")
          .select("id, name, stock_status")
          .eq("slug", candidateSlug)
          .maybeSingle();
        productRow = data;
      }

      if (!productRow) {
        return NextResponse.json(
          {
            error: `Product "${entry?.name || "Unknown"}" is no longer available in the database.`,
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

      const existing = normalizedItems.find(
        (i) => i.product_id === productRow.id
      );
      if (existing) {
        existing.quantity += qty;
      } else {
        normalizedItems.push({
          product_id: productRow.id,
          quantity: qty,
        });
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
