"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/session";
import { demoMode } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

async function requireAdmin() {
  const ctx = await requireUser();
  if (!ctx.isAdmin) throw new Error("Aestima team only");
  return ctx;
}

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

function done(): never {
  revalidatePath("/admin");
  revalidatePath("/app");
  redirect("/admin?saved=1");
}

export async function createBusiness(f: FormData) {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("businesses").insert({
    name: str(f, "name"),
    type: str(f, "type") || "beauty",
    plan: str(f, "plan") || "essentiel",
    city: str(f, "city") || null,
    instagram: str(f, "instagram") || null,
    booking_url: str(f, "booking_url") || null,
  });
  if (error) throw new Error(error.message);
  done();
}

export async function inviteOwner(f: FormData) {
  const { supabase } = await requireAdmin();
  if (demoMode) done();
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.inviteUserByEmail(str(f, "email"), {
    data: { full_name: str(f, "full_name") },
  });
  if (error) throw new Error(error.message);
  const { error: e2 } = await supabase
    .from("members")
    .insert({ business_id: str(f, "business_id"), user_id: data.user.id, role: "owner" });
  if (e2) throw new Error(e2.message);
  done();
}

export async function addContent(f: FormData) {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("content_items").insert({
    business_id: str(f, "business_id"),
    publish_on: str(f, "publish_on"),
    publish_at: str(f, "publish_at") || "18:00",
    kind: str(f, "kind") || "post",
    title: str(f, "title"),
    caption: str(f, "caption") || null,
    media_url: str(f, "media_url") || null,
    status: "pending",
  });
  if (error) throw new Error(error.message);
  done();
}

export async function addPayment(f: FormData) {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("payments").insert({
    business_id: str(f, "business_id"),
    amount_eur: Number(str(f, "amount_eur")),
    method: str(f, "method") || "cash",
    paid_on: str(f, "paid_on") || undefined,
    covers_until: str(f, "covers_until") || null,
    invoice_ref: str(f, "invoice_ref") || null,
  });
  if (error) throw new Error(error.message);
  done();
}
