"use server";

import { redirect } from "next/navigation";
import { createClient, demoMode } from "@/lib/supabase/server";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/config";

export type JoinState = { error?: "link" | "password" | "failed" };

export async function choosePassword(token: string, _: JoinState, f: FormData): Promise<JoinState> {
  if (demoMode) redirect("/s/demo-0001-lumiere");
  const password = String(f.get("password") ?? "");
  const res = await fetch(`${SUPABASE_URL}/functions/v1/accept-invite`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ token, password }),
    cache: "no-store",
  }).catch(() => null);
  const body = (await res?.json().catch(() => null)) as { email?: string; error?: string } | null;
  if (!res?.ok || !body?.email) return { error: body?.error === "link" || body?.error === "password" ? body.error : "failed" };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: body.email, password });
  redirect(error ? "/login" : "/app");
}
