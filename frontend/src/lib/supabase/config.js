export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

  const isValidUrl =
    url.startsWith("https://") && !url.includes("your_supabase_project_url");
  const isValidKey =
    anonKey.length > 20 && !anonKey.includes("your_supabase_anon_key");

  return {
    url,
    anonKey,
    isConfigured: isValidUrl && isValidKey,
  };
}
