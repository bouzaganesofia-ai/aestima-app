"use client";

import { useState, useTransition } from "react";
import { contentAction, requestTask, taskAction } from "@/app/s/[token]/actions";
import { clientName } from "@/lib/catalog";
import { dayLabel, daysBetween, monthLabel, shortDate } from "@/lib/dates";
import { taskText } from "@/lib/task-text";
import type { ContentKind, ContentStatus, Lang, SpaceData, SpaceTask, TaskStatus } from "@/lib/types";
import { Media } from "./Media";

type Words = { kind: Record<ContentKind, string>; status: Record<ContentStatus, string>; change: string; changePlaceholder: string; send: string; yourRequest: string };
type Tab = "now" | "you" | "past" | "content";
const RANK: Record<TaskStatus, number> = { doing: 0, review: 1, waiting: 2, todo: 3, done: 4 };

export function Space({ data, token, lang, today, words }: { data: SpaceData; token: string; lang: Lang; today: string; words: Words }) {
  const x = taskText[lang];
  const [tab, setTab] = useState<Tab>("now");
  const [busy, start] = useTransition();
  const [msg, setMsg] = useState<"" | "error" | "sent">("");
  const [ask, setAsk] = useState("");

  const run = (job: () => Promise<void>, after?: () => void) => {
    setMsg("");
    start(async () => {
      try {
        await job();
        after?.();
      } catch {
        setMsg("error");
      }
    });
  };

  const ours = data.tasks.filter((k) => k.owner === "aestima");
  const open = ours.filter((k) => k.status !== "done").sort((a, b) => RANK[a.status] - RANK[b.status] || (a.due_on ?? "9").localeCompare(b.due_on ?? "9"));
  const review = open.filter((k) => k.status === "review");
  const homework = data.tasks.filter((k) => k.owner === "client");
  const past = ours.filter((k) => k.status === "done" && k.done_on).sort((a, b) => b.done_on!.localeCompare(a.done_on!));
  const months = [...new Set(past.map((k) => k.done_on!.slice(0, 7)))];
  const pending = data.content.filter((c) => c.status === "pending");
  const todo = review.length + homework.filter((k) => k.status !== "done").length;

  const when = (iso: string | null) => {
    if (!iso) return x.toConfirm;
    const n = daysBetween(today, iso);
    return n === 0 ? x.today : n === 1 ? x.tomorrow : n > 1 ? x.inDays(n) : x.toConfirm;
  };
  const late = (k: SpaceTask) =>
    k.original_due_on && k.due_on ? (
      <span className="late">
        {x.postponed} : <s>{dayLabel(k.original_due_on, x.locale)}</s> → <b>{dayLabel(k.due_on, x.locale)}</b>
        {k.delay_reason ? <><br />{x.why} : {x.cReasons[k.delay_reason]}</> : null}
      </span>
    ) : null;
  const dateBox = (iso: string | null) =>
    iso ? <div className="dt"><b>{Number(iso.slice(8))}</b>{new Date(iso + "T12:00:00Z").toLocaleDateString(x.locale, { month: "short", timeZone: "UTC" })}</div> : <div className="dt"><b>?</b></div>;
  const note = (k: SpaceTask) => (k.client_note ? <p>{k.client_note}</p> : null);
  const steps = { todo: 1, waiting: 2, doing: 2, review: 3, done: 4 } as const;

  const [first, ...rest] = open;
  const tabs: [Tab, string, number][] = [["now", x.tabNow, 0], ["you", x.tabYou, todo], ["past", x.tabPast, 0], ["content", x.tabContent, pending.length]];

  return (
    <div aria-busy={busy}>
      <h1>{x.yourFollowUp[0]} <em>{x.yourFollowUp[1]}</em></h1>
      <div className="seg" role="group" aria-label={x.nav}>
        {tabs.map(([k, label, n]) => (
          <button key={k} type="button" aria-pressed={tab === k} onClick={() => { setTab(k); setMsg(""); }}>{label}{n ? <i>{n}</i> : null}</button>
        ))}
      </div>
      <div aria-live="polite">
        {msg === "error" ? <p className="notice">{x.actionError}</p> : null}
        {msg === "sent" ? <p className="notice">{x.askSent}</p> : null}
      </div>

      {tab === "now" ? (
        first ? (
          <>
            <article className="now">
              <span className="k">{first.requested_by_client ? x.yourRequest : x.cStatus[first.status]}</span>
              <h2>{clientName(first, lang)}</h2>
              {note(first)}
              <span className="stp" aria-hidden>{[1, 2, 3, 4].map((n) => <i key={n} className={n <= steps[first.status] ? "f" : ""} />)}</span>
              <span className="stl"><b>{first.due_on ? `${x.readyOn} ${dayLabel(first.due_on, x.locale)}` : x.cStatus[first.status]}</b><span>{when(first.due_on)}</span></span>
              {late(first)}
              {first.status === "review" ? <button type="button" className="btn" disabled={busy} onClick={() => run(() => taskAction(token, first.id, "approve"))}>{x.approve}</button> : null}
            </article>
            {rest.length ? <h2 className="bhd">{x.next}</h2> : null}
            <ul className="tl">
              {rest.map((k) => (
                <li key={k.id}>{dateBox(k.due_on)}<div><h3>{clientName(k, lang)}</h3><p>{k.requested_by_client ? `${x.yourRequest} · ` : ""}{k.due_on ? x.cStatus[k.status] : x.toConfirm}</p>{note(k)}{late(k)}</div></li>
              ))}
            </ul>
          </>
        ) : <p className="empty">{x.noOpen}</p>
      ) : null}

      {tab === "you" ? (
        <>
          {review.length ? (
            <>
              <h2 className="bhd">{x.toApprove}</h2>
              <ul className="tl">
                {review.map((k) => (
                  <li key={k.id}>{dateBox(k.due_on)}<div><h3>{clientName(k, lang)}</h3>{note(k)}<button type="button" className="btn pearl sm" disabled={busy} onClick={() => run(() => taskAction(token, k.id, "approve"))}>{x.approve}</button></div></li>
                ))}
              </ul>
            </>
          ) : null}
          {homework.length ? (
            <>
              <h2 className="bhd">{x.yourPart}</h2>
              <div className="hw">
                {homework.map((k) => (
                  <label key={k.id}>
                    <input type="checkbox" checked={k.status === "done"} disabled={busy} onChange={(e) => { const a = e.target.checked ? "check" : "uncheck"; run(() => taskAction(token, k.id, a)); }} />
                    <span>{clientName(k, lang)}{k.client_note ? <small>{k.client_note}</small> : null}</span>
                  </label>
                ))}
              </div>
            </>
          ) : null}
          {!review.length && !homework.length ? <p className="empty">{x.nothingForYou}</p> : null}
          <h2 className="bhd">{x.ask}</h2>
          <form className="stack" action={() => run(() => requestTask(token, ask), () => { setAsk(""); setMsg("sent"); })}>
            <label>{x.askLead}<input value={ask} onChange={(e) => setAsk(e.target.value)} minLength={2} maxLength={300} required autoComplete="off" /></label>
            <button className="btn pearl" disabled={busy}>{x.askSend}</button>
          </form>
        </>
      ) : null}

      {tab === "past" ? (
        past.length ? (
          <>
            <p className="muted small">{x.doneSince(past.length, shortDate(past.at(-1)!.done_on!, x.locale))}</p>
            {months.map((m) => (
              <section key={m}>
                <h2 className="hm">{monthLabel(m, x.locale)}</h2>
                <ul className="hs">
                  {past.filter((k) => k.done_on!.startsWith(m)).map((k) => (
                    <li key={k.id}><b>{clientName(k, lang)}</b><small>{dayLabel(k.done_on!, x.locale)}{k.approved_by_client ? ` · ${x.approvedByYou}` : ""}</small></li>
                  ))}
                </ul>
              </section>
            ))}
          </>
        ) : <p className="empty">{x.noHistory}</p>
      ) : null}

      {tab === "content" ? (
        data.content.length ? (
          <div className="stack" style={{ gap: 14 }}>
            {[...pending, ...data.content.filter((c) => c.status !== "pending")].map((c) => (
              <article key={c.id} className="card ct">
                <Media url={c.media_url} small />
                <div className="stack" style={{ gap: 8 }}>
                  <div className="row between">
                    <span className="small muted">{dayLabel(c.publish_on, x.locale)} · {c.publish_at.slice(0, 5)} · {words.kind[c.kind]}</span>
                    <span className={`pill ${c.status}`}>{words.status[c.status]}</span>
                  </div>
                  <strong>{c.title}</strong>
                  {c.caption ? <p className="small muted">{c.caption}</p> : null}
                  {c.owner_feedback ? <p className="notice">{words.yourRequest} {c.owner_feedback}</p> : null}
                  {c.status === "pending" ? (
                    <div className="row">
                      <button type="button" className="btn pearl sm" disabled={busy} onClick={() => run(() => contentAction(token, c.id, "approved"))}>{x.approve}</button>
                      <details className="grow">
                        <summary className="btn ghost sm">{words.change}</summary>
                        <form className="stack" style={{ marginTop: 10 }} action={(f) => run(() => contentAction(token, c.id, "changes", String(f.get("feedback"))))}>
                          <textarea name="feedback" rows={2} maxLength={500} placeholder={words.changePlaceholder} aria-label={words.change} required />
                          <button className="btn sm">{words.send}</button>
                        </form>
                      </details>
                    </div>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        ) : <p className="empty">{x.noContent}</p>
      ) : null}
    </div>
  );
}
