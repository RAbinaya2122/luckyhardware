import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { getSupabaseEnv } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function verifyAdminProfile(supabase, userId) {
  const { data: profile, error: profileError } = await supabase
    .from("admin_profiles")
    .select("id, email, full_name, role")
    .eq("id", userId)
    .eq("role", "admin")
    .maybeSingle();

  if (profileError || !profile) {
    return null;
  }
  return profile;
}

const getCookieVerifiedAdminCached = cache(async () => {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (!authError && user) {
    const profile = await verifyAdminProfile(supabase, user.id);
    if (profile) {
      return { supabase, user, profile };
    }
  }

  return null;
});

/**
 * Verifies on the server that the current request has:
 * 1) A valid Supabase Auth user session (from cookies or Bearer JWT)
 * 2) A matching row in public.admin_profiles with role = 'admin'
 */
export async function getVerifiedAdmin(request = null) {
  // 1. Cookie-based SSR session check (deduplicated per server render)
  const cookieAdmin = await getCookieVerifiedAdminCached();
  if (cookieAdmin) {
    return cookieAdmin;
  }

  // 2. Fallback: Bearer JWT sent by authenticated admin client when cookies
  //    are stale or rotated across browser tabs.
  const authHeader = request?.headers?.get("authorization") || "";
  const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i);
  if (bearerMatch) {
    const token = bearerMatch[1].trim();
    const { url, anonKey, isConfigured } = getSupabaseEnv();
    if (isConfigured && token) {
      const tokenClient = createClient(url, anonKey, {
        global: {
          headers: { Authorization: `Bearer ${token}` },
        },
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      });

      const {
        data: { user },
        error: tokenErr,
      } = await tokenClient.auth.getUser(token);

      if (!tokenErr && user) {
        const profile = await verifyAdminProfile(tokenClient, user.id);
        if (profile) {
          return { supabase: tokenClient, user, profile };
        }
      }
    }
  }

  return null;
}

export async function requireAdmin() {
  const admin = await getVerifiedAdmin();
  if (!admin) {
    redirect("/admin/login");
  }
  return admin;
}
