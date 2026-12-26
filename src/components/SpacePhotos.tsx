"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import type { LiveConfig } from "./Live";
import { BUCKET, type Photo, type Photos } from "@/lib/photos";
import { formText } from "@/lib/salon-form";
import type { Lang } from "@/lib/types";

// Phone photos are large: 2400 px is enough for every format we publish, and sends much faster.
async function shrink(file: File): Promise<Blob> {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 2400 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff"; // transparent images
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(img, 0, 0, c.width, c.height);
  img.close();
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("image"))), "image/jpeg", 0.88));
}

// The photos go from the salon's phone straight to its own private folder. With `sample` nothing is sent.
export function SpacePhotos({ photos, folder, config, sample, lang }: { photos: Photos; folder: string; config: LiveConfig; sample?: boolean; lang: Lang }) {
  const x = formText[lang];
  const router = useRouter();
  const [mine, setMine] = useState<Photo[]>([]); // sample only
  const [step, setStep] = useState<[number, number] | null>(null);
  const [note, setNote] = useState<{ ok: number; bad: number } | null>(null);
  const [sure, setSure] = useState("");
  const items = [...mine, ...photos.items];
  const total = photos.total + mine.length;
  const store = () => createBrowserClient(config!.url, config!.key).storage.from(BUCKET);

  const send = async (files: File[]) => {
    setNote(null);
    let ok = 0;
    for (const [i, file] of files.entries()) {
      setStep([i + 1, files.length]);
      try {
        const blob = await shrink(file);
        const path = `${folder}/${crypto.randomUUID()}.jpg`;
        if (sample || !config) {
          const url = URL.createObjectURL(blob);
          setMine((m) => [{ path, url }, ...m]);
        } else {
          const { error } = await store().upload(path, blob, { contentType: "image/jpeg" });
          if (error) throw error;
        }
        ok++;
      } catch {
        // Counted below, and the other photos still go
      }
    }
    setStep(null);
    setNote({ ok, bad: files.length - ok });
    if (!sample) router.refresh();
  };

  const remove = async (path: string) => {
    if (sure !== path) return setSure(path);
    setSure("");
    if (sample || !config) return setMine((m) => m.filter((p) => p.path !== path));
    await store().remove([path]);
    router.refresh();
  };

  return (
    <>
      <h1>{x.photosTitle[0]} <em>{x.photosTitle[1]}</em></h1>
      <p className="muted">{x.photosLead}</p>
      <label className={`btn sp-add${step ? " off" : ""}`}>
        {step ? x.sending(...step) : x.add}
        <input
          type="file" accept="image/*" multiple disabled={Boolean(step)}
          onChange={(e) => {
            const files = [...(e.target.files ?? [])];
            e.target.value = "";
            if (files.length) send(files);
          }}
        />
      </label>
      <p className="small muted">{x.consent}</p>
      <div role="status">
        {note?.ok ? <p className="ok">{x.added(note.ok)}</p> : null}
        {note?.bad ? <p className="notice">{x.failed(note.bad)}</p> : null}
      </div>
      <h2 className="bhd">{total ? x.count(total) : x.none}</h2>
      <div className="sp-pics">
        {items.map((p) => (
          <div key={p.path}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.url} alt="" loading="lazy" />
            <button type="button" aria-label={x.removePhoto} className={sure === p.path ? "on" : undefined} onClick={() => remove(p.path)}>{sure === p.path ? x.confirmPhoto : "✕"}</button>
          </div>
        ))}
      </div>
    </>
  );
}
