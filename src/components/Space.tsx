"use client";

import { useState, useTransition } from "react";
import { contentAction, requestTask, saveForm, taskAction } from "@/app/app/actions";
import { signOut } from "@/app/login/actions";
import { clientName } from "@/lib/catalog";
import { shortDate } from "@/lib/dates";
import { taskText } from "@/lib/task-text";
import type { ContentKind, Lang, SpaceData, SpaceTask, TaskStatus } from "@/lib/types";
import { LangToggle } from "./LangToggle";
import { still } from "./Media";
import { SpaceContent, Strip } from "./SpaceContent";
import { SpaceFollowUp, type FollowTab } from "./SpaceFollowUp";
import { NowCard } from "./NowCard";
import { SpaceForm } from "./SpaceForm";
import { SpacePhotos } from "./SpacePhotos";
import type { LiveConfig } from "./Live";
import type { Photos } from "@/lib/photos";
import { formText, type SalonForm } from "@/lib/salon-form";

type Tab = "home" | "content" | "track" | "more" | "form" | "photos";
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

// The client's app, behind her own login. With `sample` nothing is saved: sample page, and Aestima's preview of a client.
// Phone: photo header and a sheet. Computer: menu on the photo, content in a panel.
export function Space({ data: saved, form: savedForm, photos, config, sample, account, lang, today, path, words }: { data: SpaceData; form?: SalonForm | null; photos?: Photos; config: LiveConfig; sample?: boolean; account?: string; lang: Lang; today: string; path: string; words: SpaceWords }) {
  const x = taskText[lang];
  const [tab, setTab] = useState<Tab>("home");
  const [follow, setFollow] = useState<FollowTab>("now");
  const [post, setPost] = useState<string | null>(null); // open content item
  const [busy, start] = useTransition();
  const [error, setError] = useState(false);
  // A sample saves nothing, so its answers are kept here until the page is closed or fresh data arrives
  const [source, setSource] = useState(saved);
  const [local, setLocal] = useState(saved);
  if (source !== saved) {
    setSource(saved);
    setLocal(saved);
  }
  const data = sample ? local : saved;
  const [localForm, setLocalForm] = useState<SalonForm | null>(null); // sample only
  const form = localForm ?? savedForm;
  const w = formText[lang];
  const setTask = (id: string, change: Partial<SpaceTask>) => sample && setLocal((d) => ({ ...d, tasks: d.tasks.map((k) => (k.id === id ? { ...k, ...change } : k)) }));

  const run: Run = (job, after) => {
    setError(false);
    start(async () => {
      try {
        if (!sample) await job();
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
  const part = homework.filter((k) => k.status !== "done");
  const others = part.filter((k) => !(form && k.code === "c_form")); // the form has its own card
  const review = open.filter((k) => k.status === "review");
  // What goes out next comes first, anything already late comes last
  const waiting = data.content.filter((c) => c.status === "pending");
  const pending = [...waiting.filter((c) => c.publish_on >= today), ...waiting.filter((c) => c.publish_on < today)];
  const count = review.length + pending.length;
  const coming = data.content.filter((c) => c.publish_on >= today && c.status !== "published");
  const current = open.find((k) => k.status !== "review");
  const shortDay = (iso: string) => new Date(iso + "T12:00:00Z").toLocaleDateString(x.locale, { day: "numeric", month: "short", timeZone: "UTC" });
  const initials = data.business.name.split(/\s+/).map((p) => p[0] ?? "").join("").slice(0, 2).toUpperCase();
  const approve = (k: SpaceTask) => run(() => taskAction(k.id, "approve"), () => setTask(k.id, { status: "done", done_on: today, approved_by_client: true }));

  const tabs: [Tab & keyof typeof ICONS, string][] = [["home", x.cHome], ["content", x.tabContent], ["track", x.followUp], ["more", x.cMore]];

  const openPost = (id: string) => { go("content"); setPost(id); };

  return (
    <div className="sp-app" data-tab={tab} aria-busy={busy}>
      <div className="sp-bg" aria-hidden />
      <aside className="sp-side">
        <header className="sp-top">
          <span className="brand"><span className="dot" aria-hidden />aestima</span>
          <a className="sp-help" href={INSTAGRAM} target="_blank" rel="noreferrer" aria-label={x.help}><Icon k="chat" /></a>
        </header>
        <div className="sp-hi">
          <p>{x.greeting}<em>{data.business.name}</em></p>
          <span>{count ? x.heroWaiting(count) : part.length ? x.heroPart(part.length) : past.length ? x.allApproved : x.heroNew}</span>
        </div>
        <nav className="sp-nav" aria-label={x.nav}>
          {tabs.map(([k, label]) => (
            <button key={k} type="button" aria-current={(tab === "form" || tab === "photos" ? "more" : tab) === k ? "page" : undefined} onClick={() => go(k)}><Icon k={k} />{label}</button>
          ))}
        </nav>
      </aside>

      <div className="sp-panel">
      <div aria-live="polite">{error ? <p className="notice">{x.actionError}</p> : null}</div>
      <div className="sp-view" key={tab}>
        {tab === "home" ? (
          <>
            <h1 className="vh">{x.cHome}</h1>
            {pending.length ? (
              <button type="button" className="sp-todo" onClick={() => openPost(pending[0].id)}>
                <span className="tx">
                  <b>{x.waitingPosts(pending.length)}</b>
                  {pending[0].publish_on >= today ? <small>{x.firstOut} {shortDay(pending[0].publish_on)}</small> : null}
                  <span className="btn">{x.seeApprove}</span>
                </span>
                <span className="fan" aria-hidden>
                  {pending.slice(0, 3).map((c) => <i key={c.id} style={c.media_url ? { backgroundImage: `url("${still(c.media_url)}")` } : undefined} />)}
                </span>
              </button>
            ) : null}
            {review.map((k) => <NowCard key={k.id} task={k} lang={lang} today={today} busy={busy} onApprove={() => approve(k)} slim />)}
            {form && !form.sent ? (
              <button type="button" className="sp-row sp-part" onClick={() => go("form")}>
                <span className="pi"><Icon k="content" /></span>
                <span><b>{w.card}</b><small>{w.cardSub}</small></span><i aria-hidden>›</i>
              </button>
            ) : null}
            {others.length ? (
              <button type="button" className="sp-row sp-part" onClick={() => go("track", "you")}>
                <span className="pi"><Icon k="track" /></span>
                <span><b>{x.partCard(others.length)}</b><small>{clientName(others[0], lang)}</small></span><i aria-hidden>›</i>
              </button>
            ) : null}
            {current ? (
              <>
                <h2 className="sp-h">{current.status === "todo" ? x.nextStep : x.onIt}</h2>
                <NowCard task={current} lang={lang} today={today} onOpen={() => go("track", "now")} />
              </>
            ) : null}
            {coming.length ? (
              <>
                <h2 className="sp-h">{x.comingUp}</h2>
                <Strip items={coming.slice(0, 8)} lang={lang} today={today} words={words} onOpen={openPost} />
              </>
            ) : null}
            {past.length ? (
              <button type="button" className="sp-row sp-done" onClick={() => go("track", "past")}>
                <span className="n">{past.length}</span>
                <span><b>{x.heroLabel(past.length)}</b><small>{x.heroSince(shortDate(past.at(-1)!.done_on!, x.locale))}</small></span><i aria-hidden>›</i>
              </button>
            ) : null}
          </>
        ) : null}

        {tab === "content" ? (
          <SpaceContent
            items={data.content} name={data.business.name} initials={initials} lang={lang} today={today} words={words} busy={busy} open={post} setOpen={setPost}
            decide={(id, decision, feedback, after) => run(() => contentAction(id, decision, feedback), () => {
              if (sample) setLocal((d) => ({ ...d, content: d.content.map((c) => (c.id === id ? { ...c, status: decision, owner_feedback: feedback ?? null } : c)) }));
              after();
            })}
          />
        ) : null}

        {tab === "track" ? (
          <SpaceFollowUp
            onForm={form ? () => go("form") : undefined} onPhotos={photos ? () => go("photos") : undefined}
            tab={follow} setTab={setFollow} open={open} past={past} homework={homework} lang={lang} today={today} busy={busy} approve={approve}
            toggle={(k, done) => run(() => taskAction(k.id, done ? "check" : "uncheck"), () => setTask(k.id, { status: done ? "done" : "todo" }))}
            ask={(text, after) => run(() => requestTask(text), () => {
              if (sample) setLocal((d) => ({ ...d, tasks: [...d.tasks, { ...d.tasks[0], id: `sample-${d.tasks.length}`, code: null, title: text, client_note: null, owner: "aestima", status: "todo", due_on: null, original_due_on: null, delay_reason: null, requested_by_client: true, approved_by_client: false, done_on: null }] }));
              after();
            })}
          />
        ) : null}

        {tab === "form" && form ? (
          <SpaceForm form={form} lang={lang} busy={busy} save={(answers, send, after) => run(() => saveForm(answers, send), () => {
            if (sample) setLocalForm({ ...form, answers, sent: form.sent || send });
            const task = send && homework.find((k) => k.code === "c_form");
            if (task) setTask(task.id, { status: "done", done_on: today });
            after();
          })} />
        ) : null}

        {tab === "photos" && photos ? <SpacePhotos photos={photos} folder={form?.business_id ?? ""} config={config} sample={sample} lang={lang} /> : null}

        {tab === "more" ? (
          <>
            <h1>{x.cMore}</h1>
            <a className="sp-row" href={INSTAGRAM} target="_blank" rel="noreferrer"><span className="pi"><Icon k="chat" /></span><span><b>{x.help}</b><small>{x.moreWrite}</small></span><i aria-hidden>›</i></a>
            {form ? <button type="button" className="sp-row" onClick={() => go("form")}><span className="pi"><Icon k="track" /></span><span><b>{w.more}</b><small>{w.moreSub}</small></span><i aria-hidden>›</i></button> : null}
            {photos ? <button type="button" className="sp-row" onClick={() => go("photos")}><span className="pi"><Icon k="content" /></span><span><b>{w.morePhotos}</b><small>{w.morePhotosSub}</small></span><i aria-hidden>›</i></button> : null}
            <button type="button" className="sp-row" onClick={() => go("track", "you")}><span className="pi"><Icon k="track" /></span><span><b>{x.moreAsk}</b><small>{x.moreAskSub}</small></span><i aria-hidden>›</i></button>
            <button type="button" className="sp-row" onClick={() => go("track", "past")}><span className="pi"><Icon k="content" /></span><span><b>{x.moreHistory}</b><small>{x.moreHistorySub}</small></span><i aria-hidden>›</i></button>
            <div className="sp-set"><span>{x.language}</span><LangToggle lang={lang} path={path} /></div>
            {account ? <form action={signOut} className="sp-set"><span>{x.account}<small>{account}</small></span><button className="btn ghost sm">{x.signOut}</button></form> : null}
          </>
        ) : null}
      </div>
      </div>
    </div>
  );
}



