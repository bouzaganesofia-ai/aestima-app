"use client";

import { useActionState, useState } from "react";
import { choosePassword } from "@/app/invitation/[token]/actions";
import { taskText } from "@/lib/task-text";
import type { Lang } from "@/lib/types";

export function Join({ token, email, lang }: { token: string; email: string; lang: Lang }) {
  const x = taskText[lang];
  const [state, act, busy] = useActionState(choosePassword.bind(null, token), {});
  const [show, setShow] = useState(false);
  return (
    <form action={act} className="card stack">
      <label>{x.joinEmail}<input name="email" type="email" autoComplete="username" value={email} readOnly /></label>
      <label>{x.joinPassword}<input name="password" type={show ? "text" : "password"} autoComplete="new-password" minLength={8} maxLength={72} required aria-describedby="join-hint" /></label>
      <label className="chk"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />{x.joinShow}</label>
      <p id="join-hint" className="small muted">{x.joinHint}</p>
      {state.error ? <p className="notice" role="alert">{state.error === "link" ? x.closedText : x.joinErrors[state.error]}</p> : null}
      <button className="btn pearl" disabled={busy}>{x.joinGo}</button>
    </form>
  );
}
