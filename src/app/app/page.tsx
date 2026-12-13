import Link from "next/link";
import { redirect } from "next/navigation";
import { Brand } from "@/components/Brand";
import { OwnerNav } from "@/components/OwnerNav";
import { SetupNotice } from "@/components/SetupNotice";
import { connection } from "next/server";
import { supabaseReady } from "@/lib/supabase/server";
import { requireUser } from "@/lib/session";
import { dayLabel, monthRange } from "@/lib/dates";
import { STATUS_LABEL, VOCAB, type Business, type ContentItem } from "@/lib/types";
import { signOut } from "../login/actions";
import { approveAll, decide } from "./actions";

export default async function OwnerHome({ searchParams }: PageProps<"/app">) {
  await connection();
  if (!supabaseReady) return <SetupNotice />;
  const { supabase, isAdmin } = await requireUser();
  const { m } = await searchParams;
  const month = monthRange(typeof m === "string" ? m : undefined);

  const { data: businesses } = await supabase.from("businesses").select("*").order("name");
  const list = (businesses ?? []) as Business[];
  if (list.length === 0) {
    if (isAdmin) redirect("/admin");
    return (
      <main className="wrap">
        <p className="muted">Votre espace est en cours de préparation.</p>
      </main>
    );
  }
  if (isAdmin && list.length > 1) redirect("/admin");
  const biz = list[0];

  const { data: rows } = await supabase
    .from("content_items")
    .select("*")
    .eq("business_id", biz.id)
    .gte("publish_on", month.start)
    .lt("publish_on", month.end)
    .order("publish_on")
    .order("publish_at");
  const items = (rows ?? []) as ContentItem[];
  const pending = items.filter((i) => i.status === "pending");
  const toDecide = items.filter((i) => i.status === "pending" || i.status === "changes");
  const count = (k: ContentItem["kind"]) => items.filter((i) => i.kind === k).length;

  return (
    <main className="wrap">
      <header className="top">
        <Brand sub={biz.name} />
        <form action={signOut}>
          <button className="btn ghost sm">Sortir</button>
        </form>
      </header>

      <section className="stack" style={{ gap: 16 }}>
        <div>
          <p className="muted small">{VOCAB[biz.type].label}</p>
          <h1>
            Vos contenus <i>{month.label}</i>
          </h1>
        </div>

        <div className="card row between">
          <div><div className="stat">{count("reel")}</div><div className="muted small">reels</div></div>
          <div><div className="stat">{count("post")}</div><div className="muted small">posts</div></div>
          <div><div className="stat">{count("story")}</div><div className="muted small">stories</div></div>
          <div><div className="stat">{pending.length}</div><div className="muted small">à valider</div></div>
        </div>

        {pending.length > 0 ? (
          <form action={approveAll} className="notice row between">
            <span>{pending.length} contenu(s) attendent votre validation. Sans réponse sous 48 h, ils sont validés.</span>
            <input type="hidden" name="ids" value={pending.map((p) => p.id).join(",")} />
            <button className="btn sm">Tout valider</button>
          </form>
        ) : null}

        <nav className="row between small">
          <Link href={`/app?m=${month.prev}`}>← Mois précédent</Link>
          <Link href={`/app?m=${month.next}`}>Mois suivant →</Link>
        </nav>

        {items.length === 0 ? (
          <p className="card muted">Le plan de ce mois n’est pas encore prêt.</p>
        ) : null}

        {toDecide.length > 0 ? (
          <>
            <h2>À valider</h2>
            <div className="rail">
              {toDecide.map((it) => (
                <article key={it.id} className="card stack rc">
                  <Media it={it} />
                  <div className="row between">
                    <span className="small muted">{dayLabel(it.publish_on)} · {it.publish_at.slice(0, 5)}</span>
                    <span className={`pill ${it.status}`}>{STATUS_LABEL[it.status]}</span>
                  </div>
                  <strong>{it.title}</strong>
                  {it.caption ? <p className="muted small">{it.caption}</p> : null}
                  {it.owner_feedback ? <p className="notice small">Votre demande : {it.owner_feedback}</p> : null}
                  <div className="row">
                    {it.status === "pending" ? (
                      <form action={decide}>
                        <input type="hidden" name="id" value={it.id} />
                        <input type="hidden" name="decision" value="approved" />
                        <button className="btn pearl sm">✓ Valider</button>
                      </form>
                    ) : null}
                    <details style={{ flex: 1 }}>
                      <summary className="btn ghost sm">{it.status === "changes" ? "Modifier ma demande" : "Modifier"}</summary>
                      <form action={decide} className="stack" style={{ marginTop: 10 }}>
                        <input type="hidden" name="id" value={it.id} />
                        <input type="hidden" name="decision" value="changes" />
                        <textarea name="feedback" rows={2} placeholder="Ex. : mettre le prix 45 €, autre photo…" required />
                        <button className="btn sm">Envoyer</button>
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
            <h2>Le mois en un coup d’œil</h2>
            <div className="feed">
              {items.map((it) => (
                <div key={it.id} className="fi" title={it.title}>
                  <Media it={it} small />
                  <span className="fd">{Number(it.publish_on.slice(8))}</span>
                  <span className={`fs ${it.status}`} aria-label={STATUS_LABEL[it.status]} />
                  {it.kind !== "post" ? <span className="fk">{it.kind === "reel" ? "▶" : "◎"}</span> : null}
                </div>
              ))}
            </div>
            <div className="row small muted" style={{ gap: 14 }}>
              <span><i className="fs published lg" /> Publié</span>
              <span><i className="fs approved lg" /> Validé</span>
              <span><i className="fs pending lg" /> À valider</span>
              <span><i className="fs changes lg" /> Modif. demandée</span>
            </div>
          </>
        ) : null}
      </section>
      <OwnerNav active="contenus" />
    </main>
  );
}

function Media({ it, small }: { it: ContentItem; small?: boolean }) {
  if (!it.media_url) return <div className="thumb" />;
  if (/\.(mp4|mov|webm)$/i.test(it.media_url)) {
    return <video className="thumb" src={it.media_url} poster={it.media_url.replace(/\.\w+$/, ".jpg")} muted loop playsInline autoPlay={!small} preload="none" />;
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="thumb" src={it.media_url} alt="" loading="lazy" />;
}
