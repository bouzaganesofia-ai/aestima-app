import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function requireUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, is_admin")
    .eq("id", data.user.id)
    .single();
  return { supabase, user: data.user, isAdmin: Boolean(profile?.is_admin), name: profile?.full_name ?? null };
}
