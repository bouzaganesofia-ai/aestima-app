"use client";

import { useState } from "react";
import { renewLink } from "@/app/admin/task-actions";
import { taskText } from "@/lib/task-text";
import type { Lang } from "@/lib/types";

export function ShareLink({ lang, name, businessId, url, opened }: { lang: Lang; name: string; businessId: string; url: string; opened: string | null }) {
  const x = taskText[lang];
  const [copied, setCopied] = useState(false);
  return (
    <section className="card stack pk">
      <h2>{x.linkTitle}</h2>
      <p className="small muted">{x.linkHint}</p>
      <input readOnly value={url} aria-label={x.linkTitle} onFocus={(e) => e.currentTarget.select()} />
      <div className="row">
        <button type="button" className="btn sm" onClick={async () => { try { await navigator.clipboard.writeText(url); setCopied(true); } catch { /* the address stays selectable in the field */ } }}>{x.copy}</button>
        <a className="btn ghost sm" href={`https://wa.me/?text=${encodeURIComponent(x.whatsappText(name, url))}`} target="_blank" rel="noreferrer">{x.whatsapp}</a>
        <a className="btn ghost sm" href={url} target="_blank" rel="noreferrer">{x.open}</a>
      </div>
      <p className="small muted" role="status">{copied ? x.copied : opened ? `${x.lastOpened} ${opened}.` : x.neverOpened}</p>
      <details>
        <summary className="small lk">{x.newLink}</summary>
        <form action={renewLink} className="row" style={{ marginTop: 10 }}>
          <input type="hidden" name="business_id" value={businessId} />
          <span className="small muted grow">{x.newLinkHint}</span>
          <button className="btn ghost sm">{x.newLink}</button>
        </form>
      </details>
    </section>
  );
}
