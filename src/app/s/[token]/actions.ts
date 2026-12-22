"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";

// Signed-out visitors: the database functions check the link's token each time.
async function call(fn: string, args: Record<string, unknown>) {
  const supabase = await createClient();
  const { error } = await supabase.rpc(fn, args);
  if (error) throw new Error(error.message);
  refresh();
}

export async function taskAction(token: string, id: string, action: "approve" | "check" | "uncheck") {
  await call("space_task", { p_token: token, p_task: id, p_action: action });
}

export async function requestTask(token: string, text: string) {
  await call("space_request", { p_token: token, p_text: text });
}

export async function contentAction(token: string, id: string, decision: "approved" | "changes", feedback?: string) {
  await call("space_content", { p_token: token, p_item: id, p_decision: decision, p_feedback: feedback ?? null });
}
