import type { SupabaseClient } from "@supabase/supabase-js";

export const BUCKET = "salon-photos";
export type Photo = { path: string; url: string };
export type Photos = { total: number; items: Photo[] };

const SHOWN = 60;

// The latest photos of a salon, with addresses that work for one hour
export async function salonPhotos(supabase: SupabaseClient, businessId: string): Promise<Photos> {
  const bucket = supabase.storage.from(BUCKET);
  const { data: files } = await bucket.list(businessId, { limit: 300, sortBy: { column: "created_at", order: "desc" } });
  if (!files?.length) return { total: 0, items: [] };
  const { data } = await bucket.createSignedUrls(files.slice(0, SHOWN).map((f) => `${businessId}/${f.name}`), 3600);
  return { total: files.length, items: (data ?? []).flatMap((s) => (s.path && s.signedUrl ? [{ path: s.path, url: s.signedUrl }] : [])) };
}
