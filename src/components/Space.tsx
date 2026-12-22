"use client";

import { useState, useTransition } from "react";
import { contentAction, requestTask, taskAction } from "@/app/s/[token]/actions";
import { dayLabel, shortDate } from "@/lib/dates";
import { taskText } from "@/lib/task-text";
import type { ContentKind, Lang, SpaceData, SpaceTask, TaskStatus } from "@/lib/types";
import { LangToggle } from "./LangToggle";
import { still } from "./Media";
import { SpaceContent } from "./SpaceContent";
import { SpaceFollowUp, type FollowTab } from "./SpaceFollowUp";
import { NowCard } from "./NowCard";

type Tab = "home" | "content" | "track" | "more";
export type Run = (job: () => Promise<void>, after?: () => void) => void;
export type SpaceWords = { kind: Record<ContentKind, string>; changePlaceholder: string; send: string; yourRequest: string };

const INSTAGRAM = "https://ig.me/m/aestima.agency";
const RANK: Record<TaskStatus, number> = { doing: 0, review: 1, waiting: 2, todo: 3, done: 4 };

const ICONS = {
  home: <><path d="M4 11l8-7 8 7v9H4z" /><path d="M10 20v-5h4v5" /></>,
  content: <><rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="9" cy="10" r="2" /><path d="m21 16-5-5-9 9" /></>,
  track: <><path d="M9 6h11M9 12h11M9 18h11" /><path d="m3.5 6 1 1 2-2M3.5 12l1 1 2-2" /><circle cx="4.8" cy="18" r="1.2" /></>,
  more: <><circle cx="5" cy="12" r="1.4" /><circle cx="12" cy="12" r="1.4" /><circle cx="19" cy="12" r="1.4" /></>,
  chat: <><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z" /><path d="M9.8 9.6a2.3 2.3 0 1 1 3.2 2.1c-.6.3-1 .7-1 1.3M12 15.6v.1" /></>,
};
const Icon = ({ k }: { k: keyof typeof ICONS }) => <svg viewBox="0 0 24 24" aria-hidden>{ICONS[k]}</svg>;

// The client's app behind her private link. Same screens as the demo in public/espace, on real data.
export function Space({ data, token, lang, today, path, words }: { data: SpaceData; token: string; lang: Lang; today: string; path: string; words: SpaceWords }) {
  const x = taskText[lang];
  const [tab, setTab] = useState<Tab>("home");
  const [follow, setFollow] = useState<FollowTab>("now");
  const [post, setPost] = useState<string | null>(null); // open content item
  const [busy, start] = useTransition();
  const [error, setError] = useState(false);

  const run: Run = (job, after) => {
    setError(false);
    start(async () => {
      try {
        await job();
        after?.();
      } catch {
        setError(true);
      }
    });
  };
  const go = (t: Tab, f?: FollowTab) => {
    setTab(t);
    if (f) setFollow(f);
    setError(false);
    window.scrollTo(0, 0);
  };

  const ours = data.tasks.filter((k) => k.owner === "aestima");
  const open = ours.filter((k) => k.status !== "done").sort((a, b) => RANK[a.status] - RANK[b.status] || (a.due_on ?? "9").localeCompare(b.due_on ?? "9"));
  const past = ours.filter((k) => k.status === "done" && k.done_on).sort((a, b) => b.done_on!.localeCompare(a.done_on!));
  const homework = data.tasks.filter((k) => k.owner === "client");
  const review = open.filter((k) => k.status === "review");
  const pending = data.content.filter((c) => c.status === "pending");
  const coming = data.content.filter((c) => c.publish_on >= today && c.status !== "published");
  const initials = data.business.name.split(/\s+/).map((p) => p[0] ?? "").join("").slice(0, 2).toUpperCase();
  const approve = (k: SpaceTask) => run(() => taskAction(token, k.id, "approve"));

  const tabs: [Tab, string][] = [["home", x.cHome], ["content", x.tabContent], ["track", x.followUp], ["more", x.cMore]];

  return (
    <div aria-busy={busy}>
      <header className="sp-top">
        <span className="sp-av" aria-hidden>{initials}</span>
        <div><small>{x.hello}</small><strong>{data.business.name}</strong></div>
        <a className="sp-help" href={INSTAGRAM} target="_blank" rel="noreferrer" aria-label={x.help}><Icon k="chat" /></a>
      </header>
      <div aria-live="polite">{error ? <p className="notice">{x.actionError}</p> : null}</div>

      <div className="sp-view" key={tab}>
        {tab === "home" ? (
          <>
            <h1 className="vh">{x.cHome}</h1>
            <section className="sp-hero">
              <p>{x.heroLabel}</p>
              <b>{past.length}</b>
              <span>{past.length ? x.heroSince(shortDate(past.at(-1)!.done_on!, x.locale)) : x.heroStart}</span>
            </section>
            <div className="sp-tri">
              <div><b>{open.length}</b><span>{x.triOpen}</span></div>
              <div><b>{review.length + pending.length}</b><span>{x.triApprove}</span></div>
              <div><b>{coming.length}</b><span>{x.triNext}</span></div>
            </div>
            {open[0] ? (
              <>
                <h2 className="sp-h">{x.onIt}</h2>
                <NowCard task={open[0]} lang={lang} today={today} onOpen={() => go("track", "now")} />
              </>
            ) : null}
            <h2 className="sp-h">{x.toApprove}</h2>
            {review.map((k) => <NowCard key={k.id} task={k} lang={lang} today={today} busy={busy} onApprove={() => approve(k)} slim />)}
            {pending.slice(0, 3).map((c) => (
              <button key={c.id} type="button" className="sp-wait" onClick={() => { go("content"); setPost(c.id); }}>
                <span className="th" style={c.media_url ? { backgroundImage: `url("${still(c.media_url)}")` } : undefined} />
                <span><b>{c.title}</b><small>{dayLabel(c.publish_on, x.locale)} · {words.kind[c.kind]}</small></span>
                <i aria-hidden>›</i>
              </button>
            ))}
            {!review.length && !pending.length ? <p className="empty">{x.allApproved}</p> : null}
          </>
        ) : null}

        {tab === "content" ? (
          <SpaceContent
            items={data.content} name={data.business.name} initials={initials} lang={lang} today={today} words={words} busy={busy} open={post} setOpen={setPost}
            decide={(id, decision, feedback, after) => run(() => contentAction(token, id, decision, feedback), after)}
          />
        ) : null}

        {tab === "track" ? (
          <SpaceFollowUp
            tab={follow} setTab={setFollow} open={open} past={past} homework={homework} lang={lang} today={today} busy={busy} approve={approve}
            toggle={(k, done) => run(() => taskAction(token, k.id, done ? "check" : "uncheck"))}
            ask={(text, after) => run(() => requestTask(token, text), after)}
          />
        ) : null}

        {tab === "more" ? (
          <>
            <h1>{x.cMore}</h1>
            <a className="sp-row" href={INSTAGRAM} target="_blank" rel="noreferrer"><span className="pi"><Icon k="chat" /></span><span><b>{x.help}</b><small>{x.moreWrite}</small></span><i aria-hidden>›</i></a>
            <button type="button" className="sp-row" onClick={() => go("track", "you")}><span className="pi"><Icon k="track" /></span><span><b>{x.moreAsk}</b><small>{x.moreAskSub}</small></span><i aria-hidden>›</i></button>
            <button type="button" className="sp-row" onClick={() => go("track", "past")}><span className="pi"><Icon k="content" /></span><span><b>{x.moreHistory}</b><small>{x.moreHistorySub}</small></span><i aria-hidden>›</i></button>
            <div className="sp-set"><span>{x.language}</span><LangToggle lang={lang} path={path} /></div>
          </>
        ) : null}
      </div>

      <nav className="sp-nav" aria-label={x.nav}>
        {tabs.map(([k, label]) => (
          <button key={k} type="button" aria-current={tab === k ? "page" : undefined} onClick={() => go(k)}><Icon k={k} />{label}</button>
        ))}
      </nav>
    </div>
  );
}



