"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function disconnect(f: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("disconnect", { bid: String(f.get("bid")), p: String(f.get("provider")) });
  if (error) throw new Error(error.message);
  revalidatePath("/app/connexions");
}
