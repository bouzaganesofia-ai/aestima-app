"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  const en = typeof document !== "undefined" && document.documentElement.lang === "en";
  return (
    <main className="wrap" style={{ minHeight: "60dvh", display: "grid", alignContent: "center", gap: 14 }}>
      <h1>{en ? "Something went wrong" : "Un souci est survenu"}</h1>
      <p className="muted">{en ? "Try again in a moment. If it keeps happening, message us." : "Réessayez dans un instant. Si le problème continue, écrivez-nous."}</p>
      <button className="btn pearl" onClick={reset} style={{ justifySelf: "start" }}>{en ? "Try again" : "Réessayer"}</button>
    </main>
  );
}
