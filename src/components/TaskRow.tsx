"use client";

import { useState, useTransition } from "react";
import { deleteTask, taskTimer, updateTask } from "@/app/admin/task-actions";
import { adminName } from "@/lib/catalog";
import { addDays, dayLabel, daysBetween, parisDate } from "@/lib/dates";
import { taskText } from "@/lib/task-text";
import { Timer } from "./Timer";
import type { DelayReason, Lang, Task, TaskPatch, TaskStatus } from "@/lib/types";

export function TaskRow({ task, client, lang, today }: { task: Task; client?: string; lang: Lang; today: string }) {
  const x = taskText[lang];
  // The tap shows at once; the server's version replaces it as soon as it arrives.
  const [local, setLocal] = useState<{ base: string; patch: TaskPatch } | null>(null);
  const [error, setError] = useState(false);
  const [open, setOpen] = useState(false);
  const [sure, setSure] = useState(false);
  const [busy, start] = useTransition();
  const t: Task = local && local.base === task.updated_at ? { ...task, ...local.patch } : task;
  const done = t.status === "done";
  const late = !done && t.status !== "review" && t.due_on !== null && t.due_on < today;
  const name = adminName(t, lang);
  const isAestima = t.owner === "aestima";

  const save = (patch: TaskPatch) => {
    setError(false);
    setLocal({ base: task.updated_at, patch: { ...(local?.base === task.updated_at ? local.patch : {}), ...patch } });
    start(async () => {
      try {
        await updateTask(task.id, patch);
      } catch {
        setLocal(null);
        setError(true);
      }
    });
  };

  // Work that needs an approval goes to the client first, then a second tick closes it.
  const tick = () => {
    if (done) return save({ status: "doing" });
    if (t.needs_approval && t.business_id && t.status !== "review") return save({ status: "review" });
    save({ status: "done" });
  };

  const clock = (on: boolean) => {
    setError(false);
    start(async () => {
      try { await taskTimer(task.id, on); } catch { setError(true); }
    });
  };

  const submit = (f: FormData) => {
    const due = String(f.get("due_on") || "") || null;
    const patch: TaskPatch = { status: f.get("status") as TaskStatus, due_on: due, hours: Number(f.get("hours")) || 0 };
    const title = String(f.get("title") ?? "").trim();
    if (title && title !== name) patch.title = title;
    const spent = Number(f.get("spent_min"));
    if (f.has("spent_min") && spent !== t.spent_min) patch.spent_min = spent;
    if (t.business_id) {
      patch.client_note = String(f.get("client_note") ?? "");
      patch.visible = f.get("visible") === "on";
      patch.delay_reason = f.get("delay_reason") as DelayReason;
    }
    save(patch);
    setOpen(false);
  };

  const moved = t.original_due_on && t.due_on ? daysBetween(t.original_due_on, t.due_on) : 0;

  return (
    <div className={`tk${done ? " dn" : ""}`} aria-busy={busy}>
      <input type="checkbox" id={`k${t.id}`} checked={done} onChange={tick} aria-label={name} />
      <div className="tb">
        <label htmlFor={`k${t.id}`}>{name}</label>
        <p className="small muted">
          {client ? <>{client} · </> : null}
          {done && t.done_at ? `${x.doneOn} ${dayLabel(parisDate(t.done_at), x.locale)}` : t.due_on ? <span className={late ? "bad" : undefined}>{dayLabel(t.due_on, x.locale)}</span> : x.setDate}
          {t.hours > 0 ? ` · ${Number(t.hours).toLocaleString(x.locale)} h` : ""}
          {t.spent_min ? ` · ${x.spent(t.spent_min)}` : ""}
        </p>
        <div className="row tags">
          {!done && t.status !== "todo" ? <span className={`pill ${t.status}`}>{x.status[t.status]}</span> : null}
          {!done && moved > 0 ? <span className="pill moved">{x.moved} {moved} {x.days}</span> : null}
          {done && t.approved_by_client ? <span className="pill">{x.approvedBy}</span> : null}
          {t.business_id && !t.visible ? <span className="pill hid">{x.hidden}</span> : null}
        </div>
        {error ? <p className="small bad" role="alert">{x.taskError}</p> : null}
      </div>
      <div className="ta">
        {isAestima && !done && t.spent_min !== undefined ? <Timer since={t.timer_started_at ?? null} startLabel={x.timerStart} stopLabel={x.timerStop} onToggle={clock} /> : isAestima && t.status === "todo" ? <button type="button" className="btn ghost sm" onClick={() => save({ status: "doing" })}>{x.start}</button> : null}
        {!done && t.due_on ? (
          <button type="button" className="btn ghost sm" onClick={() => save({ due_on: addDays(late ? today : t.due_on!, 2) })}>{x.plus2}</button>
        ) : null}
        <button type="button" className="btn ghost sm" aria-expanded={open} aria-label={`${x.details} : ${name}`} onClick={() => { setOpen(!open); setSure(false); }}>···</button>
      </div>
      {open ? (
        <form action={submit} className="te stack">
          <label>{x.taskTitle}<input name="title" defaultValue={name} maxLength={200} required /></label>
          <div className="two">
            <label>{x.statusLabel}
              <select name="status" defaultValue={t.status}>{(Object.keys(x.status) as TaskStatus[]).map((s) => <option key={s} value={s}>{x.status[s]}</option>)}</select>
            </label>
            <label>{x.due}<input name="due_on" type="date" defaultValue={t.due_on ?? ""} /></label>
          </div>
          <div className="two">
            {t.business_id ? (
              <label>{x.reason}
                <select name="delay_reason" defaultValue={t.delay_reason ?? "time"}>{(Object.keys(x.reasons) as DelayReason[]).map((s) => <option key={s} value={s}>{x.reasons[s]}</option>)}</select>
              </label>
            ) : null}
            <label>{x.hours}<input name="hours" type="number" min="0" max="200" step="0.25" defaultValue={t.hours} /></label>
          </div>
          {isAestima && t.spent_min !== undefined ? <label>{x.spentMin}<input name="spent_min" type="number" min="0" max="60000" step="1" defaultValue={t.spent_min} /></label> : null}
          {t.business_id ? (
            <>
              <label>{x.clientNote}<textarea name="client_note" rows={2} maxLength={500} defaultValue={t.client_note ?? ""} /></label>
              <label className="ck"><input type="checkbox" name="visible" defaultChecked={t.visible} />{x.visible}</label>
            </>
          ) : null}
          <div className="row between">
            <button className="btn sm">{x.save}</button>
            <button
              type="button"
              className="btn ghost sm"
              onClick={() => {
                if (!sure) return setSure(true);
                start(async () => {
                  try { await deleteTask(task.id); } catch { setError(true); }
                });
              }}
            >{sure ? x.removeSure : x.remove}</button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
