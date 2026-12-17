"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Lock,
  Mail,
  ShieldCheck,
  AlertCircle,
  Loader2,
  ArrowLeft,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useSiteSettings } from "@/context/SiteSettingsContext";

const emptySubscribe = () => () => {};

export default function AdminLoginPage() {
  const router = useRouter();
  const { settings } = useSiteSettings();
  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setErrorMsg(
        "Supabase is not configured. Please check frontend/.env.local."
      );
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error || !data?.user) {
        setErrorMsg(error?.message || "Invalid email or password.");
        setLoading(false);
        return;
      }

      // Verify this authenticated user is listed in admin_profiles
      const { data: adminProfile, error: profileError } = await supabase
        .from("admin_profiles")
        .select("id, role")
        .eq("id", data.user.id)
        .eq("role", "admin")
        .maybeSingle();

      if (profileError || !adminProfile) {
        await supabase.auth.signOut();
        setErrorMsg(
          "Access denied: this account is not authorized as a store admin."
        );
        setLoading(false);
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setErrorMsg("Unable to sign in right now. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-navy flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-orange text-white shadow-lg shadow-orange/25">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            {settings.shop_name}
          </h1>
          <p className="text-xs sm:text-sm text-white/70">
            Authorized Store Administrator Sign-In
          </p>
        </div>

        <div className="rounded-3xl bg-white p-7 sm:p-8 shadow-2xl border border-white/10 space-y-5">
          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 p-3.5 text-xs sm:text-sm text-red-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {!hydrated ? (
            <div className="py-10 text-center text-sm text-navy/60">
              Loading sign-in form...
            </div>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-email"
                  className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1.5"
                >
                  Admin Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-navy/40" />
                  <input
                    id="admin-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@luckyhardwares.com"
                    className="w-full rounded-xl border border-navy/15 bg-offwhite/60 pl-10 pr-4 py-2.5 text-sm text-navy placeholder:text-navy/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-navy/40" />
                  <input
                    id="admin-password"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter admin password"
                    className="w-full rounded-xl border border-navy/15 bg-offwhite/60 pl-10 pr-4 py-2.5 text-sm text-navy placeholder:text-navy/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-navy px-6 py-3 text-sm font-bold text-white hover:bg-orange transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <span>Sign In to Dashboard</span>
                )}
              </button>
            </form>
          )}

          <div className="pt-3 border-t border-navy/10 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy/70 hover:text-orange transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Return to {settings.shop_name} Storefront</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
