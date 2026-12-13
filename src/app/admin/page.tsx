import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Header } from "@/components/Header";
import { SetupNotice } from "@/components/SetupNotice";
import { supabaseReady } from "@/lib/supabase/server";
import { requireUser } from "@/lib/session";
import { getI18n } from "@/lib/i18n";
import { shortDate } from "@/lib/dates";
import type { Business, ContentItem } from "@/lib/types";
import { addContent, addPayment, createBusiness, inviteOwner } from "./actions";

type Pay = { business_id: string; amount_eur: number; method: string; paid_on: string; covers_until: string | null };

export default async function Cockpit({ searchParams }: PageProps<"/admin">) {
  await connection();
  if (!supabaseReady) return <SetupNotice />;
  const { supabase, isAdmin } = await requireUser();
  if (!isAdmin) redirect("/app");
  const { lang, t } = await getI18n();
  const { saved } = await searchParams;

  const today = new Date().toISOString().slice(0, 10);
  const [{ data: b }, { data: c }, { data: p }] = await Promise.all([
    supabase.from("businesses").select("*").order("created_at"),
    supabase.from("content_items").select("business_id,status,publish_on").gte("publish_on", today),
    supabase.from("payments").select("business_id,amount_eur,method,paid_on,covers_until").order("paid_on", { ascending: false }),
  ]);
  const businesses = (b ?? []) as Business[];
  const content = (c ?? []) as Pick<ContentItem, "business_id" | "status" | "publish_on">[];
  const payments = (p ?? []) as Pay[];
  const n = (id: string, s?: ContentItem["status"]) => content.filter((x) => x.business_id === id && (!s || x.status === s)).length;
  const paid = (id: string) => {
    const last = payments.find((x) => x.business_id === id);
    if (!last) return <span className="pill changes">{t.noPayment}</span>;
    const until = last.covers_until ?? last.paid_on;
    const late = until < today;
    return <span className={`pill ${late ? "changes" : "approved"}`}>{late ? t.overdueSince : t.paidUntil} {shortDate(until, t.locale)}</span>;
  };
  const totals = {
    clients: businesses.length,
    toApprove: content.filter((x) => x.status === "pending").length,
    changes: content.filter((x) => x.status === "changes").length,
    late: businesses.filter((x) => {
      const last = payments.find((y) => y.business_id === x.id);
      return !last || (last.covers_until ?? last.paid_on) < today;
    }).length,
  };
  const options = businesses.map((x) => <option key={x.id} value={x.id}>{x.name}</option>);

  return (
    <main className="wrap wide">
      <Header sub={t.cockpit} lang={lang} path="/admin" signOutLabel={t.signOut} />
      <section className="stack" style={{ gap: 18 }}>
        <h1>{t.clients}</h1>
        {saved ? <p className="notice" role="status">{t.saved}</p> : null}

        <div className="kpis card">
          <div><div className="stat">{totals.clients}</div><div className="muted small">{t.clientsKpi}</div></div>
          <div><div className="stat">{totals.toApprove}</div><div className="muted small">{t.thToApprove}</div></div>
          <div className={totals.changes ? "hl" : ""}><div className="stat">{totals.changes}</div><div className="muted small">{t.thChanges}</div></div>
          <div className={totals.late ? "hl" : ""}><div className="stat">{totals.late}</div><div className="muted small">{t.toCollect}</div></div>
        </div>

        <div className="card" style={{ overflowX: "auto" }}>
          <table>
            <thead>
              <tr><th>{t.thClient}</th><th>{t.thType}</th><th>{t.thPack}</th><th>{t.thUpcoming}</th><th>{t.thToApprove}</th><th>{t.thChanges}</th><th>{t.thPayment}</th></tr>
            </thead>
            <tbody>
              {businesses.map((x) => (
                <tr key={x.id}>
                  <td><strong>{x.name}</strong><div className="muted small">{[x.city, x.instagram].filter(Boolean).join(" · ")}</div></td>
                  <td>{t.btype[x.type]}</td>
                  <td>{t.plans[x.plan]}</td>
                  <td>{n(x.id)}</td>
                  <td>{n(x.id, "pending")}</td>
                  <td>{n(x.id, "changes") > 0 ? <span className="pill changes">{n(x.id, "changes")}</span> : 0}</td>
                  <td>{paid(x.id)}</td>
                </tr>
              ))}
              {businesses.length === 0 ? <tr><td colSpan={7} className="muted">{t.noClients}</td></tr> : null}
            </tbody>
          </table>
        </div>

        <div className="forms">
          <form action={createBusiness} className="card stack">
            <h2>{t.newClient}</h2>
            <label>{t.name}<input name="name" required /></label>
            <label>{t.type}
              <select name="type">{(["beauty", "barber", "studio"] as const).map((k) => <option key={k} value={k}>{t.btype[k]}</option>)}</select>
            </label>
            <label>{t.pack}
              <select name="plan" defaultValue="founding">{(["founding", "starter", "essentiel", "full"] as const).map((k) => <option key={k} value={k}>{t.plans[k]}</option>)}</select>
            </label>
            <label>{t.city}<input name="city" /></label>
            <label>Instagram<input name="instagram" placeholder="@" /></label>
            <label>{t.bookingLink}<input name="booking_url" type="url" placeholder="https://www.planity.com/…" /></label>
            <button className="btn">{t.create}</button>
          </form>

          <div className="stack">
            <form action={inviteOwner} className="card stack">
              <h2>{t.inviteOwner}</h2>
              <label>{t.client}<select name="business_id" required>{options}</select></label>
              <label>{t.name}<input name="full_name" /></label>
              <label>{t.email}<input name="email" type="email" required /></label>
              <button className="btn">{t.sendInvite}</button>
            </form>

            <form action={addPayment} className="card stack">
              <h2>{t.paymentReceived}</h2>
              <label>{t.client}<select name="business_id" required>{options}</select></label>
              <div className="two">
                <label>{t.amount}<input name="amount_eur" type="number" min="1" max="1000" step="0.01" defaultValue="267" required /></label>
                <label>{t.method}
                  <select name="method">{(["cash", "transfer", "card"] as const).map((k) => <option key={k} value={k}>{t.methods[k]}</option>)}</select>
                </label>
              </div>
              <div className="two">
                <label>{t.receivedOn}<input name="paid_on" type="date" defaultValue={today} /></label>
                <label>{t.coversUntil}<input name="covers_until" type="date" /></label>
              </div>
              <label>{t.invoiceNo}<input name="invoice_ref" placeholder="AE-2026-001" /></label>
              <p className="muted small">{t.cashRule}</p>
              <button className="btn">{t.save}</button>
            </form>
          </div>

          <form action={addContent} className="card stack">
            <h2>{t.addContent}</h2>
            <label>{t.client}<select name="business_id" required>{options}</select></label>
            <div className="two">
              <label>{t.date}<input name="publish_on" type="date" required /></label>
              <label>{t.time}<input name="publish_at" type="time" defaultValue="18:00" /></label>
            </div>
            <label>{t.format}
              <select name="kind">{(["post", "reel", "story"] as const).map((k) => <option key={k} value={k}>{t.kind[k]}</option>)}</select>
            </label>
            <label>{t.title}<input name="title" required /></label>
            <label>{t.caption}<textarea name="caption" rows={3} /></label>
            <label>{t.mediaLink}<input name="media_url" type="url" /></label>
            <button className="btn">{t.addToPlan}</button>
          </form>
        </div>
      </section>
    </main>
  );
}
