import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Header } from "@/components/Header";
import { OwnerNav } from "@/components/OwnerNav";
import { SetupNotice } from "@/components/SetupNotice";
import { demoMode, supabaseReady } from "@/lib/supabase/server";
import { Espace } from "@/components/Espace";
import { requireUser } from "@/lib/session";
import { getI18n } from "@/lib/i18n";
import { dayLabel, monthRange } from "@/lib/dates";
import type { Business, ContentItem } from "@/lib/types";
import { approveAll, decide } from "./actions";

export default async function OwnerHome({ searchParams }: PageProps<"/app">) {
  await connection();
  if (!supabaseReady) return <SetupNotice />;
  const { supabase, isAdmin } = await requireUser();
  const { lang, t } = await getI18n();
  const { m, tab } = await searchParams;
  if (demoMode && !isAdmin) return <Espace lang={lang} pack="full" tab={typeof tab === "string" ? tab : undefined} />;
  const month = monthRange(typeof m === "string" ? m : undefined, t.locale);
  const path = `/app${typeof m === "string" ? `?m=${m}` : ""}`;

  const { data: businesses } = await supabase.from("businesses").select("*").order("name");
  const list = (businesses ?? []) as Business[];
  if (isAdmin && list.length !== 1) redirect("/admin");
  if (list.length === 0) {
    return (
      <main className="wrap">
        <Header lang={lang} path={path} signOutLabel={t.signOut} />
        <p className="card muted">{t.preparing}</p>
      </main>
    );
  }
  const biz = list[0];

  const { data: rows } = await supabase
    .from("content_items")
    .select("*")
    .eq("business_id", biz.id)
    .gte("publish_on", month.start)
    .lt("publish_on", month.end)
    .order("publish_on")
    .order("publish_at");
  const items = ((rows ?? []) as ContentItem[]).filter((i) => i.status !== "draft");
  const pending = items.filter((i) => i.status === "pending");
  const toDecide = items.filter((i) => i.status === "pending" || i.status === "changes");
  const count = (k: ContentItem["kind"]) => items.filter((i) => i.kind === k).length;
  const cap = month.label.charAt(0).toUpperCase() + month.label.slice(1);

  return (
    <main className="wrap">
      <Header sub={biz.name} lang={lang} path={path} signOutLabel={t.signOut} />

      <section className="stack" style={{ gap: 18 }}>
        <div>
          <p className="eyebrow">{t.btype[biz.type]}</p>
          <h1>{t.contentTitle}</h1>
          <div className="month">
            <Link href={`/app?m=${month.prev}`} aria-label={t.prevMonth} className="icon-btn">‹</Link>
            <span className="serif"><i>{cap}</i></span>
            <Link href={`/app?m=${month.next}`} aria-label={t.nextMonth} className="icon-btn">›</Link>
          </div>
        </div>

        <div className="card kpis">
          <div><div className="stat">{count("reel")}</div><div className="muted small">{t.reels}</div></div>
          <div><div className="stat">{count("post")}</div><div className="muted small">{t.posts}</div></div>
          <div><div className="stat">{count("story")}</div><div className="muted small">{t.stories}</div></div>
          <div className="hl"><div className="stat">{pending.length}</div><div className="muted small">{t.toApproveCount}</div></div>
        </div>

        {pending.length > 0 ? (
          <form action={approveAll} className="notice row between" style={{ flexWrap: "nowrap", gap: 12 }}>
            <span className="small">{t.pendingNotice(pending.length)}</span>
            <input type="hidden" name="ids" value={pending.map((p) => p.id).join(",")} />
            <button className="btn sm" style={{ flexShrink: 0 }}>{t.approveAll}</button>
          </form>
        ) : null}

        {items.length === 0 ? <p className="card muted">{t.planNotReady}</p> : null}

        {toDecide.length > 0 ? (
          <>
            <h2>{t.toDecide}</h2>
            <div className="rail">
              {toDecide.map((it) => (
                <article key={it.id} className="card stack rc">
                  <Media it={it} />
                  <div className="row between">
                    <span className="small muted">{dayLabel(it.publish_on, t.locale)} · {it.publish_at.slice(0, 5)} · {t.kind[it.kind]}</span>
                    <span className={`pill ${it.status}`}>{t.status[it.status]}</span>
                  </div>
                  <strong>{it.title}</strong>
                  {it.caption ? <p className="muted small">{it.caption}</p> : null}
                  {it.owner_feedback ? <p className="notice small">{t.yourRequest} {it.owner_feedback}</p> : null}
                  <div className="row">
                    {it.status === "pending" ? (
                      <form action={decide}>
                        <input type="hidden" name="id" value={it.id} />
                        <input type="hidden" name="decision" value="approved" />
                        <button className="btn pearl sm">✓ {t.approve}</button>
                      </form>
                    ) : null}
                    <details className="grow">
                      <summary className="btn ghost sm">{it.status === "changes" ? t.changeAgain : t.change}</summary>
                      <form action={decide} className="stack" style={{ marginTop: 10 }}>
                        <input type="hidden" name="id" value={it.id} />
                        <input type="hidden" name="decision" value="changes" />
                        <textarea name="feedback" rows={2} placeholder={t.changePlaceholder} defaultValue={it.owner_feedback ?? ""} required />
                        <button className="btn sm">{t.send}</button>
                      </form>
                    </details>
                  </div>
                </article>
              ))}
            </div>
          </>
        ) : null}

        {items.length > 0 ? (
          <>
            <h2>{t.monthGlance}</h2>
            <div className="feed">
              {items.map((it) => (
                <div key={it.id} className="fi" title={`${it.title} · ${t.status[it.status]}`}>
                  <Media it={it} small />
                  <span className="fd">{Number(it.publish_on.slice(8))}</span>
                  <span className={`fs ${it.status}`} aria-label={t.status[it.status]} />
                  {it.kind !== "post" ? <span className="fk" aria-label={t.kind[it.kind]}>{it.kind === "reel" ? "▶" : "◎"}</span> : null}
                </div>
              ))}
            </div>
            <div className="legend small muted">
              {(["published", "approved", "pending", "changes"] as const).map((s) => (
                <span key={s}><i className={`fs ${s} lg`} /> {t.status[s]}</span>
              ))}
            </div>
          </>
        ) : null}
      </section>
      <OwnerNav active="contenus" labels={{ content: t.navContent, connections: t.navConnections }} />
    </main>
  );
}

function Media({ it, small }: { it: ContentItem; small?: boolean }) {
  if (!it.media_url) return <div className="thumb ph" />;
  if (/\.(mp4|mov|webm)$/i.test(it.media_url)) {
    return <video className="thumb" src={it.media_url} poster={it.media_url.replace(/\.\w+$/, ".jpg")} muted loop playsInline autoPlay={!small} preload="none" />;
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="thumb" src={it.media_url} alt="" loading="lazy" />;
}
