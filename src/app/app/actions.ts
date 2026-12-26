"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";

// The database functions find the salon of the signed-in person and check that the item belongs to it.
async function call(fn: string, args: Record<string, unknown>) {
  const supabase = await createClient();
  const { error } = await supabase.rpc(fn, args);
  if (error) throw new Error(error.message);
  refresh();
}

export async function taskAction(id: string, action: "approve" | "check" | "uncheck") {
  await call("space_task", { p_task: id, p_action: action });
}

export async function saveForm(answers: Record<string, string>, send: boolean) {
  await call("space_form", { p_answers: answers, p_send: send });
}

export async function requestTask(text: string) {
  await call("space_request", { p_text: text });
}

export async function contentAction(id: string, decision: "approved" | "changes", feedback?: string) {
  await call("space_content", { p_item: id, p_decision: decision, p_feedback: feedback ?? null });
}
