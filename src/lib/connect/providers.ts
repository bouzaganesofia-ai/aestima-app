import "server-only";

export type ProviderId = "instagram" | "tiktok" | "google";

type Provider = {
  authorizeUrl: string;
  tokenUrl: string;
  scopes: string[];
  clientIdEnv: string;
  clientSecretEnv: string;
  clientIdParam: string; // TikTok calls it client_key
  scopeSeparator: string;
  extraAuthParams?: Record<string, string>;
};

// Official OAuth flows. Each platform must approve the Aestima app before
// real salons can connect; until then only test accounts added in the
// developer consoles can log in.
export const PROVIDERS: Record<ProviderId, Provider> = {
  instagram: {
    // Instagram API with Instagram Login (Business or Creator accounts)
    authorizeUrl: "https://www.instagram.com/oauth/authorize",
    tokenUrl: "https://api.instagram.com/oauth/access_token",
    scopes: ["instagram_business_basic", "instagram_business_manage_insights", "instagram_business_manage_messages"],
    clientIdEnv: "INSTAGRAM_APP_ID",
    clientSecretEnv: "INSTAGRAM_APP_SECRET",
    clientIdParam: "client_id",
    scopeSeparator: ",",
  },
  tiktok: {
    // TikTok Login Kit + Display API
    authorizeUrl: "https://www.tiktok.com/v2/auth/authorize/",
    tokenUrl: "https://open.tiktokapis.com/v2/oauth/token/",
    scopes: ["user.info.basic", "user.info.stats", "video.list"],
    clientIdEnv: "TIKTOK_CLIENT_KEY",
    clientSecretEnv: "TIKTOK_CLIENT_SECRET",
    clientIdParam: "client_key",
    scopeSeparator: ",",
  },
  google: {
    // Google Calendar (bookings) + Business Profile (reviews)
    authorizeUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenUrl: "https://oauth2.googleapis.com/token",
    scopes: [
      "openid",
      "email",
      "https://www.googleapis.com/auth/calendar.readonly",
      "https://www.googleapis.com/auth/business.manage",
    ],
    clientIdEnv: "GOOGLE_CLIENT_ID",
    clientSecretEnv: "GOOGLE_CLIENT_SECRET",
    clientIdParam: "client_id",
    scopeSeparator: " ",
    extraAuthParams: { access_type: "offline", prompt: "consent", include_granted_scopes: "true" },
  },
};

export const isProvider = (p: string): p is ProviderId => p in PROVIDERS;

export function providerConfigured(p: ProviderId) {
  const c = PROVIDERS[p];
  return Boolean(process.env[c.clientIdEnv] && process.env[c.clientSecretEnv]);
}

export function redirectUri(p: ProviderId, origin: string) {
  const base = process.env.NEXT_PUBLIC_SITE_URL || origin;
  return `${base}/api/connect/${p}/callback`;
}

export function authorizeUrl(p: ProviderId, origin: string, state: string) {
  const c = PROVIDERS[p];
  const u = new URL(c.authorizeUrl);
  u.searchParams.set(c.clientIdParam, process.env[c.clientIdEnv]!);
  u.searchParams.set("redirect_uri", redirectUri(p, origin));
  u.searchParams.set("response_type", "code");
  u.searchParams.set("scope", c.scopes.join(c.scopeSeparator));
  u.searchParams.set("state", state);
  for (const [k, v] of Object.entries(c.extraAuthParams ?? {})) u.searchParams.set(k, v);
  return u.toString();
}

export type TokenResult = {
  accessToken: string;
  refreshToken?: string;
  expiresIn?: number;
  externalId?: string;
  accountName?: string;
};

export async function exchangeCode(p: ProviderId, code: string, origin: string): Promise<TokenResult> {
  const c = PROVIDERS[p];
  const body = new URLSearchParams({
    [c.clientIdParam]: process.env[c.clientIdEnv]!,
    client_secret: process.env[c.clientSecretEnv]!,
    grant_type: "authorization_code",
    redirect_uri: redirectUri(p, origin),
    code,
  });
  const res = await fetch(c.tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const j = await res.json();
  if (!res.ok || j.error) throw new Error(`${p} token exchange failed: ${JSON.stringify(j).slice(0, 300)}`);

  if (p === "instagram") {
    // Swap the 1-hour token for a 60-day token, then read the account name
    const long = await fetch(
      `https://graph.instagram.com/access_token?grant_type=ig_exchange_token&client_secret=${encodeURIComponent(
        process.env[c.clientSecretEnv]!,
      )}&access_token=${encodeURIComponent(j.access_token)}`,
    ).then((r) => r.json());
    const token = long.access_token ?? j.access_token;
    const me = await fetch(`https://graph.instagram.com/me?fields=user_id,username&access_token=${encodeURIComponent(token)}`).then((r) => r.json());
    return { accessToken: token, expiresIn: long.expires_in, externalId: String(me.user_id ?? j.user_id ?? ""), accountName: me.username ? `@${me.username}` : undefined };
  }
  if (p === "tiktok") {
    const me = await fetch("https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name", {
      headers: { Authorization: `Bearer ${j.access_token}` },
    }).then((r) => r.json());
    return { accessToken: j.access_token, refreshToken: j.refresh_token, expiresIn: j.expires_in, externalId: j.open_id, accountName: me?.data?.user?.display_name };
  }
  const me = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
    headers: { Authorization: `Bearer ${j.access_token}` },
  }).then((r) => (r.ok ? r.json() : null));
  return { accessToken: j.access_token, refreshToken: j.refresh_token, expiresIn: j.expires_in, accountName: me?.email };
}
