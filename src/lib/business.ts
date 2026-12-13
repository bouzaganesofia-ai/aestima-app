import type { SupabaseClient } from "@supabase/supabase-js";
import type { Business } from "./types";

// The business the signed-in owner belongs to (first one for now)
export async function currentBusiness(supabase: SupabaseClient): Promise<Business | null> {
  const { data } = await supabase.from("businesses").select("*").order("name").limit(1);
  return (data?.[0] as Business) ?? null;
}

// Private address the salon forwards its Planity emails to
export function planityAddress(b: Pick<Business, "id">) {
  const domain = process.env.INBOUND_EMAIL_DOMAIN || "aestima-agency.fr";
  return `planity+${b.id.slice(0, 8)}@${domain}`;
}
