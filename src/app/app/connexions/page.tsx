import { connection } from "next/server";
import { Brand } from "@/components/Brand";
import { OwnerNav } from "@/components/OwnerNav";
import { SetupNotice } from "@/components/SetupNotice";
import { supabaseReady } from "@/lib/supabase/server";
import { requireUser } from "@/lib/session";
import { currentBusiness, planityAddress } from "@/lib/business";
import { disconnect } from "./actions";

type Conn = { provider: string; account_name: string | null; status: string; last_sync_at: string | null };

const CARDS = [
  { id: "instagram", logo: "IG", name: "Instagram", what: "Abonnés, portée, visites du profil, messages. Compte professionnel ou créateur." },
  { id: "tiktok", logo: "TT", name: "TikTok", what: "Abonnés, vues et likes de vos vidéos." },
  { id: "google", logo: "G", name: "Google", what: "Votre agenda Google et vos avis Google (fiche établissement)." },
] as const;

const MSG: Record<string, string> = {
  not_configured: "Cette connexion sera disponible très bientôt.",
  cancelled: "Connexion annulée.",
  forbidden: "Ce compte n’est pas lié à votre établissement.",
  failed: "La connexion a échoué. Réessayez ou écrivez-nous.",
};

export default async function Connexions({ searchParams }: PageProps<"/app/connexions">) {
  await connection();
  if (!supabaseReady) return <SetupNotice />;
  const { supabase } = await requireUser();
  const biz = await currentBusiness(supabase);
  const { ok, error } = await searchParams;
  if (!biz) return <main className="wrap"><p className="muted">Votre espace est en cours de préparation.</p></main>;

  const { data } = await supabase.from("connections").select("provider,account_name,status,last_sync_at").eq("business_id", biz.id);
  const conns = (data ?? []) as Conn[];
  const get = (p: string) => conns.find((c) => c.provider === p);
  const planity = get("planity");

  return (
    <main className="wrap">
      <header className="top"><Brand sub={biz.name} /></header>
      <section className="stack" style={{ gap: 16 }}>
        <div>
          <h1>Vos <i>connexions</i></h1>
          <p className="muted">Connectez vos comptes une seule fois. Vos chiffres arrivent ensuite chaque jour dans votre rapport, sans rien faire.</p>
        </div>
        {ok ? <p className="notice">Compte connecté. Vos premiers chiffres arrivent dans les prochaines heures.</p> : null}
        {typeof error === "string" && MSG[error] ? <p className="notice">{MSG[error]}</p> : null}

        {CARDS.map((c) => {
          const cn = get(c.id);
          return (
            <article key={c.id} className="card conn">
              <span className={`logo ${c.id}`} aria-hidden>{c.logo}</span>
              <div>
                <strong>{c.name}</strong>
                <p className="muted small">{cn ? (cn.account_name ?? "Connecté") : c.what}</p>
                {cn ? <p className="ok">● Connecté{cn.status !== "connected" ? " · à reconnecter" : ""}</p> : null}
              </div>
              {cn ? (
                <form action={disconnect}>
                  <input type="hidden" name="bid" value={biz.id} />
                  <input type="hidden" name="provider" value={c.id} />
                  <button className="btn ghost sm">Déconnecter</button>
                </form>
              ) : (
                <a className="btn pearl sm" href={`/api/connect/${c.id}`}>Connecter</a>
              )}
            </article>
          );
        })}

        <article className="card stack">
          <div className="conn">
            <span className="logo planity" aria-hidden>P</span>
            <div>
              <strong>Planity</strong>
              <p className="muted small">Réservations et annulations, via vos e-mails Planity.</p>
              {planity ? <p className="ok">● Réception active</p> : null}
            </div>
            <span />
          </div>
          {!planity ? (
            <details>
              <summary className="btn ghost sm">Comment l’activer (2 minutes)</summary>
              <ol className="stack small" style={{ marginTop: 12, paddingLeft: 18 }}>
                <li>Ouvrez la boîte mail qui reçoit les e-mails de Planity.</li>
                <li>Créez une règle de transfert automatique pour les e-mails venant de Planity vers cette adresse :</li>
                <code className="addr">{planityAddress(biz)}</code>
                <li>C’est tout : la connexion passe en « Réception active » dès le premier e-mail reçu.</li>
              </ol>
            </details>
          ) : null}
        </article>

        <p className="muted small">Aestima lit uniquement vos statistiques. Nous ne publions jamais sans votre validation et vous pouvez déconnecter un compte à tout moment.</p>
      </section>
      <OwnerNav active="connexions" />
    </main>
  );
}
