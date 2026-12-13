import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { currentBusiness } from "@/lib/business";
import { authorizeUrl, isProvider, providerConfigured } from "@/lib/connect/providers";

// Starts the "Connect Instagram / TikTok / Google" login
export async function GET(req: NextRequest, ctx: RouteContext<"/api/connect/[provider]">) {
  const { provider } = await ctx.params;
  const back = new URL("/app/connexions", req.url);
  if (!isProvider(provider)) return NextResponse.redirect(back);
  if (!providerConfigured(provider)) {
    back.searchParams.set("error", "not_configured");
    return NextResponse.redirect(back);
  }
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return NextResponse.redirect(new URL("/login", req.url));
  const biz = await currentBusiness(supabase);
  if (!biz) return NextResponse.redirect(back);

  const state = `${biz.id}.${crypto.randomUUID()}`;
  const res = NextResponse.redirect(authorizeUrl(provider, req.nextUrl.origin, state));
  res.cookies.set(`oauth_${provider}`, state, { httpOnly: true, secure: true, sameSite: "lax", maxAge: 600, path: "/" });
  return res;
}
