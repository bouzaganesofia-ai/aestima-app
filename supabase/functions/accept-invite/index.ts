// A salon opens its invitation and chooses its password.
// This runs inside Supabase, so the secret key never leaves it. There is no session yet:
// the one-time token of the invitation is the proof, checked by claim_invite.

const URL_ = Deno.env.get("SUPABASE_URL")!;
// The older service_role key stops working at the end of 2026, so only the new secret key is used.
const KEY = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")!).default;

async function api(path: string, method: string, body: unknown) {
  const res = await fetch(URL_ + path, {
    method,
    headers: { apikey: KEY, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${path} ${res.status} ${text}`);
  return text ? JSON.parse(text) : null;
}
const rpc = (fn: string, args: unknown) => api(`/rest/v1/rpc/${fn}`, "POST", args);
const answer = (status: number, body: unknown) => Response.json(body, { status });

Deno.serve(async (req) => {
  if (req.method !== "POST") return answer(405, { error: "method" });
  const { token, password } = await req.json().catch(() => ({}));
  if (typeof token !== "string" || !/^[0-9a-f]{64}$/.test(token)) return answer(400, { error: "link" });
  // 72 bytes is the most the password check reads
  if (typeof password !== "string" || password.length < 8 || new TextEncoder().encode(password).length > 72) {
    return answer(400, { error: "password" });
  }

  let claimed = false;
  try {
    const invite = await rpc("claim_invite", { p_token: token });
    if (!invite) return answer(410, { error: "link" });
    claimed = true;
    const account = { email: invite.email, password, email_confirm: true };
    const user = invite.user_id
      ? await api(`/auth/v1/admin/users/${invite.user_id}`, "PUT", account)
      : await api("/auth/v1/admin/users", "POST", account);
    await rpc("finish_invite", { p_token: token, p_user: user.id });
    return answer(200, { email: invite.email });
  } catch (e) {
    console.error(e);
    if (claimed) await rpc("release_invite", { p_token: token }).catch(console.error);
    return answer(String(e).includes("weak_password") ? 400 : 500, { error: String(e).includes("weak_password") ? "password" : "failed" });
  }
});
