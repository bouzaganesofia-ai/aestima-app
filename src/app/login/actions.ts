"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient, demoMode } from "@/lib/supabase/server";

export async function signIn(formData: FormData) {
  if (demoMode) {
    const admin = String(formData.get("email") ?? "").startsWith("admin");
    (await cookies()).set("demo_role", admin ? "admin" : "owner");
    redirect(admin ? "/admin" : "/app");
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });
  if (error) redirect("/login?error=1");
  redirect("/app");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
