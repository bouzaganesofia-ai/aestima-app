import { clientName } from "@/lib/catalog";
import { dayLabel, daysBetween } from "@/lib/dates";
import { taskText } from "@/lib/task-text";
import type { Lang, SpaceTask } from "@/lib/types";

const STEPS = { todo: 1, waiting: 2, doing: 2, review: 3, done: 4 } as const;

export function Late({ task: k, lang }: { task: SpaceTask; lang: Lang }) {
  const x = taskText[lang];
  if (!k.original_due_on || !k.due_on) return null;
  return (
    <span className="late">
      {x.postponed} : <s>{dayLabel(k.original_due_on, x.locale)}</s> → <b>{dayLabel(k.due_on, x.locale)}</b>
      {k.delay_reason ? <><br />{x.why} : {x.cReasons[k.delay_reason]}</> : null}
    </span>
  );
}

// One task with its progress. On silk when it needs the client's approval.
export function NowCard({ task: k, lang, today, busy, slim, onApprove, onOpen }: { task: SpaceTask; lang: Lang; today: string; busy?: boolean; slim?: boolean; onApprove?: () => void; onOpen?: () => void }) {
  const x = taskText[lang];
  const n = k.due_on ? daysBetween(today, k.due_on) : -1;
  const when = n === 0 ? x.today : n === 1 ? x.tomorrow : n > 1 ? x.inDays(n) : x.toConfirm;
  const inside = (
    <>
      <span className="k">{k.requested_by_client ? x.yourRequest : x.cStatus[k.status]}</span>
      <strong className="nm">{clientName(k, lang)}</strong>
      {k.client_note ? <span className="ds">{k.client_note}</span> : null}
      {slim ? null : (
        <>
          <span className="stp" aria-hidden>{[1, 2, 3, 4].map((i) => <i key={i} className={i <= STEPS[k.status] ? "f" : ""} />)}</span>
          <span className="stl"><b>{k.due_on ? `${x.readyOn} ${dayLabel(k.due_on, x.locale)}` : x.cStatus[k.status]}</b><span>{when}</span></span>
          <Late task={k} lang={lang} />
        </>
      )}
    </>
  );
  if (onOpen) return <button type="button" className="now" onClick={onOpen}>{inside}</button>;
  return (
    <article className={onApprove && k.status === "review" ? "now silk" : "now"}>
      {inside}
      {onApprove && k.status === "review" ? <button type="button" className="btn" disabled={busy} onClick={onApprove}>{x.approve}</button> : null}
    </article>
  );
}
