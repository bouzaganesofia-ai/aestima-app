import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { demoClient } from "./demo";

const hasSupabase = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
// The app runs on sample data until LIVE_MODE=1 is set (when the real Supabase database is ready).
const flag = (v?: string) => ["1", "true", "yes"].includes(String(v ?? "").trim().toLowerCase());
export const demoMode = flag(process.env.DEMO_MODE) || !flag(process.env.LIVE_MODE);
export const supabaseReady = hasSupabase || demoMode;

// What the browser needs for live updates (both values are public by design)
export const liveConfig = hasSupabase && !demoMode
  ? { url: process.env.NEXT_PUBLIC_SUPABASE_URL!, key: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! }
  : null;

export async function createClient(): Promise<SupabaseClient> {
  const cookieStore = await cookies();
  if (demoMode) {
    const role = cookieStore.get("demo_role")?.value === "admin" ? "admin" : "owner";
    return demoClient(role) as unknown as SupabaseClient;
  }
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (list) => {
          try {
            list.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Called from a Server Component: the proxy refreshes the session instead.
          }
        },
      },
    },
  );
}
