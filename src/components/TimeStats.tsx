import { adminName, CATALOG } from "@/lib/catalog";
import { parisDate } from "@/lib/dates";
import { taskText } from "@/lib/task-text";
import type { Lang, Task } from "@/lib/types";

const GOAL = 2.9; // hours a month per salon to reach before passing 10 salons (34-salon plan)

// Real time against the estimate, by kind of job and by salon
export function TimeStats({ tasks, clients, month, lang }: { tasks: Task[]; clients: { id: string; name: string }[]; month: string; lang: Lang }) {
  const x = taskText[lang];
  const h = (n: number) => `${(Math.round(n * 100) / 100).toLocaleString(x.locale)} h`;
  const real = (k: Task) => (k.spent_min ?? 0) / 60;
  const avg = (l: Task[], f: (k: Task) => number) => l.reduce((s, k) => s + f(k), 0) / l.length;

  const jobs = [...Map.groupBy(tasks.filter((k) => k.code && k.status === "done"), (k) => k.code!)];
  const now = tasks.filter((k) => k.business_id && (k.done_at ? parisDate(k.done_at).slice(0, 7) === month : true));
  const salons = clients.flatMap((c) => {
    const l = now.filter((k) => k.business_id === c.id);
    const every = (k: Task) => CATALOG[k.code ?? ""]?.every;
    // A job that serves 3 months counts for a third
    const monthly = l.filter((k) => every(k) !== "once").reduce((s, k) => s + real(k) / (every(k) === "quarter" ? 3 : 1), 0);
    const setup = l.filter((k) => every(k) === "once").reduce((s, k) => s + real(k), 0);
    return l.length ? [{ ...c, monthly, setup }] : [];
  });

  return (
    <details className="card">
      <summary><h2>{x.realTime}</h2></summary>
      <p className="small muted">{x.realTimeHint(GOAL.toLocaleString(x.locale))}</p>
      {!tasks.length ? <p className="muted">{x.realTimeNone}</p> : null}
      {salons.length ? (
        <table>
          <thead><tr><th>{x.realSalon}</th><th>{x.realMonth}</th><th>{x.realSetup}</th></tr></thead>
          <tbody>{salons.map((s) => <tr key={s.id}><td>{s.name}</td><td className={s.monthly > GOAL ? "bad" : undefined}>{h(s.monthly)}</td><td>{h(s.setup)}</td></tr>)}</tbody>
        </table>
      ) : null}
      {jobs.length ? (
        <table>
          <thead><tr><th>{x.realJob}</th><th>{x.realPlanned}</th><th>{x.realDone}</th></tr></thead>
          <tbody>{jobs.map(([code, l]) => (
            <tr key={code}><td>{adminName({ code, title: null }, lang)}<div className="small muted">× {l.length}</div></td><td>{h(avg(l, (k) => Number(k.hours)))}</td><td>{h(avg(l, real))}</td></tr>
          ))}</tbody>
        </table>
      ) : null}
    </details>
  );
}
