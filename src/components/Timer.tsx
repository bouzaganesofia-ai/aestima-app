"use client";

import { useEffect, useState } from "react";

// Starts or stops the clock on a task. The database keeps the time, so closing the page changes nothing.
export function Timer({ since, startLabel, stopLabel, onToggle }: { since: string | null; startLabel: string; stopLabel: string; onToggle: (on: boolean) => void }) {
  const [min, setMin] = useState(0);
  useEffect(() => {
    if (!since) return;
    const tick = () => setMin(Math.max(0, Math.floor((Date.now() - Date.parse(since)) / 60_000)));
    const first = setTimeout(tick);
    const every = setInterval(tick, 15_000);
    return () => { clearTimeout(first); clearInterval(every); };
  }, [since]);
  return since
    ? <button type="button" className="btn sm run" onClick={() => onToggle(false)}>{stopLabel} · {min} min</button>
    : <button type="button" className="btn ghost sm" onClick={() => onToggle(true)}>{startLabel}</button>;
}
