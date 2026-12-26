import Link from "next/link";
import { connection } from "next/server";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { Access, type Invite, type Member } from "@/components/Access";
import { AddTask } from "@/components/AddTask";
import { AdminNav } from "@/components/AdminNav";
import { Header } from "@/components/Header";
import { Live } from "@/components/Live";
import { TaskRow } from "@/components/TaskRow";
import { salonPhotos } from "@/lib/photos";
import { formText, QUESTIONS, type SalonForm } from "@/lib/salon-form";
import { liveConfig } from "@/lib/supabase/server";
import { requireUser } from "@/lib/session";
import { getI18n } from "@/lib/i18n";
import { monthLabel, parisDate, parisToday, shortDate } from "@/lib/dates";
import { taskText } from "@/lib/task-text";
import type { Business, Task } from "@/lib/types";
import { planThisMonth } from "../../task-actions";

export default async function Client({ params }: PageProps<"/admin/clients/[id]">) {
  await connection();
  const { supabase, isAdmin } = await requireUser();
  if (!isAdmin) redirect("/app");
  const { id } = await params;
  const { lang, t } = await getI18n();
  const x = taskText[lang];

  const [{ data: b }, { data: k }, { data: l }, { data: m }, { data: v }, { data: f }, photos] = await Promise.all([
    supabase.from("businesses").select("*").eq("id", id).maybeSingle(),
    supabase.from("tasks").select("*").eq("business_id", id).order("due_on").order("created_at"),
    supabase.from("client_links").select("last_opened_at").eq("business_id", id).maybeSingle(),
    supabase.rpc("client_access", { p_business: id }),
    supabase.from("invites").select("id,email,expires_at,used_at").eq("business_id", id).order("created_at"),
    supabase.rpc("space_form_get", { p_business: id }),
    salonPhotos(supabase, id),
  ]);
  const biz = b as Business | null;
  if (!biz) notFound();
  const form = f as SalonForm | null; // null until migration 0008 is applied
  const w = formText[lang];
  const answered = form ? QUESTIONS.filter((q) => form.answers[q.key]) : [];
  const opened = (l as { last_opened_at: string | null } | null)?.last_opened_at;
  const day = (iso: string) => shortDate(parisDate(iso), x.locale);
  const now = new Date().toISOString();
  const invites: Invite[] = ((v ?? []) as { id: string; email: string; expires_at: string; used_at: string | null }[])
    .filter((i) => !i.used_at).map((i) => ({ id: i.id, email: i.email, until: i.expires_at > now ? day(i.expires_at) : null }));
  const tasks = (k ?? []) as Task[];
  const open = tasks.filter((i) => i.status !== "done");
  const done = tasks.filter((i) => i.status === "done" && i.done_at).sort((a, c) => c.done_at!.localeCompare(a.done_at!));
  const months = Map.groupBy(done, (i) => parisDate(i.done_at!).slice(0, 7));

  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
  const today = parisToday();
  const row = (i: Task) => <TaskRow key={i.id} task={i} lang={lang} today={today} />;

  return (
    <main className="wrap wide">
      <Live config={liveConfig} />
      <Header sub="Tycoon" lang={lang} path={`/admin/clients/${id}`} signOutLabel={t.signOut} />
      <div className="stack" style={{ gap: 18 }}>
        <div>
          <Link href="/admin/clients" className="small lk">‹ {x.backClients}</Link>
          <h1>{biz.name}</h1>
          <p className="muted small">{[t.btype[biz.type], t.plans[biz.plan], biz.city, biz.instagram].filter(Boolean).join(" · ")}</p>
        </div>
        <div className="cols">
          <div className="stack" style={{ gap: 18 }}>
            <section className="card">
              <h2>{x.current}</h2>
              {open.length ? open.map(row) : <p className="muted">{x.nothing}</p>}
            </section>
            <section className="card">
              <h2>{x.history}</h2>
              {done.length ? [...months].map(([m, items], i) => (
                <details key={m} open={i === 0}><summary className="hm">{monthLabel(m, x.locale)} · {items.length}</summary>{items.map(row)}</details>
              )) : <p className="muted">{x.noHistory}</p>}
            </section>
          </div>
          <div className="stack" style={{ gap: 18 }}>
            <Access lang={lang} name={biz.name} businessId={biz.id} origin={origin} members={(m ?? []) as Member[]} invites={invites} opened={opened ? day(opened) : null} />
            {form ? (
              <details className="card" open={form.sent}>
                <summary><h2>{w.adminForm}</h2></summary>
                {form.sent ? null : <p className="small muted">{answered.length ? w.adminDraft : w.adminWaiting}</p>}
                <dl className="ans">{answered.map((q) => <div key={q.key}><dt>{q.label[lang]}</dt><dd>{form.answers[q.key]}</dd></div>)}</dl>
              </details>
            ) : null}
            {photos.total ? (
              <details className="card">
                <summary><h2>{w.adminPhotos} <span className="cnt">{photos.total}</span></h2></summary>
                <div className="sp-pics">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {photos.items.map((p) => <a key={p.path} href={p.url} target="_blank" rel="noreferrer"><img src={p.url} alt="" loading="lazy" /></a>)}
                </div>
              </details>
            ) : null}
            <form action={planThisMonth} className="card stack">
              <input type="hidden" name="business_id" value={biz.id} />
              <button className="btn">{x.planMonth}</button>
              <p className="small muted">{x.planHint}</p>
            </form>
            <AddTask lang={lang} today={today} clients={[]} fixed={biz.id} />
          </div>
        </div>
      </div>
      <AdminNav active="clients" lang={lang} />
    </main>
  );
}
