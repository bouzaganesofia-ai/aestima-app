import { redirect } from "next/navigation";
import { Brand } from "@/components/Brand";
import { SetupNotice } from "@/components/SetupNotice";
import { connection } from "next/server";
import { supabaseReady } from "@/lib/supabase/server";
import { requireUser } from "@/lib/session";
import { VOCAB, type Business, type ContentItem } from "@/lib/types";
import { signOut } from "../login/actions";
import { addContent, addPayment, createBusiness, inviteOwner } from "./actions";

export default async function Cockpit() {
  await connection();
  if (!supabaseReady) return <SetupNotice />;
  const { supabase, isAdmin } = await requireUser();
  if (!isAdmin) redirect("/app");

  const today = new Date().toISOString().slice(0, 10);
  const [{ data: b }, { data: c }, { data: p }] = await Promise.all([
    supabase.from("businesses").select("*").order("created_at"),
    supabase.from("content_items").select("business_id,status,publish_on").gte("publish_on", today),
    supabase.from("payments").select("business_id,amount_eur,method,paid_on,covers_until").order("paid_on", { ascending: false }),
  ]);
  const payments = (p ?? []) as { business_id: string; amount_eur: number; method: string; paid_on: string; covers_until: string | null }[];
  const paidUntil = (id: string) => {
    const last = payments.find((x) => x.business_id === id);
    if (!last) return <span className="pill changes">Aucun paiement</span>;
    const until = last.covers_until ?? last.paid_on;
    const late = until < today;
    return (
      <span className={`pill ${late ? "changes" : "approved"}`}>
        {late ? "Échu depuis le" : "Payé jusqu’au"} {new Date(until + "T12:00:00Z").toLocaleDateString("fr-FR", { timeZone: "UTC" })}
      </span>
    );
  };
  const businesses = (b ?? []) as Business[];
  const content = (c ?? []) as Pick<ContentItem, "business_id" | "status" | "publish_on">[];
  const n = (id: string, s?: ContentItem["status"]) =>
    content.filter((x) => x.business_id === id && (!s || x.status === s)).length;

  return (
    <main className="wrap wide">
      <header className="top">
        <Brand sub="Cockpit" />
        <form action={signOut}><button className="btn ghost sm">Sortir</button></form>
      </header>

      <section className="stack" style={{ gap: 18 }}>
        <h1>Vos clients</h1>
        <div className="card" style={{ overflowX: "auto" }}>
          <table>
            <thead>
              <tr><th>Client</th><th>Type</th><th>Pack</th><th>À venir</th><th>À valider</th><th>Modifs demandées</th><th>Paiement</th></tr>
            </thead>
            <tbody>
              {businesses.map((x) => (
                <tr key={x.id}>
                  <td><strong>{x.name}</strong><div className="muted small">{x.city}</div></td>
                  <td>{VOCAB[x.type].label}</td>
                  <td>{{ founding: "Fondateur 89 €", starter: "Starter", essentiel: "Essentiel", full: "Full" }[x.plan]}</td>
                  <td>{n(x.id)}</td>
                  <td>{n(x.id, "pending")}</td>
                  <td>{n(x.id, "changes") > 0 ? <span className="pill changes">{n(x.id, "changes")}</span> : 0}</td>
                  <td>{paidUntil(x.id)}</td>
                </tr>
              ))}
              {businesses.length === 0 ? <tr><td colSpan={7} className="muted">Aucun client pour l’instant.</td></tr> : null}
            </tbody>
          </table>
        </div>

        <div className="grid2" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", alignItems: "start" }}>
          <form action={createBusiness} className="card stack">
            <h2>Nouveau client</h2>
            <label>Nom<input name="name" required /></label>
            <label>Type
              <select name="type"><option value="beauty">Institut de beauté</option><option value="barber">Barbier</option><option value="studio">Studio pilates / yoga</option></select>
            </label>
            <label>Pack
              <select name="plan" defaultValue="essentiel"><option value="founding">Fondateur (89 €)</option><option value="starter">Starter</option><option value="essentiel">Essentiel</option><option value="full">Full</option></select>
            </label>
            <label>Ville<input name="city" /></label>
            <label>Instagram<input name="instagram" placeholder="@" /></label>
            <label>Lien de réservation<input name="booking_url" type="url" placeholder="https://www.planity.com/…" /></label>
            <button className="btn">Créer</button>
          </form>

          <form action={inviteOwner} className="card stack">
            <h2>Inviter la gérante</h2>
            <label>Client
              <select name="business_id" required>{businesses.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
            </label>
            <label>Nom<input name="full_name" /></label>
            <label>E-mail<input name="email" type="email" required /></label>
            <button className="btn">Envoyer l’invitation</button>
          </form>

          <form action={addContent} className="card stack">
            <h2>Ajouter un contenu</h2>
            <label>Client
              <select name="business_id" required>{businesses.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
            </label>
            <div className="row">
              <label style={{ flex: 1 }}>Date<input name="publish_on" type="date" required /></label>
              <label style={{ flex: 1 }}>Heure<input name="publish_at" type="time" defaultValue="18:00" /></label>
            </div>
            <label>Format
              <select name="kind"><option value="post">Post</option><option value="reel">Reel</option><option value="story">Story</option></select>
            </label>
            <label>Titre<input name="title" required /></label>
            <label>Légende<textarea name="caption" rows={3} /></label>
            <label>Lien du visuel / vidéo<input name="media_url" type="url" /></label>
            <button className="btn">Ajouter au plan</button>
          </form>

          <form action={addPayment} className="card stack">
            <h2>Paiement reçu</h2>
            <label>Client
              <select name="business_id" required>{businesses.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
            </label>
            <div className="row">
              <label style={{ flex: 1 }}>Montant (€)<input name="amount_eur" type="number" min="1" step="0.01" defaultValue="267" required /></label>
              <label style={{ flex: 1 }}>Mode
                <select name="method"><option value="cash">Espèces</option><option value="transfer">Virement</option><option value="card">Carte</option></select>
              </label>
            </div>
            <div className="row">
              <label style={{ flex: 1 }}>Reçu le<input name="paid_on" type="date" defaultValue={today} /></label>
              <label style={{ flex: 1 }}>Couvre jusqu’au<input name="covers_until" type="date" /></label>
            </div>
            <label>N° de facture<input name="invoice_ref" placeholder="AE-2026-001" /></label>
            <p className="muted small">Espèces entre pros : 1 000 € maximum par paiement. Toujours une facture.</p>
            <button className="btn">Enregistrer</button>
          </form>
        </div>
      </section>
    </main>
  );
}
