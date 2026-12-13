import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { demoClient } from "./demo";

const hasSupabase = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
export const demoMode = !hasSupabase && process.env.DEMO_MODE === "1";
export const supabaseReady = hasSupabase || demoMode;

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
