"use client";

import { useRef, useState } from "react";
import { addTask } from "@/app/admin/task-actions";
import { taskText } from "@/lib/task-text";
import type { Lang } from "@/lib/types";

// `fixed`: on a client's own page the task is always for that client
export function AddTask({ lang, today, clients, fixed }: { lang: Lang; today: string; clients: { id: string; name: string }[]; fixed?: string }) {
  const x = taskText[lang];
  const form = useRef<HTMLFormElement>(null);
  const [biz, setBiz] = useState(fixed ?? "");
  const [owner, setOwner] = useState("aestima");
  return (
    <details className="card">
      <summary className="btn sm">{x.addTask}</summary>
      <form ref={form} className="stack" style={{ marginTop: 14 }} action={async (f) => { await addTask(f); form.current?.reset(); setBiz(fixed ?? ""); setOwner("aestima"); }}>
        <label>{x.taskTitle}<input name="title" required maxLength={200} /></label>
        {fixed ? <input type="hidden" name="business_id" value={fixed} /> : (
          <label>{x.forWho}
            <select name="business_id" value={biz} onChange={(e) => setBiz(e.target.value)}>
              <option value="">{x.own}</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
        )}
        <div className="two">
          <label>{x.due}<input name="due_on" type="date" defaultValue={today} required /></label>
          <label>{x.hours}<input name="hours" type="number" min="0" max="200" step="0.25" defaultValue="1" /></label>
        </div>
        {biz ? (
          <>
            <label>{x.whoDoes}
              <select name="owner" value={owner} onChange={(e) => setOwner(e.target.value)}>
                <option value="aestima">{x.aestimaDoes}</option>
                <option value="client">{x.clientDoes}</option>
              </select>
            </label>
            {owner === "aestima" ? <label className="ck"><input type="checkbox" name="needs_approval" />{x.needsApproval}</label> : null}
          </>
        ) : null}
        <button className="btn">{x.add}</button>
      </form>
    </details>
  );
}
