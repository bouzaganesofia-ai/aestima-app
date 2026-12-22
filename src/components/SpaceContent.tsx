"use client";

import { useEffect, useRef, useState } from "react";
import { addDays, dayLabel } from "@/lib/dates";
import { taskText } from "@/lib/task-text";
import type { Lang, SpaceData } from "@/lib/types";
import { Media, still } from "./Media";
import type { SpaceWords } from "./Space";

type Item = SpaceData["content"][number];
const DOT = { published: "pub", approved: "prog", scheduled: "prog", pending: "val", changes: "val", draft: "val" } as const;
const monday = (iso: string) => addDays(iso, -((new Date(iso + "T12:00:00Z").getUTCDay() + 6) % 7));
const image = (c: Item) => (c.media_url ? { backgroundImage: `url("${still(c.media_url)}")` } : undefined);

export function Strip({ items, lang, today, words, onOpen }: { items: Item[]; lang: Lang; today: string; words: SpaceWords; onOpen: (id: string) => void }) {
  const x = taskText[lang];
  return (
    <div className="sp-strip">
      {items.map((c) => (
        <button key={c.id} type="button" onClick={() => onOpen(c.id)}>
          <span className="im" style={image(c)}><small>{words.kind[c.kind]}</small></span>
          <b>{c.publish_on === today ? x.today : dayLabel(c.publish_on, x.locale)}</b>
          <span className="st"><i className={DOT[c.status]} />{x.postStatus[c.status]}</span>
        </button>
      ))}
    </div>
  );
}

export function SpaceContent({ items, name, initials, lang, today, words, busy, open, setOpen, decide }: {
  items: Item[]; name: string; initials: string; lang: Lang; today: string; words: SpaceWords; busy: boolean; open: string | null; setOpen: (id: string | null) => void;
  decide: (id: string, decision: "approved" | "changes", feedback: string | undefined, after: () => void) => void;
}) {
  const x = taskText[lang];
  const [view, setView] = useState<"plan" | "profile">("plan");
  const weeks = [...new Set(items.map((c) => monday(c.publish_on)))].sort();
  const current = weeks.findIndex((d) => d >= monday(today));
  const [picked, setPicked] = useState<number | null>(null);
  const wk = Math.min(picked ?? (current < 0 ? weeks.length - 1 : current), weeks.length - 1);
  const waiting = items.filter((c) => c.status === "pending");
  const pending = [...waiting.filter((c) => c.publish_on >= today), ...waiting.filter((c) => c.publish_on < today)];
  const day = (iso: string) => new Date(iso + "T12:00:00Z").toLocaleDateString(x.locale, { day: "numeric", month: "short", timeZone: "UTC" });
  const feed = items.filter((c) => c.kind !== "story").reverse();
  const at = items.findIndex((c) => c.id === open);
  // After an answer, the next post to approve opens by itself
  const others = pending.filter((c) => c.id !== open);
  const upNext = others.find((c) => at >= 0 && c.publish_on >= items[at].publish_on) ?? others[0];

  return (
    <>
      <h1>{x.yourContent[0]} <em>{x.yourContent[1]}</em></h1>
      <div className="seg" role="group" aria-label={x.tabContent}>
        <button type="button" aria-pressed={view === "plan"} onClick={() => setView("plan")}>{x.planning}</button>
        <button type="button" aria-pressed={view === "profile"} onClick={() => setView("profile")}>{x.profile}</button>
      </div>

      {!items.length ? <p className="empty">{x.noContent}</p> : view === "plan" ? (
        <>
          {pending[0] ? (
            <button type="button" className="sp-wait" onClick={() => setOpen(pending[0].id)}>
              <span className="th" style={image(pending[0])} />
              <span><b>{x.waitingPosts(pending.length)}</b>{pending[0].publish_on >= today ? <small>{x.firstOut} {day(pending[0].publish_on)}</small> : null}</span>
              <i aria-hidden>›</i>
            </button>
          ) : <p className="empty">{x.allApproved}</p>}
          <div className="sp-week">
            <div><h2>{x.weekOf} {day(weeks[wk])}</h2><span>{x.tapPost}</span></div>
            <div>
              <button type="button" aria-label={x.prevWeek} disabled={wk <= 0} onClick={() => setPicked(wk - 1)}>‹</button>
              <button type="button" aria-label={x.nextWeek} disabled={wk >= weeks.length - 1} onClick={() => setPicked(wk + 1)}>›</button>
            </div>
          </div>
          <Strip key={wk} items={items.filter((c) => monday(c.publish_on) === weeks[wk])} lang={lang} today={today} words={words} onOpen={setOpen} />
        </>
      ) : (
        <>
          <p className="muted small">{x.profileLead}</p>
          <div className="sp-ig">
            <div><span className="sp-av big" aria-hidden>{initials}</span><strong>{name}</strong></div>
            <div className="grid">
              {feed.map((c) => (
                <button key={c.id} type="button" className={c.status === "published" ? "" : "soon"} style={image(c)} aria-label={`${c.title}, ${x.postStatus[c.status]}`} onClick={() => setOpen(c.id)}>
                  {c.kind === "reel" ? <i aria-hidden>▶</i> : null}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {at >= 0 ? (
        <PostSheet
          key={items[at].id} item={items[at]} lang={lang} words={words} busy={busy} close={() => setOpen(null)} decide={decide} left={others.length} answered={() => setOpen(upNext?.id ?? null)}
          prev={at > 0 ? () => setOpen(items[at - 1].id) : undefined} next={at < items.length - 1 ? () => setOpen(items[at + 1].id) : undefined}
        />
      ) : null}
    </>
  );
}

function PostSheet({ item: c, lang, words, busy, close, answered, left, prev, next, decide }: {
  item: Item; lang: Lang; words: SpaceWords; busy: boolean; close: () => void; answered: () => void; left: number; prev?: () => void; next?: () => void;
  decide: (id: string, decision: "approved" | "changes", feedback: string | undefined, after: () => void) => void;
}) {
  const x = taskText[lang];
  const ref = useRef<HTMLDialogElement>(null);
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    return () => d?.close();
  }, []);

  return (
    <dialog ref={ref} className="sp-sheet" aria-labelledby="post-title" onCancel={(e) => { e.preventDefault(); close(); }} onClick={(e) => { if (e.target === ref.current) close(); }}>
      <div className="in">
        <div className="bar">
          <span>{x.postStatus[c.status]} · {dayLabel(c.publish_on, x.locale)}, {c.publish_at.slice(0, 5)}</span>
          <button type="button" aria-label={x.prevPost} disabled={!prev} onClick={prev}>‹</button>
          <button type="button" aria-label={x.nextPost} disabled={!next} onClick={next}>›</button>
          <button type="button" className="x" aria-label={x.close} onClick={close}>✕</button>
        </div>
        <div className={`pic ${c.kind}`}><Media url={c.media_url} controls /></div>
        <h2 id="post-title">{c.title}</h2>
        <p className="muted small">{words.kind[c.kind]} · Instagram</p>
        {c.owner_feedback ? <p className="notice">{words.yourRequest} {c.owner_feedback}</p> : null}
        {c.status === "pending" || c.status === "changes" ? (
          <div className="acts">
            <button type="button" className="btn" disabled={busy} onClick={() => decide(c.id, "approved", undefined, answered)}>{x.approve}</button>
            <button type="button" className="btn ghost" aria-expanded={asking} onClick={() => setAsking(!asking)}>{x.askChange}</button>
          </div>
        ) : null}
        {left && c.status === "pending" && !asking ? <p className="sp-left">{x.leftAfter(left)}</p> : null}
        {asking ? (
          <form className="stack" action={(f) => decide(c.id, "changes", String(f.get("feedback")), answered)}>
            <textarea name="feedback" rows={3} maxLength={500} defaultValue={c.owner_feedback ?? ""} placeholder={words.changePlaceholder} aria-label={x.askChange} required />
            <button className="btn" disabled={busy}>{words.send}</button>
          </form>
        ) : null}
        {c.caption ? <details open><summary>{x.captionLabel}</summary><p>{c.caption}</p></details> : null}
      </div>
    </dialog>
  );
}
