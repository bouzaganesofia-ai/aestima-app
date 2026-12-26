import { connection } from "next/server";
import { redirect } from "next/navigation";
import { AddTask } from "@/components/AddTask";
import { AdminNav } from "@/components/AdminNav";
import { Header } from "@/components/Header";
import { Live } from "@/components/Live";
import { TaskRow } from "@/components/TaskRow";
import { TimeStats } from "@/components/TimeStats";
import { liveConfig } from "@/lib/supabase/server";
import { requireUser } from "@/lib/session";
import { getI18n } from "@/lib/i18n";
import { addDays, parisToday } from "@/lib/dates";
import { taskText } from "@/lib/task-text";
import type { Business, Task } from "@/lib/types";

const WEEK_HOURS = 20; // sofia's weekly time for Aestima

// Tycoon: every task of every client, by urgency
export default async function Tycoon({ searchParams }: PageProps<"/admin">) {
  await connection();
  const { supabase, isAdmin } = await requireUser();
  if (!isAdmin) redirect("/app");
  const { lang, t } = await getI18n();
  const x = taskText[lang];
  const { c } = await searchParams;
  const only = typeof c === "string" ? c : "";

  const today = parisToday();
  const end = addDays(today, 6);
  const [{ data: b }, { data: o }, { data: d }, { data: s }] = await Promise.all([
    supabase.from("businesses").select("*").order("name"),
    supabase.from("tasks").select("*").neq("status", "done").order("due_on").order("created_at"),
    supabase.from("tasks").select("*").eq("status", "done").gte("done_at", addDays(today, -7)).order("done_at", { ascending: false }),
    supabase.from("tasks").select("*").gte("spent_min", 1),
  ]);
  const clients = (b ?? []) as Business[];
  const mine = (l: unknown) => ((l ?? []) as Task[]).filter((k) => !only || (only === "own" ? !k.business_id : k.business_id === only));
  const open = mine(o);
  const done = mine(d);
  const nameOf = (id: string | null) => (id ? clients.find((k) => k.id === id)?.name : "Aestima");

  const requests = open.filter((k) => k.requested_by_client && !k.due_on);
  const waiting = open.filter((k) => k.owner === "aestima" && (k.status === "review" || k.status === "waiting"));
  const homework = open.filter((k) => k.owner === "client");
  const work = open.filter((k) => k.owner === "aestima" && (k.status === "todo" || k.status === "doing") && !requests.includes(k));
  const late = work.filter((k) => k.due_on && k.due_on < today);
  const week = work.filter((k) => k.due_on && k.due_on >= today && k.due_on <= end);
  const later = work.filter((k) => !k.due_on || k.due_on > end);
  const load = [...late, ...week].reduce((s, k) => s + Number(k.hours), 0);

  const list = (l: Task[]) => l.map((k) => <TaskRow key={k.id} task={k} client={nameOf(k.business_id)} lang={lang} today={today} />);

  return (
    <main className="wrap wide">
      <Live config={liveConfig} />
      <Header sub="Tycoon" lang={lang} path={only ? `/admin?c=${encodeURIComponent(only)}` : "/admin"} signOutLabel={t.signOut} />
      <div className="stack" style={{ gap: 18 }}>
        <div className="row between">
          <h1>{x.todayTitle}</h1>
          <form className="row" action="/admin">
            <select key={only} name="c" defaultValue={only} aria-label={x.filter} style={{ width: "auto" }}>
              <option value="">{x.allClients}</option>
              <option value="own">Aestima</option>
              {clients.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
            </select>
            <button className="btn ghost sm">{x.show}</button>
          </form>
        </div>

        <div className="cols">
          <div className="stack" style={{ gap: 18 }}>
            {requests.length ? <section className="card pk"><h2>{x.requests}</h2><p className="small muted">{x.requestsHint}</p>{list(requests)}</section> : null}
            {late.length ? <section className="card"><h2>{x.late} <span className="cnt">{late.length}</span></h2><p className="small muted">{x.lateHint}</p>{list(late)}</section> : null}
            <section className="card"><h2>{x.week}</h2>{week.length ? list(week) : <p className="muted">{x.nothing}</p>}</section>
            {later.length ? <details className="card"><summary><h2>{x.later} <span className="cnt">{later.length}</span></h2></summary>{list(later)}</details> : null}
          </div>
          <div className="stack" style={{ gap: 18 }}>
            <section className="card pk">
              <div className="row between"><strong>{x.thisWeek}</strong><span className={load > WEEK_HOURS ? "bad" : undefined}>{x.hoursOf(load.toLocaleString(x.locale), WEEK_HOURS)}</span></div>
              <div className="gauge"><i className={load > WEEK_HOURS ? "over" : undefined} style={{ width: `${Math.min(100, (load / WEEK_HOURS) * 100)}%` }} /></div>
            </section>
            <AddTask lang={lang} today={today} clients={clients.map(({ id, name }) => ({ id, name }))} />
            <section className="card"><h2>{x.waitingFor}</h2>{waiting.length ? list(waiting) : <p className="muted">{x.nothing}</p>}</section>
            {homework.length ? <details className="card"><summary><h2>{x.clientPart} <span className="cnt">{homework.length}</span></h2></summary>{list(homework)}</details> : null}
            {s ? <TimeStats tasks={mine(s)} clients={clients} month={today.slice(0, 7)} lang={lang} /> : null}
            {done.length ? <details className="card"><summary><h2>{x.doneLately} <span className="cnt">{done.length}</span></h2></summary>{list(done)}</details> : null}
          </div>
        </div>
      </div>
      <AdminNav active="today" lang={lang} />
    </main>
  );
}
