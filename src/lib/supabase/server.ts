import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { demoMode, SUPABASE_KEY, SUPABASE_URL } from "./config";
import { demoClient } from "./demo";

export { demoMode };

// What the browser needs for live updates
export const liveConfig = demoMode ? null : { url: SUPABASE_URL, key: SUPABASE_KEY };

export async function createClient(): Promise<SupabaseClient> {
  const cookieStore = await cookies();
  if (demoMode) {
    const role = cookieStore.get("demo_role")?.value === "admin" ? "admin" : "owner";
    return demoClient(role) as unknown as SupabaseClient;
  }
  return createServerClient(
    SUPABASE_URL,
    SUPABASE_KEY,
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
