import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { exchangeCode, isProvider, PROVIDERS } from "@/lib/connect/providers";

// The platform sends the owner back here after they accept
export async function GET(req: NextRequest, ctx: RouteContext<"/api/connect/[provider]/callback">) {
  const { provider } = await ctx.params;
  const back = new URL("/app/connexions", req.url);
  if (!isProvider(provider)) return NextResponse.redirect(back);

  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const saved = req.cookies.get(`oauth_${provider}`)?.value;
  if (!code || !state || state !== saved) {
    back.searchParams.set("error", "cancelled");
    return NextResponse.redirect(back);
  }
  const businessId = state.split(".")[0];

  // The signed-in user must belong to that business
  const supabase = await createClient();
  const { data: member } = await supabase.from("businesses").select("id").eq("id", businessId).maybeSingle();
  if (!member) {
    back.searchParams.set("error", "forbidden");
    return NextResponse.redirect(back);
  }

  try {
    const t = await exchangeCode(provider, code, req.nextUrl.origin);
    const admin = createAdminClient();
    const { error: e1 } = await admin.from("connections").upsert({
      business_id: businessId,
      provider,
      account_name: t.accountName ?? null,
      status: "connected",
      connected_at: new Date().toISOString(),
    });
    if (e1) throw e1;
    const { error: e2 } = await admin.from("connection_tokens").upsert({
      business_id: businessId,
      provider,
      access_token: t.accessToken,
      refresh_token: t.refreshToken ?? null,
      expires_at: t.expiresIn ? new Date(Date.now() + t.expiresIn * 1000).toISOString() : null,
      external_id: t.externalId ?? null,
      scopes: PROVIDERS[provider].scopes.join(" "),
      updated_at: new Date().toISOString(),
    });
    if (e2) throw e2;
    back.searchParams.set("ok", provider);
  } catch (e) {
    console.error(e);
    back.searchParams.set("error", "failed");
  }
  const res = NextResponse.redirect(back);
  res.cookies.delete(`oauth_${provider}`);
  return res;
}
