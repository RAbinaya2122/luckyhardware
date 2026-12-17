"use client";

import { createSupabaseBrowserClient } from "@/lib/supabase/client";

/**
 * Ensures the browser Supabase client has a fresh access token (refreshing if
 * missing or within 60s of expiry) and sends it via Authorization header
 * alongside cookies to `/api/admin/*` endpoints.
 */
export async function getFreshAccessToken() {
  const supabase = createSupabaseBrowserClient();
  if (!supabase) return null;

  const {
    data: { session },
  } = await supabase.auth.getSession();

  const nowSec = Math.floor(Date.now() / 1000);
  if (session?.access_token && (!session.expires_at || session.expires_at - nowSec > 60)) {
    return session.access_token;
  }

  const { data: refreshed } = await supabase.auth.refreshSession();
  return refreshed?.session?.access_token || session?.access_token || null;
}

export async function adminFetch(url, options = {}) {
  const headers = new Headers(options.headers || {});
  const token = await getFreshAccessToken();
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  return fetch(url, {
    ...options,
    headers,
    credentials: "include",
  });
}
