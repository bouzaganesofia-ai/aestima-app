"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function decide(formData: FormData) {
  const supabase = await createClient();
  const decision = formData.get("decision") === "approved" ? "approved" : "changes";
  const feedback = String(formData.get("feedback") ?? "").trim() || null;
  const { error } = await supabase.rpc("decide_content", {
    item: String(formData.get("id")),
    decision,
    feedback,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/app");
}

export async function approveAll(formData: FormData) {
  const supabase = await createClient();
  const ids = String(formData.get("ids") ?? "").split(",").filter(Boolean);
  const results = await Promise.all(
    ids.map((id) => supabase.rpc("decide_content", { item: id, decision: "approved", feedback: null })),
  );
  revalidatePath("/app");
  const failed = results.filter((r) => r.error);
  if (failed.length) throw new Error(`${failed.length} item(s) could not be approved`);
}
