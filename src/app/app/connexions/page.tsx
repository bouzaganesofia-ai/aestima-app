import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Header } from "@/components/Header";
import { OwnerNav } from "@/components/OwnerNav";
import { SetupNotice } from "@/components/SetupNotice";
import { demoMode, supabaseReady } from "@/lib/supabase/server";
import { requireUser } from "@/lib/session";
import { getI18n } from "@/lib/i18n";
import { currentBusiness, planityAddress } from "@/lib/business";
import { disconnect } from "./actions";

type Conn = { provider: string; account_name: string | null; status: string; last_sync_at: string | null };

export default async function Connexions({ searchParams }: PageProps<"/app/connexions">) {
  await connection();
  if (demoMode) redirect("/app"); // the demo has no connections screen
  if (!supabaseReady) return <SetupNotice />;
  const { supabase } = await requireUser();
  const { lang, t } = await getI18n();
  const biz = await currentBusiness(supabase);
  const { ok, error } = await searchParams;
  const path = "/app/connexions";
  const nav = <OwnerNav active="connexions" labels={{ content: t.navContent, connections: t.navConnections }} />;
  if (!biz) {
    return (
      <main className="wrap">
        <Header lang={lang} path={path} signOutLabel={t.signOut} />
        <p className="card muted">{t.preparing}</p>
        {nav}
      </main>
    );
  }

  const { data } = await supabase.from("connections").select("provider,account_name,status,last_sync_at").eq("business_id", biz.id);
  const conns = (data ?? []) as Conn[];
  const get = (p: string) => conns.find((c) => c.provider === p);
  const planity = get("planity");
  const cards = [
    { id: "instagram", logo: <IgLogo />, name: "Instagram", what: t.igWhat },
    { id: "tiktok", logo: <TtLogo />, name: "TikTok", what: t.ttWhat },
    { id: "google", logo: <GLogo />, name: "Google", what: t.gWhat },
  ];

  return (
    <main className="wrap">
      <Header sub={biz.name} lang={lang} path={path} signOutLabel={t.signOut} />
      <section className="stack" style={{ gap: 14 }}>
        <div>
          <h1>{t.connTitle}</h1>
          <p className="muted" style={{ marginTop: 6 }}>{t.connLead}</p>
        </div>
        {ok ? <p className="notice" role="status">{t.connOk}</p> : null}
        {typeof error === "string" && t.connErr[error] ? <p className="notice" role="alert">{t.connErr[error]}</p> : null}

        {cards.map((c) => {
          const cn = get(c.id);
          return (
            <article key={c.id} className="card conn">
              <span className={`logo ${c.id}`} aria-hidden>{c.logo}</span>
              <div>
                <strong>{c.name}</strong>
                <p className="muted small">{cn ? (cn.account_name ?? t.connected) : c.what}</p>
                {cn ? <p className="ok">● {t.connected}{cn.status !== "connected" ? ` · ${t.reconnect}` : ""}</p> : null}
              </div>
              {cn ? (
                <form action={disconnect}>
                  <input type="hidden" name="bid" value={biz.id} />
                  <input type="hidden" name="provider" value={c.id} />
                  <button className="btn ghost sm">{t.disconnect}</button>
                </form>
              ) : (
                <a className="btn pearl sm" href={`/api/connect/${c.id}`}>{t.connect}</a>
              )}
            </article>
          );
        })}

        <article className="card stack">
          <div className="conn">
            <span className="logo planity" aria-hidden>P</span>
            <div>
              <strong>Planity</strong>
              <p className="muted small">{t.plWhat}</p>
              {planity ? <p className="ok">● {t.plActive}</p> : null}
            </div>
            <span />
          </div>
          {!planity ? (
            <details>
              <summary className="btn ghost sm">{t.plHow}</summary>
              <ol className="steps small">
                <li>{t.plSteps[0]}</li>
                <li>{t.plSteps[1]}<code className="addr">{planityAddress(biz)}</code></li>
                <li>{t.plSteps[2]}</li>
              </ol>
            </details>
          ) : null}
        </article>

        <p className="muted small">{t.connPrivacy}</p>
      </section>
      {nav}
    </main>
  );
}

const IgLogo = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" strokeWidth="1.8"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="#fff" stroke="none" /></svg>
);
const TtLogo = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="#fff"><path d="M16.5 3c.3 2.2 1.6 3.6 3.8 3.8v3a7 7 0 0 1-3.8-1.2v6.2a5.6 5.6 0 1 1-5.6-5.6c.3 0 .6 0 .9.1v3.1a2.6 2.6 0 1 0 1.7 2.4V3h3z" /></svg>
);
const GLogo = () => (
  <svg viewBox="0 0 24 24" width="20" height="20"><path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z" /><path fill="#34A853" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z" /><path fill="#FBBC05" d="M6.4 14a6 6 0 0 1 0-3.9V7.5H3.1a10 10 0 0 0 0 9.1L6.4 14z" /><path fill="#EA4335" d="M12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.5L6.4 10C7.2 7.8 9.4 6 12 6z" /></svg>
);
