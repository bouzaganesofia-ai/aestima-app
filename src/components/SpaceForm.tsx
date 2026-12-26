"use client";

import { useState } from "react";
import { formText, QUESTIONS, type SalonForm } from "@/lib/salon-form";
import type { Lang } from "@/lib/types";

type Answers = SalonForm["answers"];

export function SpaceForm({ form, lang, busy, save }: { form: SalonForm; lang: Lang; busy: boolean; save: (answers: Answers, send: boolean, after: () => void) => void }) {
  const x = formText[lang];
  const [answers, setAnswers] = useState<Answers>(form.answers);
  const [note, setNote] = useState("");

  return (
    <form
      className="sp-form"
      onSubmit={(e) => {
        e.preventDefault();
        setNote("");
        save(answers, true, () => setNote(x.sent));
      }}
    >
      <h1>{x.title[0]} <em>{x.title[1]}</em></h1>
      <p className="muted">{x.lead}</p>
      {QUESTIONS.map((q) => {
        const field = {
          id: `f-${q.key}`, required: q.required, maxLength: 3000, value: answers[q.key] ?? "", "aria-describedby": `h-${q.key}`,
          onChange: (e: { target: { value: string } }) => { setNote(""); setAnswers((a) => ({ ...a, [q.key]: e.target.value })); },
        };
        return (
          <div key={q.key}>
            <label htmlFor={field.id}>{q.label[lang]}{q.required ? <i>{x.required}</i> : null}</label>
            <small id={`h-${q.key}`}>{q.hint[lang]}</small>
            {q.rows ? <textarea {...field} rows={q.rows} /> : <input {...field} />}
          </div>
        );
      })}
      <div className="acts">
        <button className="btn" disabled={busy}>{form.sent ? x.update : x.send}</button>
        {form.sent ? null : <button type="button" className="btn ghost" disabled={busy} onClick={() => { setNote(""); save(answers, false, () => setNote(x.saved)); }}>{x.save}</button>}
      </div>
      <p className="ok" role="status">{note}</p>
    </form>
  );
}
