"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/session";
import { monthPlan } from "@/lib/catalog";
import { parisDate, parisToday } from "@/lib/dates";
import type { Business, TaskPatch } from "@/lib/types";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

// Everything a server action receives can be forged, so only known fields with valid values go through.
function clean(p: TaskPatch): TaskPatch {
  const out: TaskPatch = {};
  if (p.status && ["todo", "doing", "waiting", "review", "done"].includes(p.status)) out.status = p.status;
  if (p.due_on !== undefined) out.due_on = p.due_on && DATE.test(p.due_on) ? p.due_on : null;
  if (p.delay_reason && ["photos", "access", "time"].includes(p.delay_reason)) out.delay_reason = p.delay_reason;
  if (p.title !== undefined) out.title = p.title?.trim().slice(0, 200) || null;
  if (p.client_note !== undefined) out.client_note = p.client_note?.trim().slice(0, 500) || null;
  if (typeof p.visible === "boolean") out.visible = p.visible;
  if (typeof p.hours === "number" && p.hours >= 0 && p.hours <= 200) out.hours = p.hours;
  return out;
}

export async function updateTask(id: string, patch: TaskPatch) {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("tasks").update(clean(patch)).eq("id", String(id));
  if (error) throw new Error(error.message);
  refresh();
}

export async function deleteTask(id: string) {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("tasks").delete().eq("id", String(id));
  if (error) throw new Error(error.message);
  refresh();
}

export async function addTask(f: FormData) {
  const { supabase } = await requireAdmin();
  const title = str(f, "title").slice(0, 200);
  if (!title) return;
  const due = str(f, "due_on");
  const biz = str(f, "business_id") || null;
  const forClient = biz !== null && str(f, "owner") === "client";
  const { error } = await supabase.from("tasks").insert({
    title,
    business_id: biz,
    due_on: DATE.test(due) ? due : null,
    owner: forClient ? "client" : "aestima",
    hours: forClient ? 0 : Math.min(200, Math.max(0, Number(str(f, "hours")) || 0)),
    needs_approval: biz !== null && !forClient && f.get("needs_approval") === "on",
  });
  if (error) throw new Error(error.message);
  refresh();
}

export async function planThisMonth(f: FormData) {
  const { supabase } = await requireAdmin();
  const id = str(f, "business_id");
  const [{ data: b }, { data: t }] = await Promise.all([
    supabase.from("businesses").select("*").eq("id", id).maybeSingle(),
    supabase.from("tasks").select("plan_key").eq("business_id", id),
  ]);
  const biz = b as Business | null;
  if (!biz) throw new Error("Client not found");
  const have = new Set(((t ?? []) as { plan_key: string | null }[]).flatMap((x) => (x.plan_key ? [x.plan_key] : [])));
  const rows = monthPlan({ id: biz.id, plan: biz.plan, started: parisDate(biz.created_at) }, parisToday(), have);
  if (rows.length) {
    // The unique key also protects against a double tap
    const { error } = await supabase.from("tasks").upsert(rows, { onConflict: "business_id,plan_key", ignoreDuplicates: true });
    if (error) throw new Error(error.message);
  }
  refresh();
}

export async function renewLink(f: FormData) {
  const { supabase } = await requireAdmin();
  const id = str(f, "business_id");
  const token = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("hex");
  const { error } = await supabase.from("client_links").update({ token, active: true, last_opened_at: null }).eq("business_id", id);
  if (error) throw new Error(error.message);
  redirect(`/admin/clients/${id}`);
}
