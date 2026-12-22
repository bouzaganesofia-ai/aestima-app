"use client";

import { useActionState, useState } from "react";
import { cancelInvite, invite, removeAccess } from "@/app/admin/task-actions";
import { taskText } from "@/lib/task-text";
import type { Lang } from "@/lib/types";

export type Member = { user_id: string; email: string };
export type Invite = { id: string; email: string; until: string | null }; // until: null = expired

// Who can open a client's space. An invitation is a one-time link: Aestima sends it, the client chooses her password.
export function Access({ lang, name, businessId, origin, members, invites, opened }: { lang: Lang; name: string; businessId: string; origin: string; members: Member[]; invites: Invite[]; opened: string | null }) {
  const x = taskText[lang];
  const [state, act, busy] = useActionState(invite, {});
  const [copied, setCopied] = useState("");
  const url = state.token ? `${origin}/invitation/${state.token}` : "";
  const text = state.email ? x.mailText(name, state.email, url, `${origin}/login`) : "";
  const waiting = invites.filter((i) => !members.some((m) => m.email === i.email));

  return (
    <section className="card stack pk">
      <h2>{x.accessTitle}</h2>
      <p className="small muted">{x.accessHint}</p>

      {members.map((m) => (
        <div key={m.user_id} className="acc">
          <strong>{m.email}</strong>
          <p className="small muted">{opened ? `${x.lastOpened} ${opened}.` : x.neverOpened}</p>
          <details>
            <summary className="small lk">{x.details}</summary>
            <form action={act} className="row between">
              <input type="hidden" name="business_id" value={businessId} />
              <input type="hidden" name="email" value={m.email} />
              <span className="small muted grow">{x.newPasswordHint}</span>
              <button className="btn ghost sm" disabled={busy}>{x.newPassword}</button>
            </form>
            <form action={removeAccess}>
              <input type="hidden" name="business_id" value={businessId} />
              <input type="hidden" name="user_id" value={m.user_id} />
              <button className="btn ghost sm">{x.removeAccess}</button>
            </form>
          </details>
        </div>
      ))}

      {waiting.map((i) => (
        <div key={i.id} className="acc">
          <strong>{i.email}</strong>
          <form action={cancelInvite} className="row between">
            <input type="hidden" name="id" value={i.id} />
            <span className="small muted grow">{i.until ? `${x.invitedOn} ${i.until}.` : x.inviteExpired}</span>
            <button className="btn ghost sm">{x.inviteCancel}</button>
          </form>
        </div>
      ))}

      {!members.length && !waiting.length ? <p className="small">{x.accessNone}</p> : null}

      {state.token && state.email ? (
        <div className="notice stack" role="status">
          <span>{x.inviteReady(state.email)}</span>
          <div className="row">
            <a className="btn sm" href={`mailto:${encodeURIComponent(state.email)}?subject=${encodeURIComponent(x.mailSubject(name))}&body=${encodeURIComponent(text)}`}>{x.byMail}</a>
            <a className="btn ghost sm" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">{x.whatsapp}</a>
            <button type="button" className="btn ghost sm" onClick={async () => { try { await navigator.clipboard.writeText(url); setCopied(url); } catch { /* the address stays selectable in the field */ } }}>{copied === url ? x.copied : x.copy}</button>
          </div>
          <input readOnly value={url} aria-label={x.copy} onFocus={(e) => e.currentTarget.select()} />
          <span className="small muted">{x.inviteOnce}</span>
        </div>
      ) : null}
      {state.error ? <p className="notice" role="alert">{x.inviteErrors[state.error]}</p> : null}

      <form action={act} className="stack">
        <input type="hidden" name="business_id" value={businessId} />
        <label>{x.inviteEmail}<input name="email" type="email" autoComplete="off" required maxLength={200} /></label>
        <div className="row">
          <button className="btn sm" disabled={busy}>{x.invite}</button>
          <a className="btn ghost sm" href={`/app?b=${businessId}`} target="_blank">{x.open}</a>
        </div>
      </form>
    </section>
  );
}
