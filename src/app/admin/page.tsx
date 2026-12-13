import { redirect } from "next/navigation";
import { Brand } from "@/components/Brand";
import { SetupNotice } from "@/components/SetupNotice";
import { connection } from "next/server";
import { supabaseReady } from "@/lib/supabase/server";
import { requireUser } from "@/lib/session";
import { VOCAB, type Business, type ContentItem } from "@/lib/types";
import { signOut } from "../login/actions";
import { addContent, createBusiness, inviteOwner } from "./actions";

export default async function Cockpit() {
  await connection();
  if (!supabaseReady) return <SetupNotice />;
  const { supabase, isAdmin } = await requireUser();
  if (!isAdmin) redirect("/app");

  const today = new Date().toISOString().slice(0, 10);
  const [{ data: b }, { data: c }] = await Promise.all([
    supabase.from("businesses").select("*").order("created_at"),
    supabase.from("content_items").select("business_id,status,publish_on").gte("publish_on", today),
  ]);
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
              <tr><th>Client</th><th>Type</th><th>Pack</th><th>À venir</th><th>À valider</th><th>Modifs demandées</th></tr>
            </thead>
            <tbody>
              {businesses.map((x) => (
                <tr key={x.id}>
                  <td><strong>{x.name}</strong><div className="muted small">{x.city}</div></td>
                  <td>{VOCAB[x.type].label}</td>
                  <td>{x.plan}</td>
                  <td>{n(x.id)}</td>
                  <td>{n(x.id, "pending")}</td>
                  <td>{n(x.id, "changes") > 0 ? <span className="pill changes">{n(x.id, "changes")}</span> : 0}</td>
                </tr>
              ))}
              {businesses.length === 0 ? <tr><td colSpan={6} className="muted">Aucun client pour l’instant.</td></tr> : null}
            </tbody>
          </table>
        </div>

        <div className="grid2" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))" }}>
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
        </div>
      </section>
    </main>
  );
}
