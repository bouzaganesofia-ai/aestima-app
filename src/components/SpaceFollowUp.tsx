"use client";

import { useState } from "react";
import { clientName } from "@/lib/catalog";
import { dayLabel, monthLabel, shortDate } from "@/lib/dates";
import { taskText } from "@/lib/task-text";
import { formText } from "@/lib/salon-form";
import type { Lang, SpaceTask } from "@/lib/types";
import { Late, NowCard } from "./NowCard";

export type FollowTab = "now" | "you" | "past";

export function SpaceFollowUp({ tab, setTab, open, past, homework, lang, today, busy, approve, toggle, ask, onForm, onPhotos }: {
  tab: FollowTab; setTab: (t: FollowTab) => void; open: SpaceTask[]; past: SpaceTask[]; homework: SpaceTask[]; lang: Lang; today: string; busy: boolean;
  onForm?: () => void; onPhotos?: () => void; // open the salon form and the photo page
  approve: (k: SpaceTask) => void; toggle: (k: SpaceTask, done: boolean) => void; ask: (text: string, after: () => void) => void;
}) {
  const x = taskText[lang];
  const [text, setText] = useState("");
  const [sent, setSent] = useState(false);
  const review = open.filter((k) => k.status === "review");
  const todo = review.length + homework.filter((k) => k.status !== "done").length;
  const months = [...new Set(past.map((k) => k.done_on!.slice(0, 7)))];
  const [first, ...rest] = open;

  const dateBox = (iso: string | null) =>
    iso ? <div className="dt"><b>{Number(iso.slice(8))}</b>{new Date(iso + "T12:00:00Z").toLocaleDateString(x.locale, { month: "short", timeZone: "UTC" })}</div> : <div className="dt"><b>?</b></div>;
  const note = (k: SpaceTask) => (k.client_note ? <p>{k.client_note}</p> : null);

  return (
    <>
      <h1>{x.yourFollowUp[0]} <em>{x.yourFollowUp[1]}</em></h1>
      <div className="seg" role="group" aria-label={x.followUp}>
        {([["now", x.tabNow, 0], ["you", x.tabYou, todo], ["past", x.tabPast, 0]] as const).map(([k, label, n]) => (
          <button key={k} type="button" aria-pressed={tab === k} onClick={() => { setTab(k); setSent(false); }}>{label}{n ? <i>{n}</i> : null}</button>
        ))}
      </div>

      {tab === "now" ? (
        first ? (
          <>
            <NowCard task={first} lang={lang} today={today} busy={busy} onApprove={() => approve(first)} />
            {rest.length ? <h2 className="bhd">{x.next}</h2> : null}
            <ul className="tl">
              {rest.map((k) => (
                <li key={k.id}>{dateBox(k.due_on)}<div><h3>{clientName(k, lang)}</h3><p>{k.requested_by_client ? `${x.yourRequest} · ` : ""}{k.due_on ? x.cStatus[k.status] : x.toConfirm}</p>{note(k)}<Late task={k} lang={lang} /></div></li>
              ))}
            </ul>
          </>
        ) : <p className="empty">{x.noOpen}</p>
      ) : null}

      {tab === "you" ? (
        <>
          {review.length ? (
            <ul className="tl">
              {review.map((k) => (
                <li key={k.id}>{dateBox(k.due_on)}<div><h3>{clientName(k, lang)}</h3>{note(k)}<button type="button" className="btn" disabled={busy} onClick={() => approve(k)}>{x.approve}</button></div></li>
              ))}
            </ul>
          ) : null}
          {homework.length ? (
            <>
              <h2 className="bhd">{x.yourPart}</h2>
              <div className="hw">
                {homework.map((k) => k.code === "c_form" && onForm && k.status !== "done" ? (
                  <button key={k.id} type="button" className="hw-go" onClick={onForm}><span>{clientName(k, lang)}</span><b>{formText[lang].openForm} ›</b></button>
                ) : (
                  <label key={k.id}>
                    <input type="checkbox" checked={k.status === "done"} disabled={busy} onChange={(e) => toggle(k, e.target.checked)} />
                    <span>{clientName(k, lang)}{k.client_note ? <small>{k.client_note}</small> : null}</span>
                    {k.code === "c_photos" && onPhotos && k.status !== "done" ? <button type="button" className="hw-in" onClick={onPhotos}>{formText[lang].openPhotos} ›</button> : null}
                  </label>
                ))}
              </div>
            </>
          ) : null}
          {!review.length && !homework.length ? <p className="empty">{x.nothingForYou}</p> : null}
          <h2 className="bhd">{x.ask}</h2>
          <form className="sp-ask" action={() => ask(text, () => { setText(""); setSent(true); })}>
            <label htmlFor="ask">{x.askLead}</label>
            <div><input id="ask" value={text} onChange={(e) => setText(e.target.value)} minLength={2} maxLength={300} required autoComplete="off" /><button className="btn" disabled={busy}>{x.askSend}</button></div>
          </form>
          <p className="small ok" role="status">{sent ? x.askSent : ""}</p>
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
    </>
  );
}
