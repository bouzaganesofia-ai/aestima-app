// The Aestima database (Supabase, Paris). Both values are public by design: row level security
// protects the data. They are written here because Vercel's Supabase integration can fill
// NEXT_PUBLIC_SUPABASE_* with another project. Set APP_SUPABASE_* to use another database (local tests).
export const SUPABASE_URL = process.env.APP_SUPABASE_URL || "https://aewbxlrvjquesaibnygb.supabase.co";
export const SUPABASE_KEY = process.env.APP_SUPABASE_KEY || "sb_publishable_xbrOs_vG1-VB0dJfU3hm_Q_TTWIlMBO";

// Sample data until LIVE_MODE=1 is set
const flag = (v?: string) => ["1", "true", "yes"].includes(String(v ?? "").trim().toLowerCase());
export const demoMode = flag(process.env.DEMO_MODE) || !flag(process.env.LIVE_MODE);
